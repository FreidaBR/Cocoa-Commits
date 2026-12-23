import { cp } from 'node:fs/promises'

await cp('dist', process.env.VERCEL_PUBLIC_DIR || 'public', {
  recursive: true,
  force: true,
})
