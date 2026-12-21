const { z } = require('zod')
const id = z.coerce.number().int().positive().max(2147483647).optional()
const query = z.strictObject({
  before: id,
  product: id,
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  rank: z.literal('1').optional(),
})
module.exports = async function pages(db, req) {
  const { before, product, from, to, rank } = query.parse(req.query)
  if (req.path === '/requests') {
    const result = await db.query(
      'select r.*,u.login from requests r join users u on r.owner=u.id where ($1::int is null or r.id<$1) order by r.id desc limit 51',
      [before],
    )
    return page(result.rows)
  }
  await db.query('set transaction isolation level repeatable read, read only')
  const filter =
    ' from movements m where ($1::int is null or m.product=$1) and ($2::date is null or m.created >= $2::date) and ($3::date is null or m.created < $3::date+1)'
  const args = [product, from, to]
  const result = await db.query(
    'select m.*,u.login from (select m.*' +
      filter +
      ' and ($4::int is null or m.id<$4) order by m.id desc limit 51) m join users u on u.id=m.owner order by m.id desc',
    [...args, before],
  )
  const totals = rank
    ? (
        await db.query(
          'select p.code,p.name,t.volume from (select m.product,sum(abs(m.delta::bigint)) as volume' +
            filter +
            ' group by m.product) t join products p on p.id=t.product order by t.volume desc,p.id',
          args,
        )
      ).rows
    : []
  return {
    ...page(result.rows),
    rank: totals.map((r) => [r.code, r.name, r.volume]),
  }
}
function page(rows) {
  return {
    items: rows.slice(0, 50),
    next: rows.length > 50 ? rows[49].id : null,
  }
}
