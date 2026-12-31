const listeners=[]
async function request(body){
 try{
 const r=await fetch('/api/admin',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',body:JSON.stringify(body)})
 const data=await r.json()
 if(!r.ok)return {error:{message:data.error,code:data.code}}
 return {data:data.data}
 }catch{return {error:{message:'Connection failed'}}}
}
const db={auth:{
 async getSession(){const r=await request({action:'session'});return {data:{session:r.data||null}}},
 async signInWithPassword(values){const r=await request({action:'login',...values});return r},
 async signOut(){const r=await request({action:'logout'});listeners.forEach(f=>f('SIGNED_OUT'));return r},
 onAuthStateChange(f){listeners.push(f)}
},from(table){
 const query={action:'query',table,method:'GET',filters:[],order:[]}
 const chain={select(){return chain},eq(key,value){query.filters.push([key,value]);return chain},
 order(key,options={}){query.order.push([key,options.ascending!==false]);return chain},
 range(start,end){query.range=[start,end];return chain},
 single(){query.single=true;return chain},
 insert(values){query.method='POST';query.values=values;return chain},
 update(values){query.method='PATCH';query.values=values;return chain},
 delete(){query.method='DELETE';return chain},
 then(resolve,reject){return request(query).then(resolve,reject)}}
 return chain
}}
