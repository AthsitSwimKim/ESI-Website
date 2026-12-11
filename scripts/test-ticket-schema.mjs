/** Real MySQL metadata/ownership/migration-safety checks; never selects a remote profile. */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { startDevAuth } from './dev-auth.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const parent = path.join(root, '.esi-admin/dev/schema-tests')
await mkdir(parent, { recursive: true })
const privateRoot = await mkdtemp(path.join(parent, 'run-'))
const cleanupRoot = path.resolve(privateRoot)
if (!cleanupRoot.startsWith(path.resolve(parent) + path.sep))
  throw new Error('Test cleanup escaped its private workspace')
let runtime
function run(binary, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, {
      cwd: root,
      windowsHide: true,
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60000,
    })
    let stdout = '',
      stderr = ''
    child.stdout.on('data', (chunk) => (stdout += chunk))
    child.stderr.on('data', (chunk) => (stderr += chunk))
    child.once('error', reject)
    child.once('close', (code) => resolve({ code, stdout, stderr }))
  })
}
const migrate = async (mode = 'check', database) => {
  const result = await run(process.execPath, [
    'scripts/service-ticket-schema.mjs',
    mode,
    '--target=local',
    `--config=${path.join(privateRoot, 'bootstrap-config.php')}`,
    ...(database ? [`--database=${database}`] : []),
  ])
  return { ...result, body: JSON.parse(result.stdout) }
}
const fixture = async (mode) => {
  const result = await run(
    runtime.php,
    [
      '-c',
      runtime.phpIni,
      '-d',
      'display_errors=stderr',
      '-d',
      'log_errors=0',
      'server/php/tests/ticket-schema.php',
      mode,
    ],
    { ESI_ADMIN_CONFIG: path.join(privateRoot, 'bootstrap-config.php') },
  )
  assert.equal(result.code, 0, result.stderr || result.stdout)
  return result.stdout
}
try {
  runtime = await startDevAuth({ privateRoot, root, writeBridge: false, port: 0 })
  await fixture('empty-fixture')
  const before = await migrate()
  assert.equal(before.code, 0)
  assert.equal(before.body.state, 'absent')
  assert.equal(before.body.readOnly, true)
  const wrongAck = await migrate('apply', 'wrong_database')
  assert.equal(wrongAck.code, 1)
  assert.equal(wrongAck.body.error, 'DATABASE_ACKNOWLEDGEMENT_REQUIRED')
  await fixture('partial')
  const partial = await migrate()
  assert.equal(partial.body.state, 'partial')
  assert.equal(partial.body.existing.length, 1)
  const refuse = await migrate('apply', 'esi_dev')
  assert.equal(refuse.code, 1)
  assert.equal(refuse.body.error, 'PARTIAL_SCHEMA_REQUIRES_EXPLICIT_RESUME')
  const installed = await migrate('resume', 'esi_dev')
  assert.equal(installed.code, 0, installed.stdout)
  assert.equal(installed.body.created.length, 6)
  assert.equal(installed.body.existingStructuresUnchanged, true)
  const idempotent = await migrate('apply', 'esi_dev')
  assert.equal(idempotent.code, 0, idempotent.stdout)
  assert.deepEqual(idempotent.body.created, [])
  console.log((await fixture('checks')).trim())
  await fixture('drift')
  const drift = await migrate()
  assert.equal(drift.code, 1)
  assert.equal(drift.body.error, 'SCHEMA_MISMATCH:service_tickets')
  const noRepair = await migrate('apply', 'esi_dev')
  assert.equal(noRepair.code, 1)
  assert.equal(noRepair.body.error, 'SCHEMA_MISMATCH:service_tickets')
  assert.deepEqual(noRepair.body.created, [])
  console.log(
    'PASS local migration: readonly preflight, exact target acknowledgement, partial refusal/resume, unchanged rerun, metadata drift refusal, ownership/unique/UTF8 constraints',
  )
} finally {
  if (runtime) await runtime.stop()
  await rm(cleanupRoot, { recursive: true, force: true })
}
