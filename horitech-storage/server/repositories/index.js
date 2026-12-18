const products =
  'select p.*,exists(select 1 from movements where product=p.id) as moved,f.version from products p left join product_photos f on f.product=p.id order by name,id'
async function snapshot(db) {
  await db.query('set transaction isolation level repeatable read, read only')
  return {
    products: (await db.query(products)).rows,
    movements: (
      await db.query(
        'select m.*,u.login from movements m join users u on m.owner=u.id order by m.id desc limit 4',
      )
    ).rows,
    pending: (
      await db.query(
        "select count(*)::int as n from requests where status='pendente'",
      )
    ).rows[0].n,
    value: (
      await db.query(
        'select coalesce(sum(price*stock),0) as total from products where active',
      )
    ).rows[0].total,
  }
}
async function save(db, p, id) {
  const keys = [
    'code',
    'name',
    'description',
    'category',
    'maker',
    'machines',
    'gauge',
    'location',
    'price',
    'minimum',
    'photo',
  ]
  const params = keys.map((_, i) => '$' + (i + 1))
  const sql = id
    ? 'update products set (' +
      keys +
      ')=(' +
      params +
      ') where active and id=$' +
      (keys.length + 1)
    : 'insert into products(' + keys + ') values(' + params + ')'
  return (
    await db.query(sql + ' returning *', [
      ...keys.map((k) => p[k]),
      ...(id ? [id] : []),
    ])
  ).rows[0]
}
module.exports = { snapshot, save, products }
