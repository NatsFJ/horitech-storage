const test = require('node:test')
const assert = require('node:assert/strict')
require('./database/use-test-db')
const { pool } = require('./database')
const { random, hash } = require('./services/auth')
test('API PostgreSQL', async (t) => {
  const server = require('./server').listen(0, '127.0.0.1')
  await require('node:events').once(server, 'listening')
  t.after(() => {
    server.close()
    return pool.end()
  })
  const login = random().slice(0, 15),
    password = random()
  await pool.query("insert into users(login,hash,role) values($1,$2,'admin')", [
    login,
    await hash(password),
  ])
  let cookie = ''
  async function call(path, body, method = body ? 'POST' : 'GET') {
    const r = await fetch(
      'http://127.0.0.1:' + server.address().port + '/api/' + path,
      {
        method,
        headers: {
          cookie,
          'X-Horitech': '1',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      },
    )
    if (r.headers.has('set-cookie'))
      cookie = r.headers.get('set-cookie').split(';')[0]
    const data = await r.json()
    if (r.status >= 500) assert.fail(JSON.stringify(data))
    return { ...data, status: r.status }
  }
  assert.equal((await call('snapshot')).status, 401)
  await call('login', { login, password })
  const p = {
    code: login,
    name: 'Teste',
    description: '',
    category: 'teste',
    maker: '',
    machines: '',
    gauge: '',
    location: '',
    photo: '',
    price: '1.42',
    minimum: 1,
  }
  const product = (await call('products', p)).id
  assert.ok(product)
  await t.test(
    'páginas sem sobreposição, volume integral e monitor',
    async () => {
      assert.equal((await call('backup')).status, 200)
      assert.equal((await call('history?before=abc')).status, 400)
      const item = (await call('products', { ...p, code: login + 'X' })).id
      for (let i = 0; i < 51; i++)
        assert.equal(
          (await call('movements', { product: item, delta: 1, reason: 'lote' }))
            .status < 300,
          true,
        )
      const first = await call('history?rank=1&product=' + item)
      assert.equal(first.items.length, 50)
      assert.equal(Number(first.rank[0][2]), 51)
      const second = await call(
        'history?product=' + item + '&before=' + first.next,
      )
      assert.equal(second.items.length, 1)
      assert.ok(second.items[0].id < first.next)
      assert.equal((await call('snapshot')).movements.length, 4)
      assert.equal((await call('requests')).status, 200)
    },
  )
  const move = (delta) => call('movements', { product, delta, reason: 'teste' })
  const order = (quantity) =>
    call('requests', { product, quantity, requester: 'teste' })
  const resolve = (id, status = 'atendida') =>
    call('requests/' + id, { status }, 'PATCH')
  const race = async (fn) =>
    assert.deepEqual(
      (await Promise.all([fn(), fn()])).map((r) => r.status).sort(),
      [200, 409],
    )
  await t.test('código único e validação', async () => {
    assert.equal((await call('products', p)).status, 409)
    assert.equal((await move(0)).status, 400)
  })
  await t.test(
    'foto autenticada, edição e rejeição de arquivo inválido',
    async () => {
      const upload = (
        await require('sharp')({
          create: { width: 20, height: 10, channels: 3, background: 'orange' },
        })
          .jpeg()
          .toBuffer()
      ).toString('base64')
      const path = 'products/' + product
      assert.equal(
        (await call(path, { ...p, upload, name: 'Editado' }, 'PUT')).name,
        'Editado',
      )
      const url =
        'http://127.0.0.1:' + server.address().port + '/api/' + path + '/photo'
      assert.equal((await fetch(url)).status, 401)
      assert.equal(
        (await fetch(url, { headers: { cookie } })).headers.get('content-type'),
        'image/webp',
      )
      assert.equal(
        (await call(path, { ...p, upload: 'YWJj' }, 'PUT')).status,
        400,
      )
      assert.equal(
        (await call(path, { ...p, removeUpload: true }, 'PUT')).status,
        200,
      )
      assert.equal((await fetch(url, { headers: { cookie } })).status, 404)
    },
  )
  await t.test('saídas concorrentes', async () => {
    await move(10)
    await race(() => move(-6))
  })
  await t.test('rollback por saldo e baixa única', async () => {
    const { id } = await order(5)
    assert.equal((await resolve(id)).status, 409)
    await move(1)
    await race(() => resolve(id))
    const s = await call('snapshot')
    assert.equal(s.products.find((p) => p.id === product).stock, 0)
    assert.equal(s.movements.filter((m) => m.request === id).length, 1)
  })
  await t.test('histórico e valor preservados', async () => {
    const before = await call('snapshot')
    await call('products/' + product, { ...p, name: 'Renomeado' }, 'PUT')
    const s = await call('snapshot')
    assert.equal(
      s.movements.find((m) => m.product === product).product_name,
      p.name,
    )
    assert.equal(s.value, before.value)
    await assert.rejects(
      pool.query('delete from movements where product=$1', [product]),
      /Histórico permanente/,
    )
  })
  await t.test('ajuste concorrente exige o saldo conferido', async () => {
    const adjust = (expected, counted) =>
      call('adjustments', { product, expected, counted, reason: 'Contagem' })
    await race(() => adjust(0, 7))
    assert.equal((await adjust(7, 0)).delta, -7)
  })
  await t.test('pendência, cancelamento e inativação', async () => {
    const { id } = await order(2)
    const off = () => call('products/' + product, {}, 'DELETE')
    assert.equal((await off()).status, 409)
    await resolve(id, 'cancelada')
    assert.equal((await resolve(id)).status, 409)
    assert.equal((await off()).active, false)
    assert.equal((await move(1)).status, 409)
  })
  await t.test('perfil e sessão', async () => {
    await pool.query("update users set role='operator' where login=$1", [login])
    assert.equal((await call('products', p)).status, 403)
    await call('logout', {})
    assert.equal((await call('me')).status, 401)
  })

  await t.test('limite persistente por conta', async () => {
    const { digest } = require('./services/auth')
    await pool.query(
      "insert into login_attempts values($1,9,now()+interval '1 minute')",
      [digest(login)],
    )
    assert.equal(
      (await call('login', { login, password: 'incorreta' })).status,
      401,
    )
    assert.equal((await call('login', { login, password })).status, 429)
  })
})
