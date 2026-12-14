const { Pool } = require('pg')
if (!process.env.DATABASE_URL) throw Error('Configure DATABASE_URL')
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 10000,
  onConnect: async (client) => {
    await client.query(
      "set search_path=horitech; set timezone='America/Sao_Paulo'; set statement_timeout='30s'",
    )
  },
})
pool.on('error', (e) => console.error('Conexão ociosa encerrada', e.code))
async function transaction(fn) {
  const client = await pool.connect()
  try {
    await client.query('begin')
    const result = await fn(client)
    await client.query('commit')
    return result
  } catch (e) {
    await client.query('rollback')
    throw e
  } finally {
    client.release()
  }
}
module.exports = { pool, transaction }
