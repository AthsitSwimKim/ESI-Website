/** Real PDO/domain/concurrency regression checks in an isolated local MariaDB. Never Chaiyo. */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { startDevAuth } from './dev-auth.mjs'
const root = fileURLToPath(new URL('../', import.meta.url))
const parent = path.join(root, '.esi-admin/dev/ticket-tests')
await mkdir(parent, { recursive: true })
const privateRoot = await mkdtemp(path.join(parent, 'run-'))
const cleanupRoot = path.resolve(privateRoot)
if (!cleanupRoot.startsWith(path.resolve(parent) + path.sep))
  throw new Error('Cleanup escaped isolated test root')
let runtime
function run(binary, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, {
      cwd: root,
      windowsHide: true,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 120000,
    })
    let stdout = '',
      stderr = ''
    child.stdout.on('data', (data) => (stdout += data))
    child.stderr.on('data', (data) => (stderr += data))
    child.once('error', reject)
    child.once('close', (code) => resolve({ code, stdout, stderr }))
  })
}
async function php(mode = 'checks', race) {
  const result = await run(
    runtime.php,
    [
      '-c',
      runtime.phpIni,
      '-d',
      'display_errors=stderr',
      '-d',
      'log_errors=0',
      'server/php/tests/ticket-service.php',
      mode,
    ],
    {
      ESI_ADMIN_CONFIG: path.join(privateRoot, 'bootstrap-config.php'),
      ESI_TICKET_TEST: '1',
      ...(race ? { ESI_TICKET_RACE: JSON.stringify(race) } : {}),
    },
  )
  assert.equal(result.code, 0, result.stderr || 'Ticket isolated process failed')
  return JSON.parse(result.stdout)
}
try {
  runtime = await startDevAuth({ root, privateRoot, writeBridge: false, port: 0 })
  const migration = await run(process.execPath, [
    'scripts/service-ticket-schema.mjs',
    'apply',
    '--target=local',
    '--database=esi_dev',
    `--config=${path.join(privateRoot, 'bootstrap-config.php')}`,
  ])
  assert.equal(migration.code, 0, 'Isolated schema installation failed')
  const fixture = await php()
  const intakeKey = 'isolated-concurrent-intake-key'
  const intake = { kind: 'intake', draft: { ...fixture.draft, requestKey: intakeKey } }
  const intakes = await Promise.all([php('worker', intake), php('worker', intake)])
  assert(intakes.every((r) => r.ok))
  assert.equal(intakes[0].reference, intakes[1].reference)
  const identical = {
    ...fixture.race,
    kind: 'reply',
    body: 'Concurrent same-key reply',
    key: 'isolated-concurrent-reply-key',
  }
  const replies = await Promise.all([php('worker', identical), php('worker', identical)])
  assert(replies.every((r) => r.ok))
  assert.equal(replies[0].messageId, replies[1].messageId)
  const verified = await php('verify-race', { ...fixture.race, intakeKey })
  const updates = await Promise.all(
    ['one', 'two'].map((label) =>
      php('worker', {
        ...fixture.race,
        kind: 'update',
        version: 1,
        status: 'in_progress',
        body: 'Concurrent staff ' + label,
        key: 'isolated-concurrent-admin-' + label,
      }),
    ),
  )
  assert.equal(
    updates.filter((r) => r.ok).length,
    1,
    'Only one editor may write from the same lockVersion',
  )
  assert(updates.some((r) => r.error === 'VERSION_CONFLICT'))
  console.log(
    `PASS ticket domain: ${fixture.checks + verified.checks + 6} checks; intake/messages/files/idempotency/privacy/editor scope/sessions/expiry/revoke/closed state/rate limits and real parallel PDO intake/reply/version races`,
  )
} finally {
  if (runtime) await runtime.stop()
  await rm(cleanupRoot, { recursive: true, force: true })
}
