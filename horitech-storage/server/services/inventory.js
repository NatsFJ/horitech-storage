function ensure(item, message = 'Produto indisponível.') {
  if (!item) throw Object.assign(Error(message), { business: true })
  return item
}
async function move(db, { product, delta, reason }, user, request = null) {
  ensure(
    (
      await db.query(
        'update products set stock=stock+$2 where id=$1 and active and stock+$2>=0',
        [product, delta],
      )
    ).rowCount,
    'Saldo insuficiente ou produto inativo.',
  )
  return (
    await db.query(
      'insert into movements(product,delta,reason,owner,request,product_code,product_name) select id,$2,$3,$4,$5,code,name from products where id=$1 returning *',
      [product, delta, reason, user, request],
    )
  ).rows[0]
}
async function lock(db, id) {
  return ensure(
    (
      await db.query(
        'select stock from products where id=$1 and active for update',
        [id],
      )
    ).rows[0],
  )
}
async function adjust(db, { product, expected, counted, reason }, user) {
  const { stock } = await lock(db, product)
  ensure(
    stock === expected,
    'O saldo mudou. Confira o estoque antes de ajustar.',
  )
  ensure(stock !== counted, 'O saldo já coincide com a contagem.')
  return move(
    db,
    {
      product,
      delta: counted - stock,
      reason: 'Ajuste de inventário • ' + reason,
    },
    user,
  )
}
async function order(db, { product, quantity, requester }, user) {
  await lock(db, product)
  return (
    await db.query(
      'insert into requests(product,quantity,requester,owner) values($1,$2,$3,$4) returning *',
      [product, quantity, requester, user],
    )
  ).rows[0]
}
async function resolve(db, id, status, user) {
  const r = ensure(
    (
      await db.query(
        "update requests set status=$2,resolved_by=$3,resolved_at=now() where id=$1 and status='pendente' returning *",
        [id, status, user],
      )
    ).rows[0],
    'Solicitação ausente ou encerrada.',
  )
  if (status === 'atendida')
    await move(
      db,
      {
        product: r.product,
        delta: -r.quantity,
        reason: 'Solicitação #' + id + ' • ' + r.requester,
      },
      user,
      id,
    )
  return r
}
async function deactivate(db, id) {
  await lock(db, id)
  return ensure(
    (
      await db.query(
        "update products set active=false where id=$1 and stock=0 and not exists(select from requests where product=$1 and status='pendente') returning *",
        [id],
      )
    ).rows[0],
    'Zere o estoque e resolva as solicitações pendentes.',
  )
}
module.exports = { adjust, ensure, move, order, resolve, deactivate }
