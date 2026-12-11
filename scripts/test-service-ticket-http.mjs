/** Real HTTP/PHP/SQL tests in a disposable LOCAL runtime. Never reads Chaiyo credentials. */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { startDevAuth } from './dev-auth.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const parent = path.join(root, '.esi-admin/ticket-http-tests')
const privateRoot = path.join(parent, randomUUID())
const cleanupRoot = path.resolve(privateRoot)
if (!cleanupRoot.startsWith(path.resolve(parent) + path.sep))
  throw new Error('Ticket HTTP cleanup escaped isolated test root')
const origin = 'http://localhost:5173'
let runtime,
  checks = 0
const check = (value, label) => {
  assert.ok(value, label)
  checks++
}
const key = () => randomUUID().replaceAll('-', '')
const image = await readFile(path.join(root, 'public/images/solutions/cctv-security-1.webp'))
function runPhp(file, args = [], config = path.join(privateRoot, 'bootstrap-config.php')) {
  return new Promise((resolve, reject) => {
    const child = spawn(runtime.php, ['-c', runtime.phpIni, file, ...args], {
      cwd: root,
      env: { ...process.env, ESI_ADMIN_CONFIG: config },
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.once('error', reject)
    child.once('close', (code) =>
      code === 0
        ? resolve(output)
        : reject(new Error('Isolated Ticket test PHP failed: ' + output.slice(0, 300))),
    )
  })
}
class Client {
  cookies = new Map()
  csrf = ''
  async request(
    route,
    { payload, files, csrf = this.csrf, requestOrigin = origin, method, raw = false } = {},
  ) {
    const headers = {
      Cookie: [...this.cookies].map(([name, value]) => name + '=' + value).join('; '),
    }
    if (requestOrigin !== null) headers.Origin = requestOrigin
    if (csrf) headers['X-ESI-CSRF'] = csrf
    let body
    if (payload !== undefined) {
      if (files) {
        body = new FormData()
        body.set('payload', JSON.stringify(payload))
        for (const file of files)
          body.append(
            'images[]',
            new Blob([file.bytes || image], { type: file.type || 'image/webp' }),
            file.name || 'QA-camera.webp',
          )
      } else {
        headers['Content-Type'] = 'application/json'
        body = JSON.stringify(payload)
      }
    }
    const response = await fetch(runtime.endpoint + route, {
      headers,
      method: method || (body ? 'POST' : 'GET'),
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
    })
    const setCookies = response.headers.getSetCookie()
    for (const cookie of setCookies) {
      const pair = cookie.split(';')[0],
        at = pair.indexOf('=')
      this.cookies.set(pair.slice(0, at), pair.slice(at + 1))
    }
    check(
      response.headers.get('cache-control')?.includes('no-store'),
      'private/no-store on every Ticket response',
    )
    check(response.headers.get('x-content-type-options') === 'nosniff', 'nosniff on every response')
    if (raw) return { response, bytes: Buffer.from(await response.arrayBuffer()), setCookies }
    const result = await response.json()
    if (result.csrfToken) this.csrf = result.csrfToken
    return { response, result, setCookies }
  }
}
try {
  runtime = await startDevAuth({ privateRoot, port: 0, origins: [origin], writeBridge: false })
  await runPhp('server/php/bin/service-ticket-schema.php', ['apply', 'local', 'esi_dev'])
  const customer = new Client(),
    admin = new Client(),
    outsider = new Client()
  const publicBase = '/api/service-ticket'
  const draft = {
    name: 'QA local contact',
    company: 'QA example company',
    email: 'qa-local@example.test',
    phone: '0000000000',
    site: 'QA site',
    system: 'cctv-security',
    impact: 'partial',
    subject: 'QA isolated Ticket',
    details: 'QA isolated report <script>never executable</script>',
    requestKey: key(),
  }
  let r = await outsider.request('/api/admin/service-tickets')
  check(r.response.status === 401, 'Admin Ticket list requires authentication')
  r = await customer.request(publicBase + '/session')
  check(r.result.authenticated === false && customer.csrf, 'anonymous signed CSRF handshake')
  check(
    r.setCookies.every((cookie) => /HttpOnly/i.test(cookie) && /SameSite=Lax/i.test(cookie)),
    'anonymous cookies are HttpOnly and Lax per the approved design',
  )
  r = await customer.request(publicBase + '/intake', { payload: draft, files: [], csrf: '' })
  check(r.response.status === 403, 'intake rejects missing CSRF')
  r = await customer.request(publicBase + '/intake', {
    payload: draft,
    files: [],
    requestOrigin: 'https://evil.example',
  })
  check(r.response.status === 403, 'intake rejects hostile Origin')
  r = await customer.request(publicBase + '/intake', {
    payload: draft,
    files: [
      { bytes: Buffer.from('<svg onload=alert(1)>'), type: 'image/jpeg', name: 'malicious.jpg' },
    ],
  })
  check(r.response.status === 400, 'server validates image bytes rather than claimed MIME')
  r = await customer.request(publicBase + '/intake', {
    payload: draft,
    files: Array.from({ length: 6 }, (_, i) => ({ name: i + '.webp' })),
  })
  check(r.response.status === 400, 'six images reject atomically instead of PHP truncation')
  r = await customer.request(publicBase + '/intake', {
    payload: draft,
    files: [{ name: 'QA-camera.webp' }],
  })
  check(
    r.response.ok && /^ST-20\d\d-\d{6,}$/.test(r.result.reference),
    'real intake commits and returns reference',
  )
  check(r.result.notification === 'disabled', 'receipt does not claim email delivery')
  const reference = r.result.reference,
    id = reference.split('-').at(-1).replace(/^0+/, '')
  const customerPath = publicBase + '/customer/' + reference
  r = await customer.request(publicBase + '/intake', {
    payload: draft,
    files: [{ name: 'QA-camera.webp' }],
  })
  check(
    r.response.ok && r.result.reference === reference,
    'intake same-key retry returns original reference',
  )
  r = await customer.request(publicBase + '/intake', {
    payload: { ...draft, subject: 'Changed same key' },
    files: [{ name: 'QA-camera.webp' }],
  })
  check(r.response.status === 409, 'same intake key with different payload conflicts')
  r = await customer.request(publicBase + '/intake', {
    payload: { ...draft, email: ' '.repeat(240) + draft.email },
    files: [{ name: 'QA-camera.webp' }],
  })
  check(
    r.response.status === 429,
    'email quota uses the canonical address even with leading whitespace longer than its transport cap',
  )
  r = await customer.request(customerPath)
  check(r.response.status === 401, 'knowing Ticket number alone gives no access')
  await admin.request('/api/admin/auth/session')
  r = await admin.request('/api/admin/auth/login', {
    payload: { username: runtime.username, password: runtime.password },
  })
  check(r.response.ok, 'existing Admin authentication works')
  r = await admin.request('/api/admin/service-tickets')
  check(
    r.result.tickets.length === 1,
    'one Ticket only after duplicate requests and invalid images',
  )
  const adminPath = '/api/admin/service-tickets/' + id
  r = await admin.request(adminPath)
  let ticket = r.result.ticket
  const update = {
    lockVersion: ticket.lockVersion,
    status: 'waiting_customer',
    impact: 'partial',
    assigneeId: null,
    publicReply: 'QA public team reply',
    internalNote: 'PRIVATE-NOTE-NEVER-CUSTOMER',
    reason: '',
    requestKey: key(),
  }
  r = await admin.request(adminPath, { payload: update, files: [{ name: 'QA-staff.webp' }] })
  check(r.response.ok, 'staff reply and private note update atomically')
  ticket = r.result.ticket
  r = await admin.request(adminPath + '/access-link', { payload: { requestKey: key() } })
  check(r.response.ok && r.result.token, 'authorized Admin can issue a manual customer link')
  const token = r.result.token
  r = await outsider.request(publicBase + '/access', { payload: { token } })
  check(r.response.status === 403, 'access exchange needs anonymous CSRF')
  const anonymousCsrf = customer.csrf
  r = await customer.request(publicBase + '/access', { payload: { token } })
  check(
    r.response.ok && r.result.reference === reference,
    'explicit POST exchanges grant for scoped session',
  )
  check(
    r.setCookies.some(
      (cookie) =>
        cookie.toLowerCase().includes('path=' + customerPath.toLowerCase()) &&
        /HttpOnly/i.test(cookie),
    ),
    'session cookie is scoped to one Ticket API path',
  )
  r = await customer.request(publicBase + '/access', { payload: { token }, csrf: anonymousCsrf })
  check(r.response.status === 401, 'single-use grant cannot be redeemed again with valid CSRF')
  await customer.request(customerPath + '/session')
  r = await customer.request(customerPath)
  check(
    r.response.ok &&
      r.result.ticket.messages.some((message) => message.body === update.publicReply),
    'customer sees public team reply',
  )
  check(
    !JSON.stringify(r.result).includes('PRIVATE-NOTE-NEVER-CUSTOMER') &&
      !JSON.stringify(r.result).includes('lockVersion'),
    'customer DTO excludes notes and internal version metadata',
  )
  const imageUrl = r.result.ticket.images[0].url
  r = await customer.request(imageUrl, { raw: true })
  check(r.response.ok && r.bytes.equals(image), 'authorized image returns validated original bytes')
  r = await outsider.request(imageUrl)
  check(r.response.status === 401, 'private image is not public')
  const reply = { body: 'QA customer reply', requestKey: key() }
  r = await customer.request(customerPath + '/replies', {
    payload: reply,
    files: [{ name: 'QA-reply.webp' }],
  })
  check(r.response.ok && r.result.messageId, 'customer can reply with attachment')
  const messageId = r.result.messageId
  r = await customer.request(customerPath + '/replies', {
    payload: reply,
    files: [{ name: 'QA-reply.webp' }],
  })
  check(
    r.response.ok && r.result.messageId === messageId,
    'reply retry does not create another message or file',
  )
  r = await admin.request(adminPath)
  ticket = r.result.ticket
  check(ticket.status === 'in_progress', 'customer reply advances waiting status in same command')
  r = await admin.request(adminPath, { payload: { ...update, requestKey: key() }, files: [] })
  check(r.response.status === 409, 'stale Admin version cannot overwrite newer customer activity')
  r = await admin.request(adminPath, {
    payload: {
      lockVersion: ticket.lockVersion,
      status: 'closed',
      impact: ticket.impact,
      assigneeId: null,
      publicReply: 'QA resolution summary',
      internalNote: '',
      reason: '',
      requestKey: key(),
    },
    files: [],
  })
  check(r.response.ok, 'closing commits a public summary')
  r = await customer.request(customerPath + '/replies', {
    payload: { body: 'Late closed reply', requestKey: key() },
    files: [],
  })
  check(r.response.status === 409, 'closed Ticket rejects new reply')
  r = await admin.request(adminPath + '/revoke-access', { payload: { requestKey: key() } })
  check(r.response.ok, 'Admin can revoke customer sessions and grants')
  r = await customer.request(customerPath)
  check(r.response.status === 401, 'revoked session immediately loses access')
  r = await outsider.request(publicBase + '/session')
  r = await outsider.request(publicBase + '/request-link', {
    payload: { reference, email: draft.email },
  })
  const found = JSON.stringify(r.result)
  r = await outsider.request(publicBase + '/request-link', {
    payload: { reference: 'ST-2026-999999', email: 'missing@example.test' },
  })
  check(
    r.response.ok && JSON.stringify(r.result) === found,
    'link request does not disclose matching Ticket/email',
  )
  console.log(
    `Service Ticket real HTTP/PHP/SQL checks passed: ${checks}. Isolated LOCAL database only; no email delivery.`,
  )
} finally {
  if (runtime) await runtime.stop()
  await rm(cleanupRoot, { recursive: true, force: true })
}
