const url = process.env.TEST_DATABASE_URL
if (
  !url ||
  !new URL(url).pathname.endsWith('_test') ||
  url === process.env.DATABASE_URL
)
  throw Error('Use TEST_DATABASE_URL isolada com sufixo _test')
process.env.DATABASE_URL = url
