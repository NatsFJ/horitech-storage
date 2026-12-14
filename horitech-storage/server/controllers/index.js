const {transaction,pool}=require('../database')
const repo=require('../repositories')
const service=require('../services/inventory')
const schema=require('../validations')
const run=fn=>async(req,res)=>res.json(await transaction(db=>fn(db,req)))
const id=req=>schema.id.parse(Number(req.params.id))
module.exports={
products:async(_,res)=>res.json((await pool.query(repo.products)).rows),
snapshot:run(repo.snapshot),
save:run(async(db,r)=>service.ensure(await repo.save(db,schema.product.parse(r.body),r.params.id?id(r):undefined))),
move:run((db,r)=>service.move(db,schema.move.parse(r.body),r.user.id)),
order:run((db,r)=>service.order(db,schema.order.parse(r.body),r.user.id)),
resolve:run((db,r)=>service.resolve(db,id(r),schema.decision.parse(r.body).status,r.user.id)),
deactivate:run((db,r)=>service.deactivate(db,id(r)))
}
