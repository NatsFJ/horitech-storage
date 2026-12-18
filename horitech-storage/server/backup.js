const fs = require('node:fs')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { createHash, randomUUID } = require('node:crypto')
const local = path.join(
  process.env.LOCALAPPDATA || require('node:os').homedir(),
  'Horitec',
  'Backups',
)
const stateFile = path.join(local, 'status.json')
const config = path.join(local, 'destino.json')
const day = 86400000
function status() {
  try {
    return JSON.parse(fs.readFileSync(stateFile, 'utf8'))
  } catch {
    return { last: null }
  }
}
function space(dir) {
  const s = fs.statfsSync(dir)
  return {
    free: Math.floor((s.bavail * s.bsize) / 1048576),
    low: s.bavail < 0.1 * s.blocks || s.bavail * s.bsize < 5 * 1024 ** 3,
  }
}
function prune(dir, now) {
  const files = fs
    .readdirSync(dir)
    .filter((n) => /^horitec-\d{13}-[a-f0-9]{8}\.dump$/.test(n))
    .sort()
  for (const n of files.slice(0, -2)) {
    if (Number(n.split('-')[1]) >= now - 30 * day) continue
    fs.unlinkSync(path.join(dir, n))
  }
}
async function digest(file) {
  const hash = createHash('sha256')
  for await (const chunk of fs.createReadStream(file)) hash.update(chunk)
  return hash.digest('hex')
}
function configure(root) {
  if (!path.isAbsolute(root) || !fs.statSync(root).isDirectory())
    throw Error('Destino inválido')
  const dir = path.join(fs.realpathSync(root), 'Horitec-Externo')
  if (
    path.parse(dir).root.toLowerCase() === path.parse(local).root.toLowerCase()
  )
    throw Error('Escolha outra unidade')
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  const marker = path.join(dir, '.horitec-id')
  if (!fs.existsSync(marker))
    fs.writeFileSync(marker, randomUUID(), { flag: 'wx' })
  fs.writeFileSync(
    config,
    JSON.stringify({ dir, id: fs.readFileSync(marker, 'utf8') }),
    { mode: 0o600 },
  )
}
async function backup() {
  fs.mkdirSync(local, { recursive: true, mode: 0o700 })
  const now = Date.now()
  const name = 'horitec-' + now + '-' + randomUUID().slice(0, 8) + '.dump'
  const file = path.join(local, name)
  const state = {
    ...status(),
    attempt: now,
    error: null,
    external: fs.existsSync(config),
  }
  let step = 'Espaço no disco local'
  let tmp = file + '.part'
  try {
    state.disk = space(local)
    const url = new URL(process.env.DATABASE_URL)
    const bin = process.env.PG_BIN || 'C:/Program Files/PostgreSQL/19/bin'
    if (!url.pathname.slice(1) || !url.username) throw Error()
    const env = {
      ...process.env,
      PGHOST: url.searchParams.get('host') || url.hostname,
      PGPORT: url.port || '5432',
      PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
      PGUSER: decodeURIComponent(url.username),
      PGPASSWORD: decodeURIComponent(url.password),
    }
    delete env.DATABASE_URL
    const run = (name, args) =>
      execFileSync(path.join(bin, name), args, {
        env,
        stdio: 'ignore',
        windowsHide: true,
      })
    step = 'Exportação PostgreSQL'
    run('pg_dump', [
      '-w',
      '-Fc',
      '--exclude-table-data=horitech.sessions',
      '-f',
      tmp,
    ])
    step = 'Validação do arquivo'
    run('pg_restore', [
      '--exit-on-error',
      '-f',
      process.platform === 'win32' ? 'NUL' : '/dev/null',
      tmp,
    ])
    const hash = await digest(tmp)
    fs.renameSync(tmp, file)
    state.last = now
    state.sha256 = hash
    state.disk = space(local)
    if (state.external) {
      step = 'Cópia externa'
      const { dir, id } = JSON.parse(fs.readFileSync(config, 'utf8'))
      if (!id || fs.readFileSync(path.join(dir, '.horitec-id'), 'utf8') !== id)
        throw Error()
      const target = path.join(dir, name)
      tmp = target + '.part'
      fs.copyFileSync(file, tmp, fs.constants.COPYFILE_EXCL)
      if ((await digest(tmp)) !== hash) throw Error()
      fs.renameSync(tmp, target)
      state.copied = now
      state.externalDisk = space(dir)
      prune(dir, now)
    }
    step = 'Retenção local'
    prune(local, now)
    console.log('Backup validado', file)
    if (state.disk.low || state.externalDisk?.low)
      console.warn('Pouco espaço disponível')
  } catch {
    state.error = step
    console.error('Falha em', step)
    process.exitCode = 1
  } finally {
    try {
      fs.rmSync(tmp, { force: true })
    } catch {
      /* destino desconectado */
    }
    fs.writeFileSync(stateFile, JSON.stringify(state), { mode: 0o600 })
  }
}
if (require.main === module) {
  fs.mkdirSync(local, { recursive: true, mode: 0o700 })
  if (process.argv[2]) configure(process.argv[2])
  backup()
}
module.exports = { status, space, prune, local }
module.exports.monitor = () => {
  const { last, error, external, copied, externalDisk } = status()
  const disk = space(process.env.LOCALAPPDATA || require('node:os').homedir())
  return {
    last,
    error,
    external,
    copied,
    externalDisk,
    disk,
    stale: !last || Date.now() - last > 36 * 3600000,
  }
}
