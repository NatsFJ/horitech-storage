const express = require('express')
const { rateLimit } = require('express-rate-limit')
const { z } = require('zod')
const auth = require('./controllers/auth')
const { session } = require('./middlewares/auth')
const app = express()
app.use(require('helmet')())
if (process.env.SERVE_UI === 'true') {
  const dist = require('node:path').resolve(__dirname, '../dist')
  const index = require('node:path').join(dist, 'index.html')
  require('node:fs').accessSync(index)
  if (process.env.RENDER === 'true') {
    const manifest = JSON.parse(
      require('node:fs').readFileSync(
        require('node:path').join(dist, 'manifest.webmanifest'),
        'utf8',
      ),
    )
    app.get('/manifest.webmanifest', (_, res) =>
      res
        .type('application/manifest+json')
        .send({
          ...manifest,
          name: 'Horitec Storage Online',
          short_name: 'Horitec Online',
        }),
    )
  }
  app.use(express.static(dist, { index: false }))
  app.get(
    [
      '/',
      '/dashboard',
      '/estoque',
      '/movimentacoes',
      '/solicitacoes',
      '/relatorios',
    ],
    (_, res) =>
      res.sendFile(index, { headers: { 'Cache-Control': 'no-cache' } }),
  )
} else {
  app.get('/', (_, res) => res.send('API da Horitec Storage'))
}
app.get('/health', async (_req, res) => {
  await require('./database').pool.query(
    'select id from horitech.products limit 0',
  )
  res.json({ ok: true })
})
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store')
  if (
    req.method !== 'GET' &&
    (!req.is('application/json') || req.get('X-Horitech') !== '1')
  )
    return res.status(403).json({ error: 'Origem inválida.' })
  next()
})
app.post(
  '/api/login',
  rateLimit({
    windowMs: 900000,
    limit: 60,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => req.socket.remoteAddress,
    message: { error: 'Muitas tentativas. Aguarde 15 minutos.' },
  }),
  express.json({ limit: '2kb' }),
  auth.login,
)
app.use(session)
app.get('/api/me', (req, res) => res.json(req.user))
app.post('/api/logout', auth.logout)
app.use('/api', require('./routes'))
app.get('/products', require('./controllers').products)
app.use((err, req, res, _next) => {
  if (
    err instanceof z.ZodError ||
    err.status === 400 ||
    err.status === 413 ||
    ['22003', '22021'].includes(err.code)
  )
    return res
      .status(400)
      .json({ error: 'Verifique os campos, limites e formatos.' })
  if (err.code === '23505')
    return res.status(409).json({ error: 'Registro duplicado.' })
  if (err.business) return res.status(409).json({ error: err.message })
  console.error('Erro interno', err.code || err.name)
  res.status(500).json({ error: 'Falha interna.' })
})
if (require.main === module) app.listen(process.env.PORT || 3000)
module.exports = app
