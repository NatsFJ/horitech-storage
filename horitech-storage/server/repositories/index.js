const products='select * from products order by name,id'
async function snapshot(db){
await db.query('set transaction isolation level repeatable read, read only')
return {products:(await db.query(products)).rows,
movements:(await db.query('select m.*,u.login from movements m join users u on m.owner=u.id order by m.created desc,m.id desc')).rows,
requests:(await db.query('select r.*,u.login from requests r join users u on r.owner=u.id order by r.id desc')).rows,
value:(await db.query('select coalesce(sum(price*stock),0) as total from products where active')).rows[0].total}
}
async function save(db,p,id){
const keys=Object.keys(p)
const params=keys.map((_,i)=>'$'+(i+1))
const sql=id?'update products set ('+keys+')=('+params+') where active and id=$'+(keys.length+1):'insert into products('+keys+') values('+params+')'
return (await db.query(sql+' returning *',[...Object.values(p),...(id?[id]:[])])).rows[0]
}
module.exports={snapshot,save,products}
