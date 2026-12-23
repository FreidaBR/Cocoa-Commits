// Vercel detects this root entry point and runs the existing Node server.
// Vercel's filesystem is temporary, so this path is only for a demo deployment.
process.env.COMMONS_VERCEL_SERVER = '1'
process.env.HOST ||= '0.0.0.0'
process.env.COMMONS_DB ||= '/tmp/christmas-commons.sqlite'

await import('./server/start.mjs')
