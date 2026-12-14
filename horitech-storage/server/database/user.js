const { pool } = require('./')
const { hash } = require('../services/auth')
const { z } = require('zod')
async function create() {
  const login = z
    .string()
    .regex(/^[a-z0-9._-]{2,50}$/)
    .parse(process.argv[2])
  const role = z.enum(['admin', 'operator']).parse(process.argv[3])
  const password = require('node:fs')
    .readFileSync(0, 'utf8')
    .replace(/\r?\n$/, '')
  if (password.trim().length < 12 || password.length > 128) throw Error()
  await pool.query('insert into users(login,role,hash) values($1,$2,$3)', [
    login,
    role,
    await hash(password),
  ])
}
create()
  .catch(() => {
    console.error('Confira login único, perfil, senha e conexão.')
    process.exitCode = 1
  })
  .finally(() => pool.end())
