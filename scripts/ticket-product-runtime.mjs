/** Disposable Product E2E runtime; never reads/replaces the owner's live Dev bridge. */
import { cp, mkdir, mkdtemp, rm } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { startDevAuth } from './dev-auth.mjs'

const repositoryRoot = fileURLToPath(new URL('../', import.meta.url))
export async function startTicketProductRuntime() {
  const parent = path.join(repositoryRoot, '.esi-admin/ticket-product-tests')
  await mkdir(parent, { recursive: true })
  const root = await mkdtemp(path.join(parent, 'run-'))
  let vite, auth
  async function close() {
    if (vite) await vite.close()
    if (auth) await auth.stop()
    const resolved = path.resolve(root)
    if (!resolved.startsWith(path.resolve(parent) + path.sep))
      throw new Error('Product E2E cleanup escaped isolated root')
    await rm(resolved, { recursive: true, force: true })
  }
  try {
    for (const entry of [
      'src',
      'public',
      'server',
      'shared',
      'database',
      'vite.config.ts',
      'package.json',
      'index.html',
      'tsconfig.json',
      'tsconfig.app.json',
      'tsconfig.node.json',
      'tsconfig.test.json',
    ])
      await cp(path.join(repositoryRoot, entry), path.join(root, entry), { recursive: true })
    vite = await createServer({
      root,
      clearScreen: false,
      server: { host: 'localhost', port: 0, fs: { allow: [root, repositoryRoot] } },
    })
    await vite.listen()
    const baseUrl = vite.resolvedUrls.local[0].replace(/\/$/, '')
    auth = await startDevAuth({
      root,
      privateRoot: path.join(root, '.esi-admin/dev'),
      origins: [baseUrl],
      port: 0,
      writeBridge: true,
    })
    return { baseUrl, credentials: { username: auth.username, password: auth.password }, close }
  } catch (error) {
    await close()
    throw error
  }
}
