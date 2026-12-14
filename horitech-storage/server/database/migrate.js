const { pool, transaction } = require('./')
const fs = require('node:fs')
const dir = __dirname + '/migrations/'
transaction(async (db) => {
  await db.query('select pg_advisory_xact_lock(875412)')
  await db.query(
    'create schema if not exists horitech; create table if not exists migrations(version text primary key)',
  )
  for (const file of fs.readdirSync(dir).sort()) {
    if (
      (
        await db.query(
          'insert into migrations values($1) on conflict do nothing',
          [file],
        )
      ).rowCount
    )
      await db.query(fs.readFileSync(dir + file, 'utf8'))
  }
}).finally(() => pool.end())
