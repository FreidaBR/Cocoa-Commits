import { storage } from './store.mjs'
const s = storage()
const handle = process.argv[2]?.toLowerCase()
if (!handle) throw Error('Pass a registered username.')
const row = s.db.prepare('SELECT id FROM users WHERE login=?').get(handle)
if (!row) throw Error('No such account in this database.')
const grant = process.argv[3] !== '--remove'
s.tx(() => {
  s.db.prepare('UPDATE users SET admin=? WHERE id=?').run(grant ? 1 : 0, row.id)
  s.audit('local-operator', 'admin', row.id, grant ? 'granted' : 'revoked')
})
console.log('Moderator role ' + (grant ? 'granted to ' : 'removed from ') + handle)
s.db.close()
