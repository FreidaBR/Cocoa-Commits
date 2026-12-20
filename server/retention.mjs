const day = 86400000
// Prune on startup and daily. Keep open incidents available for human review.
// All comparisons are millisecond UTC instants, including the dates inside JSON.
export function prune(s, now = Date.now()) {
  return s.tx(() => {
    const db = s.db
    const run = (sql, ...values) => db.prepare(sql).run(...values)
    run('DELETE FROM sessions WHERE expires<=?', now)
    run('DELETE FROM commands WHERE created<?', now - 7 * day)
    run('DELETE FROM audit WHERE at<?', now - 365 * day)
    run("DELETE FROM records WHERE kind IN ('checkin','notice') AND created<?", now - 30 * day)
    run(
      "DELETE FROM records WHERE kind='contact' AND json_extract(body,'$.status')='pending' AND created<?",
      now - 14 * day,
    )
    run("DELETE FROM records WHERE kind='advent' AND created<?", now - 400 * day)
    run(
      "DELETE FROM records WHERE kind='verify' AND COALESCE(json_extract(body,'$.expires'),created)<?",
      now - 90 * day,
    )
    run(
      "DELETE FROM records WHERE kind='report' AND json_extract(body,'$.status') IN ('resolved','dismissed','suspended') AND COALESCE(json_extract(body,'$.decided'),created)<?",
      now - 180 * day,
    )
    for (const e of s.all('event')) {
      if (e.when < now - 30 * day) {
        run(
          "DELETE FROM records WHERE parent=? AND kind IN ('santa','seat','checkin','social','save')",
          e.id,
        )
        s.remove(e.id)
      }
    }
    for (const c of s.all('case')) {
      if (
        ['RESOLVED', 'MERGED', 'CANCELLED'].includes(c.status) &&
        c.timeline.at(-1).at < now - 90 * day
      ) {
        run("DELETE FROM records WHERE parent=? AND kind='pledge'", c.id)
        s.remove(c.id)
      }
    }
    run(`DELETE FROM photos WHERE id NOT IN (
 SELECT json_extract(body,'$.photo') FROM records WHERE json_type(body,'$.photo')='text'
 UNION SELECT json_extract(t.value,'$.photo') FROM records r, json_each(r.body,'$.timeline') t WHERE r.kind='case' AND json_type(t.value,'$.photo')='text'
 )`)
  })
}
