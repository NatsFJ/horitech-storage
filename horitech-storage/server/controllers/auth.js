const { z } = require('zod')
const { pool } = require('../database')
const { random, digest, matches } = require('../services/auth')

const credentials = z.strictObject({
  login: z
    .string()
    .trim()
    .regex(/^[a-z0-9._-]{2,50}$/),
  password: z.string().min(1).max(128),
})
// Limit simultaneous scrypt allocations on a small instance.
let hashing = 0
async function login(req, res) {
  const input = credentials.parse(req.body)
  if (hashing >= 2)
    return res
      .status(503)
      .json({ error: 'Login ocupado. Tente novamente em instantes.' })
  const account = digest(input.login)
  await pool.query('delete from login_attempts where expires<=now()')
  const attempt = await pool.query(
    `insert into login_attempts values($1,1,now()+interval '15 minutes')
on conflict(account) do update set attempts=login_attempts.attempts+1
where login_attempts.attempts<10 returning attempts`,
    [account],
  )
  if (!attempt.rowCount)
    return res
      .status(429)
      .json({ error: 'Muitas tentativas. Aguarde 15 minutos.' })
  const user = (
    await pool.query('select * from users where login=$1', [input.login])
  ).rows[0]
  if (hashing >= 2)
    return res
      .status(503)
      .json({ error: 'Login ocupado. Tente novamente em instantes.' })
  hashing++
  try {
    if (!(await matches(input.password, user?.hash)))
      return res.status(401).json({ error: 'Usuário ou senha inválidos.' })
  } finally {
    hashing--
  }
  const token = random()
  await pool.query('delete from login_attempts where account=$1', [account])
  await pool.query('delete from sessions where expires<=now()')
  await pool.query(
    "insert into sessions values($1,$2,now()+interval '8 hours')",
    [digest(token), user.id],
  )
  res
    .cookie('sid', token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 28800000,
    })
    .json({ login: user.login, role: user.role })
}
async function logout(req, res) {
  await pool.query('delete from sessions where token=$1', [req.token])
  res.clearCookie('sid').json({})
}
module.exports = { login, logout }
