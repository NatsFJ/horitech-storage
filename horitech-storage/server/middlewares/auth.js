const { pool } = require('../database')
const { digest } = require('../services/auth')
async function session(req, res, next) {
  req.token = digest(
    req.headers.cookie?.match(/(?:^|; *)sid=([a-f0-9]{64})(?:;|$)/)?.[1] || '',
  )
  req.user = (
    await pool.query(
      'select id,login,role from sessions join users on owner=id where token=$1 and expires>now()',
      [req.token],
    )
  ).rows[0]
  if (!req.user) return res.status(401).json({ error: 'Entre novamente.' })
  next()
}
function admin(req, res, next) {
  if (req.user.role !== 'admin')
    return res.status(403).json({ error: 'Acesso restrito.' })
  next()
}
module.exports = { session, admin }
