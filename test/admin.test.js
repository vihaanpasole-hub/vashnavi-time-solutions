import {test} from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/admin.js'
const original=global.fetch
async function invoke(body,headers={}){
 const req={method:'POST',headers:{host:'localhost:3000',origin:'http://localhost:3000','content-type':'application/json',...headers},body}
 const res={headers:{},setHeader(k,v){this.headers[k]=v},end(s){this.body=JSON.parse(s)}}
 await handler(req,res);return res
}
const response=data=>({ok:true,status:200,json:async()=>data})
test('admin API enforces access, cookies and allowed fields',async()=>{
 try{
 let calls=0
 global.fetch=async()=>{calls++;return response({})}
 assert.equal((await invoke({action:'query',table:'vts_products'})).statusCode,401)
 assert.equal(calls,0)
 assert.equal((await invoke({action:'login'},{origin:'https://foreign.example'})).statusCode,403)
 global.fetch=async url=>url.includes('/auth/v1/token')?response({access_token:'test-token'}):url.includes('/auth/v1/user')?response({id:'owner',email:'admin@example.com'}):response([])
 assert.equal((await invoke({action:'login',email:'admin@example.com',password:'test-password'})).statusCode,401)
 global.fetch=async url=>url.includes('/auth/v1/token')?response({access_token:'test-token'}):url.includes('/auth/v1/user')?response({id:'owner'}):response([{id:'owner'}])
 const login=await invoke({action:'login',email:'admin@example.com',password:'test-password'})
 assert.equal(login.statusCode,200)
 assert.match(login.headers['Set-Cookie'],/HttpOnly; SameSite=Strict/)
 assert.equal(login.body.data.access_token,undefined)
 const headers={cookie:'vts_admin_local=test-token'}
 assert.equal((await invoke({action:'query',table:'vts_admins',method:'POST',values:{id:'bad'}},headers)).statusCode,403)
 assert.equal((await invoke({action:'query',table:'vts_products',method:'PATCH',filters:[['id','product']],values:{created_at:'bad'}},headers)).statusCode,400)
 assert.equal((await invoke({action:'query',table:'vts_products',method:'PATCH',filters:[['id','product']],values:{price:1200},single:true},headers)).statusCode,200)
 assert.equal((await invoke({action:'query',table:'vts_products',method:'DELETE'},headers)).statusCode,400)
 assert.equal((await invoke({action:'query',table:'vts_software',method:'POST',values:{name:'Test',url:'javascript:alert(1)'}},headers)).statusCode,400);assert.equal((await invoke({action:'query',table:'vts_software',method:'POST',values:{name:'Test',url:'https://example.com/download.zip'}},headers)).statusCode,200);assert.match((await invoke({action:'logout'},headers)).headers['Set-Cookie'],/Max-Age=0/)
 }finally{global.fetch=original}
})
