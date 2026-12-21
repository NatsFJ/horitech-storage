// Use somente pelo assistente local de provisionamento do administrador.
const password = require('node:fs').readFileSync(0, 'utf8').replace(/\r?\n$/, '')
if (password.trim().length < 12 || password.length > 128) {
  console.error('Escolha uma senha entre 12 e 128 caracteres.')
  process.exitCode = 1
} else {
  require('../services/auth').hash(password).then((hash) => console.log(hash))
}
