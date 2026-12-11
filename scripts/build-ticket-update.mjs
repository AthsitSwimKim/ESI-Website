/** Build a credential-free delta against the verified D60 public overlay and tested private PHP. */
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { cp, lstat, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { inflateRawSync } from 'node:zlib'

const root = fileURLToPath(new URL('../', import.meta.url))
const packages = path.join(root, '.esi-admin/packages')
const staging = path.join(packages, 'ticket-update')
const fullStage = path.join(packages, 'chaiyo')
const zipPath = path.join(root, 'ESI-Service-Ticket-Update.zip')
if (process.argv.slice(2).some((value) => value !== '--check-baseline'))
  throw new Error('Usage: node scripts/build-ticket-update.mjs [--check-baseline]')
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const normalized = (value) => value.replaceAll('\\', '/')
const safeName = (value) =>
  value &&
  !value.includes('\\') &&
  !value.includes('\0') &&
  !value.startsWith('/') &&
  !/^[A-Za-z]:/.test(value) &&
  value.split('/').every((part) => part !== '' && part !== '.' && part !== '..')
function withinPrivate(value) {
  const resolved = path.resolve(value)
  if (!resolved.startsWith(path.join(root, '.esi-admin') + path.sep))
    throw new Error('Baseline source escaped the workspace private directory')
  return resolved
}

/** Read ordinary ZIP32 entries in memory, without extracting any caller-controlled path. */
function unzip(bytes) {
  const end = bytes.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]))
  if (end < 0 || end < bytes.length - 65557) throw new Error('ZIP end record missing')
  const count = bytes.readUInt16LE(end + 10)
  let offset = bytes.readUInt32LE(end + 16)
  if (count === 65535 || offset === 0xffffffff) throw new Error('ZIP64 is not supported')
  const entries = new Map()
  for (let index = 0; index < count; index++) {
    if (bytes.readUInt32LE(offset) !== 0x02014b50) throw new Error('Invalid ZIP central header')
    const flags = bytes.readUInt16LE(offset + 8)
    const method = bytes.readUInt16LE(offset + 10)
    const compressed = bytes.readUInt32LE(offset + 20)
    const size = bytes.readUInt32LE(offset + 24)
    const nameLength = bytes.readUInt16LE(offset + 28)
    const local = bytes.readUInt32LE(offset + 42)
    const name = bytes.subarray(offset + 46, offset + 46 + nameLength).toString('utf8')
    offset += 46 + nameLength + bytes.readUInt16LE(offset + 30) + bytes.readUInt16LE(offset + 32)
    if (name.endsWith('/')) {
      if (!safeName(name.slice(0, -1))) throw new Error('Unsafe ZIP directory')
      continue
    }
    if (!safeName(name) || entries.has(name) || flags & 1 || ![0, 8].includes(method))
      throw new Error('Unsafe or unsupported ZIP entry')
    if (size > 128 * 1024 * 1024 || compressed === 0xffffffff || local === 0xffffffff)
      throw new Error('Unexpected ZIP entry size')
    if (bytes.readUInt32LE(local) !== 0x04034b50) throw new Error('Invalid ZIP local header')
    const localNameLength = bytes.readUInt16LE(local + 26)
    if (bytes.subarray(local + 30, local + 30 + localNameLength).toString('utf8') !== name)
      throw new Error('ZIP entry name mismatch')
    const start = local + 30 + localNameLength + bytes.readUInt16LE(local + 28)
    const source = bytes.subarray(start, start + compressed)
    const content = method === 8 ? inflateRawSync(source, { maxOutputLength: size + 1 }) : source
    if (content.length !== size) throw new Error('ZIP content size mismatch')
    entries.set(name, { hash: sha(content), size })
  }
  return entries
}

async function tree(directory, prefix = '') {
  const entries = new Map()
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const filename = path.join(directory, item.name)
    const relative = prefix + item.name
    if ((await lstat(filename)).isSymbolicLink()) throw new Error('Symlink in deployment tree')
    if (item.isDirectory()) {
      for (const [name, value] of await tree(filename, relative + '/')) entries.set(name, value)
    } else if (item.isFile()) {
      if (!safeName(relative)) throw new Error('Unsafe deployment filename')
      const bytes = await readFile(filename)
      entries.set(relative, { hash: sha(bytes), size: bytes.length })
    }
  }
  return entries
}
function same(left, right) {
  return left?.hash === right?.hash && left?.size === right?.size
}
function managed(name) {
  return (
    /(?:^|\/)(?:config\.php|ticket-mail\.php|connection\.json|state\.json)$/.test(name) ||
    name.startsWith('.esi-admin-production/data/') ||
    (name.startsWith('httpdocs/images/uploads/') && !name.endsWith('/.htaccess'))
  )
}
function deployable(name) {
  return (
    !managed(name) &&
    (name.startsWith('httpdocs/') ||
      name.startsWith('.esi-admin-production/src/') ||
      [
        '.esi-admin-production/config.example.php',
        '.esi-admin-production/ticket-mail.example.php',
        '.esi-admin-production/bin/send-ticket-notifications.php',
        '.esi-admin-production/seed.json',
        '.esi-admin-production/.htaccess',
        'READ-ME-FIRST.md',
      ].includes(name))
  )
}

const source = JSON.parse(
  await readFile(path.join(packages, 'ticket-update-baseline-source.json'), 'utf8'),
)
const oldBytes = await readFile(withinPrivate(source.oldZip))
if (sha(oldBytes) !== source.sha256 || oldBytes.length !== source.size)
  throw new Error('Captured baseline ZIP changed')
const baseline = unzip(oldBytes)
let web = new Map(
  [...baseline]
    .filter(([name]) => name.startsWith('httpdocs/'))
    .map(([name, value]) => [name.slice(9), value]),
)
const patchSources = [
  [source.passwordVerification, 'ESI-Password-Icon-Update.zip'],
  [source.adminVerification, 'ESI-Admin-Portal-Update.zip'],
]
let finalVerification
for (const [metadataFile, archive] of patchSources) {
  const metadata = JSON.parse(await readFile(withinPrivate(metadataFile), 'utf8'))
  const patchBytes = await readFile(path.join(root, archive))
  if (metadata.overlayMatchesBuild !== true || sha(patchBytes) !== metadata.sha256)
    throw new Error('Earlier public patch verification failed')
  const expected = new Set(metadata.files)
  const patch = unzip(patchBytes)
  for (const [entry, value] of patch) {
    const name = entry.startsWith('httpdocs/') ? entry.slice(9) : entry
    if (!expected.delete(name)) throw new Error('Unexpected file in verified earlier patch')
    web.set(name, value)
  }
  if (expected.size) throw new Error('Earlier patch is incomplete')
  finalVerification = metadata
}
const verifiedOverlay = await tree(withinPrivate(finalVerification.overlay))
for (const [name, value] of verifiedOverlay)
  if (!same(value, web.get(name))) throw new Error('Verified public overlay has changed: ' + name)
// Retained old hashed assets are legitimate, but only files in the verified overlay
// count as the current public baseline for a minimal, complete update.
web = verifiedOverlay
for (const [name] of [...baseline]) if (name.startsWith('httpdocs/')) baseline.delete(name)
for (const [name, value] of web) baseline.set('httpdocs/' + name, value)
const tested = JSON.parse(await readFile(withinPrivate(source.passwordVerification), 'utf8'))
const testedPrivate = path.join(
  path.dirname(withinPrivate(tested.baseline)),
  '.esi-admin-production',
)
const testedTree = await tree(testedPrivate)
for (const [name, value] of baseline) {
  if (name.startsWith('.esi-admin-production/') && deployable(name)) {
    if (!same(value, testedTree.get(name.slice('.esi-admin-production/'.length))))
      throw new Error('Private baseline differs from the tested release: ' + name)
  }
}

if (process.argv.includes('--check-baseline')) {
  console.log(
    JSON.stringify({ baselineVerified: true, files: baseline.size, sourceSha256: source.sha256 }),
  )
  process.exit(0)
}
const desired = await tree(fullStage)
const releaseZip = await readFile(path.join(root, 'ESI-Chaiyo-Hosting.zip'))
const releaseEntries = unzip(releaseZip)
for (const [name, value] of desired)
  if (!same(value, releaseEntries.get(name)))
    throw new Error('Full ZIP does not match staging: ' + name)
if (releaseEntries.size !== desired.size) throw new Error('Full ZIP contains unexpected entries')
const changed = []
for (const [name, value] of desired) {
  if (managed(name)) {
    if (!same(value, baseline.get(name)))
      throw new Error('Runtime-managed file changed; requires separate data handling: ' + name)
  } else if (!deployable(name)) throw new Error('Unclassified release file: ' + name)
  else if (!same(value, baseline.get(name))) changed.push(name)
}
if (!changed.length) throw new Error('No deployment changes')

// This fixed generated stage never contains the owner's live data or configuration.
if (path.dirname(staging) !== packages || path.basename(staging) !== 'ticket-update')
  throw new Error('Invalid update staging path')
await rm(staging, { recursive: true, force: true })
await mkdir(staging, { recursive: true })
for (const name of changed) {
  await mkdir(path.dirname(path.join(staging, name)), { recursive: true })
  await cp(path.join(fullStage, name), path.join(staging, name))
}
const readme = `# ESI Service Ticket update — D74

แพ็กเกจนี้มีเฉพาะไฟล์ใหม่/เปลี่ยนจาก baseline Admin Portal ที่ตรวจไว้ (D60)
แตกที่โฟลเดอร์หลักโดเมนซึ่งมี httpdocs อยู่ข้างใน รวมไฟล์ซ่อนและ .esi-admin-production
สำรอง Database, private data และ config ก่อนอัปโหลด อย่าลบโฟลเดอร์เดิม/hashed assets เดิม
อย่าเขียนทับ config.php, ticket-mail.php, data หรือรูปที่อัปโหลดจริง

ตาราง Service Ticket ทั้ง 7 ถูกสร้างใน esithcom_website แล้ว ไม่ต้อง import ซ้ำหรือ DROP
PHP ต้องเป็น8.1+ มี PDO MySQL/GD/fileinfo และเขียน private Ticket files ได้
การแจ้งเตือน Ticket ใหม่ให้ทีม ESI ต้องตั้ง ticket-mail.php ส่วนตัวและตั้ง Scheduled Task ตามคู่มือ
หากมี Ticket พร้อมรูปจาก Dev Chaiyo ต้องย้าย originals ส่วนตัวไป Hosting ตาม metadata ก่อนใช้

ตรวจฟอร์ม /service-ticket และ Admin /admin-portal-update/service-tickets หลังติดตั้ง
สร้างลิงก์ลูกค้าผ่าน Admin ส่งให้ผู้ติดต่อที่ตรวจสอบแล้ว; ลิงก์ใช้ครั้งเดียวและเพิกถอนได้
คู่มือฉบับเต็มอยู่ใน READ-ME-FIRST.md และเอกสาร database/service-ticket-backend.md ในโปรเจกต์
`
await writeFile(path.join(staging, 'SERVICE-TICKET-UPDATE.md'), readme)
const manifest = Object.fromEntries(changed.map((name) => [name, desired.get(name)]))
await writeFile(
  path.join(staging, 'SERVICE-TICKET-MANIFEST.json'),
  JSON.stringify(manifest, null, 2) + '\n',
)

const temporary = path.join(packages, 'ESI-Service-Ticket-Update.tmp.zip')
const quote = (value) => "'" + value.replaceAll("'", "''") + "'"
const script = `$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path -LiteralPath ${quote(temporary)}) { Remove-Item -LiteralPath ${quote(temporary)} }
$esiStage=[System.IO.Path]::GetFullPath(${quote(staging)}).TrimEnd([char]92,[char]47)
$esiArchive=[System.IO.Compression.ZipFile]::Open(${quote(temporary)},[System.IO.Compression.ZipArchiveMode]::Create)
try { foreach ($esiFile in Get-ChildItem -LiteralPath $esiStage -Recurse -Force -File) {
  $esiEntry=$esiFile.FullName.Substring($esiStage.Length+1).Replace([char]92,[char]47)
  [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($esiArchive,$esiFile.FullName,$esiEntry,[System.IO.Compression.CompressionLevel]::Optimal) | Out-Null
} } finally { $esiArchive.Dispose() }
Move-Item -LiteralPath ${quote(temporary)} -Destination ${quote(zipPath)} -Force
`
const result = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
  windowsHide: true,
  encoding: 'utf8',
})
if (result.status !== 0)
  throw new Error('Delta ZIP creation failed: ' + result.stderr.slice(0, 300))
const zipBytes = await readFile(zipPath)
const delta = unzip(zipBytes)
const stageFiles = await tree(staging)
for (const [name, value] of stageFiles)
  if (!same(value, delta.get(name))) throw new Error('Delta archive mismatch: ' + name)
if (delta.size !== stageFiles.size || changed.some(managed))
  throw new Error('Unsafe delta contents')
const overlay = new Map(baseline)
for (const name of changed) overlay.set(name, delta.get(name))
for (const [name, value] of desired)
  if (!same(value, overlay.get(name))) throw new Error('Overlay differs from full release: ' + name)
const report = {
  baseline: normalized(finalVerification.overlay),
  baselineZipSha256: source.sha256,
  files: changed,
  bytes: zipBytes.length,
  sha256: sha(zipBytes),
  fullReleaseSha256: sha(releaseZip),
  overlayMatchesFullRelease: true,
  retainedBaselineOnlyFiles: [...baseline.keys()].filter((name) => !desired.has(name)).length,
  liveConfigDataUploadsIncluded: false,
  verifiedAt: new Date().toISOString(),
}
await writeFile(
  path.join(packages, 'ticket-update-verification.json'),
  JSON.stringify(report, null, 2) + '\n',
)
console.log(
  JSON.stringify({
    files: changed.length,
    bytes: report.bytes,
    sha256: report.sha256,
    overlayMatchesFullRelease: true,
    archive: zipPath,
  }),
)
