import { prune } from './retention.mjs'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, extname } from 'node:path'
import { storage } from './store.mjs'
import { api } from './api.mjs'
const dev = process.argv.includes('--dev')
const port = Number(process.env.PORT || (dev ? 5192 : 4192))
const vercelServer = process.env.COMMONS_VERCEL_SERVER === '1'
const host = process.env.HOST || (vercelServer ? '0.0.0.0' : '127.0.0.1')
if (
  !['localhost', '127.0.0.1', '::1'].includes(host) &&
  !process.env.PUBLIC_ORIGIN?.startsWith('https://') &&
  !vercelServer
)
  throw Error('Set PUBLIC_ORIGIN to the public HTTPS origin behind your reverse proxy.')
export const store = storage()
const handler = api(
  store,
  vercelServer && !process.env.PUBLIC_ORIGIN ? { origin: null } : undefined,
)
prune(store)
const daily = setInterval(() => {
  try {
    prune(store)
  } catch (e) {
    console.error('Retention failed', e.code)
  }
}, 86400000)
daily.unref()
const base = fileURLToPath(new URL(vercelServer ? '../public/' : '../dist/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.svg': 'image/svg+xml',
}
export const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)')
  if (req.url.startsWith('/api/')) return handler(req, res)
  if (vite) return vite.middlewares(req, res)
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://tiles.openfreemap.org; worker-src 'self' blob:; img-src 'self' data: blob: https://tiles.openfreemap.org; frame-ancestors 'none'; object-src 'none'; base-uri 'none'",
  )
  try {
    const path = req.url.split('?')[0]
    const file = resolve(base, path === '/' ? 'index.html' : path.slice(1))
    if (!file.startsWith(base) || !Object.hasOwn(types, extname(file))) throw Error()
    const data = await readFile(file)
    res.setHeader('Content-Type', types[extname(file)])
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})
const vite = dev
  ? await (
      await import('vite')
    ).createServer({
      server: {
        middlewareMode: true,
        hmr: { server },
        fs: {
          deny: [
            '.env',
            '.env.*',
            '*.{crt,pem,db,db-shm,db-wal,sqlite,sqlite3}',
            '**/.git/**',
            '**/.test/**',
          ],
        },
      },
      appType: 'spa',
    })
  : null
server.once('close', () => clearInterval(daily))
server.listen(port, host, () =>
  console.log('Christmas Commons http://' + host + ':' + server.address().port),
)
