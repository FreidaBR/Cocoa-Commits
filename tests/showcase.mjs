import { request } from 'playwright'
import { fixture } from './fixture.mjs'
// No browser automation is required for an interactive demo. Each API client has its own cookie jar.
const app = await fixture({
  newContext: async () => {
    const client = await request.newContext()
    return { request: client, close: () => client.dispose() }
  },
})
console.log(
  'Local showcase at ' +
    app.origin +
    '. All listings marked Demo and all accounts are temporary. Register a new participant or use the following accounts in separate browser profiles.',
)
for (const actor of [app.host, app.buddy, app.reviewer, app.carer])
  console.log(actor.login, actor.password)
process.once('SIGINT', () => void app.close())
