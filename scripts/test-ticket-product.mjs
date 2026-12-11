/** Product browser checks against disposable LOCAL Vite/PHP/SQL, never Chaiyo. */
import assert from 'node:assert/strict'
import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { createRequire } from 'node:module'
import { chromium } from 'playwright'
import { startTicketProductRuntime } from './ticket-product-runtime.mjs'

const require = createRequire(import.meta.url)
const fixture = 'public/images/solutions/cctv-security-1.webp'
const screenshots = 'screenshots/ticket-product'
let runtime,
  browser,
  checks = 0
const check = (condition, label) => {
  assert.ok(condition, label)
  checks++
}
const note = (label) => console.log('PASS Product: ' + label)
const timeout = { timeout: 20000 }

async function api(page, pathname, payload) {
  return page.evaluate(
    async ({ pathname, payload }) => {
      const headers = {}
      let body
      if (payload !== undefined) {
        const session = await (await fetch('/api/admin/auth/session', { cache: 'no-store' })).json()
        headers['X-ESI-CSRF'] = session.csrfToken
        if (pathname.match(/^\/api\/admin\/service-tickets\/\d+$/)) {
          body = new FormData()
          body.set('payload', JSON.stringify(payload))
        } else {
          headers['Content-Type'] = 'application/json'
          body = JSON.stringify(payload)
        }
      }
      const response = await fetch(pathname, {
        method: body ? 'POST' : 'GET',
        headers,
        body,
        cache: 'no-store',
      })
      return { status: response.status, value: await response.json() }
    },
    { pathname, payload },
  )
}
async function refresh(page) {
  await page.bringToFront()
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
}
async function settle(page) {
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    )
  })
}
async function axe(page, label) {
  await settle(page)
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const violations = await page.evaluate(async () =>
    (
      await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
      })
    ).violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
  )
  assert.deepEqual(violations, [], label + ' accessibility')
  check(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    label + ' horizontal overflow',
  )
}
async function login(page) {
  await page.bringToFront()
  await page.locator('#admin-username').fill(runtime.credentials.username)
  await page.locator('#admin-password').fill(runtime.credentials.password)
  await page.locator('button[type=submit]').click()
  await page.waitForURL((url) => !url.pathname.endsWith('/login'), timeout)
}
async function intake(page, suffix) {
  await page.bringToFront()
  await page.goto(runtime.baseUrl + '/service-ticket', { waitUntil: 'networkidle' })
  for (const [field, value] of Object.entries({
    name: 'QA Product contact',
    company: 'QA example company',
    email: 'product-' + suffix + '@example.test',
    phone: '0000000000',
    site: 'QA example site',
    subject: 'QA Product issue ' + suffix,
    details: 'QA actual local intake with original camera image. <script>text only</script>',
  }))
    await page.locator('#ticket-' + field).fill(value)
  await page.locator('#ticket-system').selectOption('cctv-security')
  await page.locator('#ticket-impact').selectOption('partial')
  await page.locator('input[type=file]').setInputFiles(fixture)
  await page.locator('form img[src^="blob:"]').waitFor()
  await page.getByRole('button', { name: 'Review details', exact: true }).click()
  await page.getByRole('button', { name: 'Submit request', exact: true }).click()
  try {
    await page.locator('#ticket-receipt-title').waitFor({ timeout: 60000 })
  } catch (error) {
    console.error('Intake UI alert: ' + (await page.getByRole('alert').allTextContents()))
    throw error
  }
  const content = await page.locator('#ticket-receipt-title').locator('..').innerText()
  const reference = /ST-20\d{2}-\d{6,20}/.exec(content)?.[0]
  check(!!reference, 'intake receives a committed Ticket number')
  check(
    content.includes('Automatic emails to customers are not enabled yet'),
    'receipt truthfully describes disabled email',
  )
  return reference
}
async function grant(admin, customer, reference) {
  await admin.bringToFront()
  await admin.getByRole('button', { name: 'Generate access link', exact: true }).click()
  const input = admin.getByLabel('Private, single-use link', { exact: true })
  await input.waitFor()
  const url = await input.inputValue()
  check(new URL(url).hash.startsWith('#access='), 'Admin issues a secret in a fragment only')
  let consumed = 0
  const count = (request) => {
    if (request.url().endsWith('/api/service-ticket/access') && request.method() === 'POST')
      consumed++
  }
  customer.on('request', count)
  await customer.bringToFront()
  await customer.goto(url, { waitUntil: 'networkidle' })
  check(!new URL(customer.url()).hash, 'credential fragment scrubbed before user action')
  check(consumed === 0, 'GET/email scanner does not consume grant')
  await customer.getByRole('button', { name: 'Open my ticket', exact: true }).click()
  await customer.getByText(reference, { exact: true }).waitFor(timeout)
  await customer.locator('#customer-reply-body').waitFor(timeout)
  check(consumed === 1, 'grant consumed only after explicit confirmation POST')
  customer.off('request', count)
}

try {
  console.log('Product QA: starting isolated runtime')
  runtime = await startTicketProductRuntime()
  console.log('Product QA: isolated runtime ready')
  browser = await chromium.launch({
    channel: 'chrome',
    args: [
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
    ],
  })
  await mkdir(screenshots, { recursive: true })
  const customerContext = await browser.newContext({
    viewport: { width: 1280, height: 1000 },
    reducedMotion: 'reduce',
  })
  const adminContext = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  })
  for (const context of [customerContext, adminContext])
    await context.addInitScript(() => localStorage.setItem('esi-lang', 'en'))
  const customer = await customerContext.newPage(),
    admin = await adminContext.newPage()
  const errors = []
  for (const page of [customer, admin]) {
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('response', async (response) => {
      const pathname = new URL(response.url()).pathname
      if (pathname.startsWith('/api/') && !response.ok()) {
        let code = ''
        try {
          code = (await response.json()).error || ''
        } catch {
          /* No response payload is logged. */
        }
        console.error(
          'Product QA API: ' + response.status() + ' ' + pathname + (code ? ' [' + code + ']' : ''),
        )
      }
    })
  }
  const reference = await intake(customer, 'first'),
    id = String(Number(reference.split('-').at(-1)))
  const reference2 = await intake(customer, 'second'),
    id2 = String(Number(reference2.split('-').at(-1)))
  note('real public intake, original image, review, receipt and disabled email')
  await admin.goto(runtime.baseUrl + '/admin-portal-update/service-tickets', {
    waitUntil: 'networkidle',
  })
  await login(admin)
  await admin.getByRole('link', { name: 'View ticket ' + reference, exact: true }).click()
  await admin.getByText(reference, { exact: true }).first().waitFor(timeout)
  const adminPath = '/api/admin/service-tickets/' + id
  const conversation = admin.locator('section[aria-labelledby="ticket-admin-conversation"]')
  const adminBody = admin.locator('#customer-reply-body'),
    customerBody = customer.locator('#customer-reply-body')
  const staffSend = admin.getByRole('button', { name: 'Send to customer', exact: true })
  await admin.bringToFront()
  await adminBody.fill('QA public team reply: please send a screen image.')
  await conversation.locator('input[type=file]').setInputFiles(fixture)
  await staffSend.click()
  await admin
    .getByRole('log')
    .getByText('QA public team reply: please send a screen image.', { exact: true })
    .waitFor(timeout)
  await admin.locator('#ticket-detail-note').fill('PRIVATE-QA-STAFF-NOTE')
  await admin.getByRole('button', { name: 'Save changes', exact: true }).click()
  await admin.getByText('Changes saved', { exact: true }).waitFor(timeout)
  await grant(admin, customer, reference)
  await customer
    .getByRole('log')
    .getByText('QA public team reply: please send a screen image.', { exact: true })
    .waitFor(timeout)
  check(
    !(await customer.locator('body').innerText()).includes('PRIVATE-QA-STAFF-NOTE'),
    'customer sees no internal note',
  )
  const viewer = customer.locator('button[aria-haspopup=dialog]').first()
  await viewer.click()
  await customer.getByRole('dialog').waitFor()
  await customer.keyboard.press('Escape')
  check(
    await viewer.evaluate((element) => element === document.activeElement),
    'image modal restores focus',
  )
  await customerBody.fill('QA customer camera is at the entrance.')
  await customer.locator('form input[type=file]').setInputFiles(fixture)
  await customer.getByRole('button', { name: 'Send reply', exact: true }).click()
  await customer
    .getByRole('log')
    .getByText('QA customer camera is at the entrance.', { exact: true })
    .waitFor(timeout)
  await refresh(admin)
  await admin
    .getByRole('log')
    .getByText('QA customer camera is at the entrance.', { exact: true })
    .waitFor(timeout)
  note('real Admin chat, private note, manual one-use access, protected images and customer reply')

  // A response may be lost after COMMIT: retry must retain its original command/version.
  const lostText = 'QA staff response with a deliberately lost acknowledgement.'
  await admin.bringToFront()
  let lost = false
  let lostStatus = ''
  await admin.route('**' + adminPath, async (route) => {
    if (route.request().method() === 'POST' && !lost) {
      lost = true
      const response = await route.fetch()
      lostStatus = String(response.status())
      if (response.ok()) await route.abort('failed')
      else {
        const value = await response.json()
        lostStatus += ':' + (value.error || 'unknown')
        await route.fulfill({ response })
      }
    } else await route.continue()
  })
  await adminBody.fill(lostText)
  await staffSend.click()
  await admin
    .getByRole('alert')
    .filter({ hasText: 'Your reply could not be added' })
    .waitFor(timeout)
  check(lostStatus.startsWith('200'), 'simulated lost reply was committed (' + lostStatus + ')')
  check((await adminBody.inputValue()) === lostText, 'unknown response preserves reply draft')
  await refresh(admin)
  await admin.getByRole('log').getByText(lostText, { exact: true }).waitFor(timeout)
  await admin
    .locator('#ticket-detail-note')
    .fill('QA independent management command between retries')
  await admin.getByRole('button', { name: 'Save changes', exact: true }).click()
  await admin.getByText('Changes saved', { exact: true }).waitFor(timeout)
  await staffSend.click()
  await admin.waitForFunction(
    () => document.querySelector('#customer-reply-body')?.value === '',
    timeout,
  )
  await admin.unroute('**' + adminPath)
  let latest = await api(admin, adminPath)
  check(
    latest.value.ticket.messages.filter((message) => message.body === lostText).length === 1,
    'polling and interleaved management cannot duplicate unknown-outcome reply',
  )
  note('lost response after COMMIT, polling and interleaved mutation retry creates one message')

  // Staff starts an edit, customer replies elsewhere, staff explicitly rebases after conflict.
  await admin.locator('#ticket-detail-note').fill('QA retained conflict note')
  await customer.bringToFront()
  await customerBody.fill('QA concurrent customer update')
  await customer.getByRole('button', { name: 'Send reply', exact: true }).click()
  await customer
    .getByRole('log')
    .getByText('QA concurrent customer update', { exact: true })
    .waitFor(timeout)
  await admin.bringToFront()
  await admin.getByRole('button', { name: 'Save changes', exact: true }).click()
  await admin
    .getByRole('button', { name: 'Use latest status and assignment', exact: true })
    .waitFor(timeout)
  check(
    (await admin.locator('#ticket-detail-note').inputValue()) === 'QA retained conflict note',
    'conflict preserves staff note',
  )
  await admin.getByRole('button', { name: 'Use latest status and assignment', exact: true }).click()
  await admin.getByRole('button', { name: 'Save changes', exact: true }).click()
  await admin.getByText('Changes saved', { exact: true }).waitFor(timeout)
  note('concurrent update conflict can recover explicitly without losing draft')

  // Closing keeps the customer's pending draft visible and reopening restores editing.
  await customer.bringToFront()
  await customerBody.fill('QA unsent draft while ticket closes')
  await customer.locator('form input[type=file]').setInputFiles(fixture)
  await customer.locator('form img[src^="blob:"]').waitFor()
  await admin.bringToFront()
  await admin.locator('#ticket-detail-status').selectOption('closed')
  await admin.locator('#ticket-detail-reason').fill('QA resolved and closed with public summary')
  await admin.getByRole('button', { name: 'Save changes', exact: true }).click()
  await admin.getByText('Changes saved', { exact: true }).waitFor(timeout)
  await refresh(customer)
  await customer.waitForFunction(
    () => document.querySelector('#customer-reply-body')?.readOnly === true,
    timeout,
  )
  check(
    (await customerBody.inputValue()) === 'QA unsent draft while ticket closes',
    'closed state retains customer text',
  )
  check(
    (await customer.locator('form img[src^="blob:"]').count()) === 1,
    'closed state retains original File preview',
  )
  await admin.bringToFront()
  await admin.locator('#ticket-detail-status').selectOption('in_progress')
  await admin.locator('#ticket-detail-reason').fill('QA reopening for follow-up')
  await admin.getByRole('button', { name: 'Save changes', exact: true }).click()
  await admin.getByText('Changes saved', { exact: true }).waitFor(timeout)
  await refresh(customer)
  await customer.waitForFunction(
    () => document.querySelector('#customer-reply-body')?.readOnly === false,
    timeout,
  )
  note('closed/read-only retains customer draft/images and reopening restores editing')

  // Consent to discard on SPA navigation must clear A's body/files before opening B.
  await admin.bringToFront()
  await adminBody.fill('QA discard this reply when changing tickets')
  await conversation.locator('input[type=file]').setInputFiles(fixture)
  admin.once('dialog', (dialog) => dialog.accept())
  await admin.getByRole('link', { name: 'Back to ticket list', exact: true }).click()
  await admin.getByRole('link', { name: 'View ticket ' + reference2, exact: true }).click()
  await admin.locator('#customer-reply-body').waitFor(timeout)
  check((await adminBody.inputValue()) === '', 'accepted discard clears body across Ticket route')
  check(
    (await admin.locator('form img[src^="blob:"]').count()) === 0,
    'accepted discard releases old images before another Ticket',
  )
  check(
    new URL(admin.url()).pathname.endsWith('/' + id2),
    'discard navigation reached second Ticket',
  )
  note('accepted navigation discard cannot carry text/images to another customer')

  // Read-only expiry must keep the existing unsent draft; grant no further writes.
  await admin.goto(runtime.baseUrl + '/admin-portal-update/service-tickets/' + id, {
    waitUntil: 'networkidle',
  })
  admin.once('dialog', (dialog) => dialog.accept())
  await admin.getByRole('button', { name: 'Revoke customer access', exact: true }).click()
  await admin
    .getByText('Existing customer links and sessions have been revoked.', { exact: true })
    .waitFor(timeout)
  await refresh(customer)
  await customer
    .getByText('Your access has expired or been revoked.', { exact: false })
    .waitFor(timeout)
  check(
    (await customerBody.inputValue()) === 'QA unsent draft while ticket closes',
    'revoked customer text remains visible',
  )
  check(
    (await customerBody.getAttribute('readonly')) !== null,
    'revoked customer composer is read-only',
  )
  check(
    (await customer.locator('form img[src^="blob:"]').count()) === 1,
    'revoked customer selected image is retained',
  )
  note('revocation/expiry retains local draft but removes writing capability')

  // Server-side expiry logs out the API without an explicit user discard. RAM-only
  // recovery must restore that same staff member's authorized Ticket, including Files.
  await admin.bringToFront()
  const recoveredText = 'QA staff draft restored after session expiry'
  let lostBeforeExpiry = false
  let recoveredCommitStatus = ''
  await admin.route('**' + adminPath, async (route) => {
    if (route.request().method() === 'POST' && !lostBeforeExpiry) {
      lostBeforeExpiry = true
      // Chrome may omit local file bytes from intercepted multipart postData.
      // Rebuild this controlled fixture using the ORIGINAL captured command JSON,
      // original cookie/CSRF/Origin and exact selected File bytes/name. The real
      // Vite/PHP/SQL request commits before the browser receives an aborted response.
      const request = route.request()
      const original = request.postDataBuffer()
      const payload = /name="payload"\r?\n\r?\n([\s\S]*?)\r?\n--/.exec(
        original?.toString('utf8') || '',
      )?.[1]
      if (!payload) {
        recoveredCommitStatus = 'HARNESS_PAYLOAD_MISSING'
        await route.abort('failed')
        return
      }
      const bytes = await readFile(fixture)
      const headers = await request.allHeaders()
      const form = new FormData()
      form.set('payload', payload)
      form.append('images[]', new Blob([bytes], { type: 'image/webp' }), path.basename(fixture))
      const response = await fetch(request.url(), {
        method: 'POST',
        headers: {
          Cookie: headers.cookie || '',
          Origin: headers.origin || runtime.baseUrl,
          'X-ESI-CSRF': headers['x-esi-csrf'] || '',
        },
        body: form,
        redirect: 'error',
      })
      console.log(
        'Product QA multipart replay: intercepted=' +
          (original?.length || 0) +
          ', originalFile=' +
          bytes.length,
      )
      recoveredCommitStatus = String(response.status)
      if (response.ok) await route.abort('failed')
      else {
        const value = await response.json()
        recoveredCommitStatus += ':' + (value.error || 'unknown')
        await route.fulfill({
          status: response.status,
          contentType: 'application/json',
          body: JSON.stringify(value),
        })
      }
    } else await route.continue()
  })
  await adminBody.fill(recoveredText)
  await conversation.locator('input[type=file]').setInputFiles(fixture)
  await conversation.locator('form img[src^="blob:"]').waitFor()
  await staffSend.click()
  await admin
    .getByRole('alert')
    .filter({ hasText: 'Your reply could not be added' })
    .waitFor(timeout)
  check(
    recoveredCommitStatus.startsWith('200'),
    'pending command was committed before simulated expiry (' + recoveredCommitStatus + ')',
  )
  await admin.locator('#ticket-detail-note').fill('QA internal note restored after expiry')
  const logout = await api(admin, '/api/admin/auth/logout', {})
  check(logout.status === 200, 'isolated server-side session revocation succeeded')
  await refresh(admin)
  await admin.locator('#admin-username').waitFor(timeout)
  await login(admin)
  await adminBody.waitFor(timeout)
  await admin.waitForFunction(
    () =>
      document.querySelector('#customer-reply-body')?.value ===
      'QA staff draft restored after session expiry',
    null,
    timeout,
  )
  check(
    (await admin.locator('#ticket-detail-note').inputValue()) ===
      'QA internal note restored after expiry',
    'same-account reauthentication restores internal note',
  )
  await conversation.locator('form img[src^="blob:"]').waitFor(timeout)
  check(
    (await conversation.locator('form img[src^="blob:"]').count()) === 1,
    'same-account recovery rehydrates retained File rather than a stale blob URL',
  )
  note('Admin session expiry and same-account Login recover text, internal note and original File')
  await staffSend.click()
  await admin.waitForFunction(
    () => document.querySelector('#customer-reply-body')?.value === '',
    null,
    timeout,
  )
  await admin.unroute('**' + adminPath)
  latest = await api(admin, adminPath)
  check(
    latest.value.ticket.messages.filter((message) => message.body === recoveredText).length === 1,
    'reauthentication preserves pending command identity after an unknown COMMIT',
  )
  check(
    latest.value.ticket.messages.find((message) => message.body === recoveredText).images.length ===
      1,
    'unknown-outcome recovery keeps one committed attachment',
  )
  note(
    'lost COMMIT response plus session expiry/Login retry still creates one message and attachment',
  )

  // An explicit Log out is a discard boundary, unlike involuntary expiry.
  await adminBody.fill('QA explicitly discarded on logout')
  await conversation.locator('input[type=file]').setInputFiles(fixture)
  await conversation.locator('form img[src^="blob:"]').waitFor()
  await admin.getByRole('button', { name: 'Log out', exact: true }).click()
  await admin.locator('#admin-username').waitFor(timeout)
  await login(admin)
  await adminBody.waitFor(timeout)
  check((await adminBody.inputValue()) === '', 'explicit logout clears previous reply recovery')
  check(
    (await admin.locator('#ticket-detail-note').inputValue()) === '',
    'explicit logout clears previous internal-note recovery',
  )
  check(
    (await conversation.locator('form img[src^="blob:"]').count()) === 0,
    'explicit logout releases retained Files',
  )
  note('explicit logout discards RAM-only draft recovery')

  // Real records and protected images render at phone/tablet/desktop sizes, both languages.
  for (const lang of ['en', 'th']) {
    for (const width of [375, 768, 1440]) {
      await admin.setViewportSize({ width, height: 1000 })
      await admin.locator('header button[lang=' + lang + ']').click()
      if (width === 375) {
        const heading = await admin.locator('#ticket-summary-title').boundingBox()
        check(heading?.width > 200, 'phone subject keeps readable width alongside status badges')
      }
      await axe(admin, 'Admin ' + lang + ' ' + width)
      await admin.screenshot({
        path: screenshots + '/admin-' + lang + '-' + width + '.png',
        fullPage: true,
        mask: [admin.locator('input[readonly]')],
      })
      await customer.setViewportSize({ width, height: 1000 })
      await customer.locator('header button[lang=' + lang + ']').click()
      await axe(customer, 'Customer ' + lang + ' ' + width)
      await customer.screenshot({
        path: screenshots + '/customer-' + lang + '-' + width + '.png',
        fullPage: true,
      })
    }
  }
  assert.deepEqual(errors, [], 'no browser page errors')
  note('TH/EN at phone 375, tablet 768, desktop 1440: axe WCAG, overflow and screenshots')
  console.log(
    'Service Ticket Product browser checks passed: ' +
      checks +
      '. Isolated LOCAL database only; no mail sent.',
  )
} finally {
  if (browser) await browser.close()
  if (runtime) await runtime.close()
}
