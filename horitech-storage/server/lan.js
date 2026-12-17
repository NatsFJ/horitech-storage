const { readFileSync } = require('node:fs')
const { isIPv4 } = require('node:net')
const { createServer } = require('node:https')
const { X509Certificate } = require('node:crypto')
const ip = process.env.LAN_IP
if (!isIPv4(ip) || !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip))
  throw Error('Configure LAN_IP com o IPv4 privado do servidor.')
if (
  !['localhost', '127.0.0.1', '[::1]'].includes(
    new URL(process.env.DATABASE_URL).hostname,
  )
)
  throw Error('Use PostgreSQL local no modo LAN.')
process.env.NODE_ENV = 'production'
process.env.SERVE_UI = 'true'
const cert = readFileSync('tls/servidor.pem')
if (!new X509Certificate(cert).checkIP(ip))
  throw Error('Gere o certificado para o LAN_IP configurado.')
const server = createServer(
  {
    cert,
    key: readFileSync('tls/chave.pem'),
    minVersion: 'TLSv1.2',
  },
  require('./server'),
)
server.listen(Number(process.env.LAN_PORT || 8443), ip, () => {
  console.log(
    'Horitech disponível em https://' + ip + ':' + server.address().port,
  )
})
