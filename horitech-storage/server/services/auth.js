const crypto = require('node:crypto')
const derive = require('node:util').promisify(crypto.scrypt)
const random = () => crypto.randomBytes(32).toString('hex')
const digest = (s) => crypto.createHash('sha256').update(s).digest('hex')
async function hash(password, salt = random()) {
  return (
    salt +
    '.' +
    (
      await derive(password, salt, 64, { N: 131072, maxmem: 192 * 1024 ** 2 })
    ).toString('hex')
  )
}
async function matches(password, saved) {
  const candidate = await hash(password, saved?.split('.')[0])
  return (
    !!saved &&
    crypto.timingSafeEqual(Buffer.from(candidate), Buffer.from(saved))
  )
}
module.exports = { hash, matches, random, digest }
