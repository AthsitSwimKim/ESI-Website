/** Deliberate CLI migration. Reads the selected private PHP profile; never prints it. */
import { spawn } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { getDevRuntimePaths } from './dev-auth.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const [mode = 'check', ...options] = process.argv.slice(2)
const option = (key) =>
  options.find((value) => value.startsWith(`--${key}=`))?.slice(key.length + 3)
const target = option('target')
const database = option('database') || ''
const customConfig = option('config')
if (
  !['check', 'apply', 'resume'].includes(mode) ||
  !['local', 'chaiyo'].includes(target) ||
  options.some((value) => !/^--(?:target|database|config)=.+$/.test(value)) ||
  new Set(options.map((value) => value.split('=')[0])).size !== options.length ||
  (target === 'chaiyo' && customConfig) ||
  (mode !== 'check' && !database)
) {
  console.error(
    'Usage: node scripts/service-ticket-schema.mjs check|apply|resume --target=local|chaiyo [--database=EXACT_NAME] [--config=LOCAL_PRIVATE_PHP_CONFIG]',
  )
  process.exit(1)
}
const runtime = getDevRuntimePaths()
const config = customConfig
  ? path.resolve(root, customConfig)
  : path.join(root, '.esi-admin', target === 'chaiyo' ? 'chaiyo' : 'dev', 'config.php')
const child = spawn(
  runtime.php,
  [
    '-n',
    '-d',
    `extension_dir=${path.join(path.dirname(runtime.php), 'ext')}`,
    '-d',
    'extension=pdo_mysql',
    '-d',
    'extension=openssl',
    '-d',
    'display_errors=0',
    '-d',
    'log_errors=0',
    path.join(root, 'server/php/bin/service-ticket-schema.php'),
    mode,
    target,
    database,
  ],
  {
    cwd: root,
    env: { ...process.env, ESI_ADMIN_CONFIG: config },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'ignore'],
    timeout: 60000,
  },
)
let output = ''
child.stdout.on('data', (chunk) => {
  output += chunk
  if (output.length > 65536) child.kill()
})
child.once('error', () => {
  console.error('SCHEMA_PHP_RUNTIME_UNAVAILABLE')
  process.exitCode = 1
})
child.once('close', (status) => {
  try {
    const result = JSON.parse(output)
    if (!result || typeof result !== 'object' || Array.isArray(result))
      throw new Error('Invalid result')
    console.log(JSON.stringify(result, null, 2))
    process.exitCode = status === 0 ? 0 : 1
  } catch {
    console.error('SCHEMA_OPERATION_FAILED_WITHOUT_DIAGNOSTIC')
    process.exitCode = 1
  }
})
