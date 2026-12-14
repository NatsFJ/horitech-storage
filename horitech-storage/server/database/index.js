const {Pool}=require('pg')
if(!process.env.DATABASE_URL) throw Error('Configure DATABASE_URL')
const pool=new Pool({connectionString:process.env.DATABASE_URL,options:'-c search_path=horitech -c timezone=America/Sao_Paulo'})
async function transaction(fn){
const client=await pool.connect()
try{await client.query('begin');const result=await fn(client);await client.query('commit');return result}
catch(e){await client.query('rollback');throw e}finally{client.release()}
}
module.exports={pool,transaction}
