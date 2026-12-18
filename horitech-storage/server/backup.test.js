const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { prune } = require('./backup')
test('retém 30 dias, arquivos alheios e duas cópias mesmo após pausa', (t) => {
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'horitec-'))
  t.after(() => fs.rmSync(dir, { recursive: true }))
  const now = Date.now()
  const file = (d) => 'horitec-' + (now - d * 86400000) + '-1234abcd.dump'
  for (const n of [file(40), file(35), file(30), file(1), 'manual.dump'])
    fs.writeFileSync(path.join(dir, n), '')
  prune(dir, now)
  assert.deepEqual(fs.readdirSync(dir).sort(), [
    file(30),
    file(1),
    'manual.dump',
  ])
  prune(dir, now + 90 * 86400000)
  assert.equal(fs.readdirSync(dir).length, 3)
})
