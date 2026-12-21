const { transaction, pool } = require('../database')
const repo = require('../repositories')
const service = require('../services/inventory')
const { thumbnail } = require('../services/photos')
const schema = require('../validations')
const run = (fn) => async (req, res) =>
  res.json(await transaction((db) => fn(db, req)))
const id = (req) => schema.id.parse(Number(req.params.id))
module.exports = {
  products: async (_, res) => res.json((await pool.query(repo.products)).rows),
  snapshot: run(repo.snapshot),
  pages: run(require('../repositories/pages')),
  photo: async (req, res) => {
    const result = await pool.query(
      'select image from product_photos where product=$1',
      [id(req)],
    )
    if (!result.rowCount) return res.sendStatus(404)
    res.type('image/webp').send(result.rows[0].image)
  },
  save: async (req, res) => {
    const { upload, removeUpload, ...p } = schema.product.parse(req.body)
    const image = await thumbnail(upload)
    if (image) p.photo = ''
    const saved = await transaction(async (db) => {
      const item = service.ensure(
        await repo.save(db, p, req.params.id ? id(req) : undefined),
      )
      if (image || removeUpload || p.photo)
        await db.query('delete from product_photos where product=$1', [item.id])
      if (image)
        await db.query(
          'insert into product_photos(product,image) values($1,$2)',
          [item.id, image],
        )
      return item
    })
    res.json(saved)
  },
  adjust: run((db, r) =>
    service.adjust(db, schema.adjust.parse(r.body), r.user.id),
  ),
  move: run((db, r) => service.move(db, schema.move.parse(r.body), r.user.id)),
  order: run((db, r) =>
    service.order(db, schema.order.parse(r.body), r.user.id),
  ),
  resolve: run((db, r) =>
    service.resolve(db, id(r), schema.decision.parse(r.body).status, r.user.id),
  ),
  deactivate: run((db, r) => service.deactivate(db, id(r))),
}
