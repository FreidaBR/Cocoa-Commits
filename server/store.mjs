import { DatabaseSync } from 'node:sqlite'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
export const defaultFile = process.env.COMMONS_DB || join(homedir(), '.christmas-commons', 'pilot.db')
export function check(ok, message = 'Not allowed', status = 403) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
const decode = (row) =>
  row && {
    ...JSON.parse(row.body),
    id: row.id,
    owner: row.owner,
    parent: row.parent,
    created: row.created,
  }
export function storage(file = defaultFile) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true, mode: 0o700 })
  const db = new DatabaseSync(file)
  db.exec(`PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,login TEXT UNIQUE NOT NULL,hash TEXT NOT NULL,admin INTEGER DEFAULT 0,profile TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(key TEXT PRIMARY KEY,owner TEXT REFERENCES users ON DELETE CASCADE,expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY,kind TEXT NOT NULL,owner TEXT NOT NULL,parent TEXT NOT NULL,created INTEGER NOT NULL,body TEXT NOT NULL CHECK(json_valid(body)));
 CREATE INDEX IF NOT EXISTS by_kind ON records(kind,created);
 CREATE INDEX IF NOT EXISTS by_owner ON records(owner,kind);
 CREATE INDEX IF NOT EXISTS by_parent ON records(parent,kind);
 CREATE UNIQUE INDEX IF NOT EXISTS singleton ON records(kind,owner,parent) WHERE kind IN ('seat','advent','save','pledge','verify','block','score','checkin','social');
 CREATE TABLE IF NOT EXISTS photos(id TEXT PRIMARY KEY,owner TEXT NOT NULL,bytes BLOB NOT NULL);
 CREATE TABLE IF NOT EXISTS commands(owner TEXT,nonce TEXT,created INTEGER,PRIMARY KEY(owner,nonce));
 CREATE TABLE IF NOT EXISTS audit(id TEXT PRIMARY KEY,at INTEGER,reviewer TEXT,action TEXT,target TEXT,result TEXT);`)
  function tx(work, readOnly = false) {
    db.exec(readOnly ? 'BEGIN' : 'BEGIN IMMEDIATE')
    try {
      const out = work()
      db.exec('COMMIT')
      return out
    } catch (e) {
      db.exec('ROLLBACK')
      throw e
    }
  }
  function user(id) {
    const r = db.prepare('SELECT id,login,admin,profile FROM users WHERE id=?').get(id)
    return r ? { ...JSON.parse(r.profile), login: r.login, id: r.id, admin: !!r.admin } : null
  }
  function profile({ id, login, admin, ...rest }) {
    db.prepare('UPDATE users SET profile=? WHERE id=?').run(JSON.stringify(rest), id)
  }
  function put(kind, owner, parent, body, id = randomUUID()) {
    db.prepare(
      'INSERT INTO records VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body WHERE records.kind=excluded.kind AND records.owner=excluded.owner AND records.parent=excluded.parent',
    ).run(id, kind, owner, parent, Date.now(), JSON.stringify(body))
    return id
  }
  const update = (kind, { id, owner, parent, created, ...data }) => put(kind, owner, parent, data, id)
  const get = (kind, id) =>
    decode(db.prepare('SELECT * FROM records WHERE kind=? AND id=?').get(kind, id))
  function need(kind, id) {
    const r = get(kind, id)
    check(r, 'Record not found', 404)
    return r
  }
  const one = (kind, owner, parent = '') =>
    decode(
      db
        .prepare('SELECT * FROM records WHERE kind=? AND owner=? AND parent=?')
        .get(kind, owner, parent),
    )
  const all = (kind) =>
    db.prepare('SELECT * FROM records WHERE kind=? ORDER BY created DESC').all(kind).map(decode)
  const mine = (kind, owner) =>
    db
      .prepare('SELECT * FROM records WHERE kind=? AND owner=? ORDER BY created DESC')
      .all(kind, owner)
      .map(decode)
  const related = (kind, parent) =>
    db
      .prepare('SELECT * FROM records WHERE kind=? AND parent=? ORDER BY created')
      .all(kind, parent)
      .map(decode)
  const remove = (id) => db.prepare('DELETE FROM records WHERE id=?').run(id)
  const blocked = (a, b) => !!(one('block', a, b) || one('block', b, a))
  const audit = (actor, action, target, result) =>
    db
      .prepare('INSERT INTO audit VALUES(?,?,?,?,?,?)')
      .run(randomUUID(), Date.now(), actor, action, target, result)
  function notify(id, message, route, due = 0) {
    if (user(id)?.notify) put('notice', id, route, { message, due, read: false })
  }
  function replace(kind, id, parent, body) {
    return put(kind, id, parent, body, one(kind, id, parent)?.id)
  }
  return {
    db,
    tx,
    user,
    profile,
    put,
    update,
    get,
    need,
    one,
    all,
    mine,
    related,
    remove,
    blocked,
    audit,
    notify,
    replace,
  }
}
