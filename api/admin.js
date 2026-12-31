const URL_BASE=process.env.SUPABASE_URL||'https://iumvqaulmhszziwjystt.supabase.co'
const KEY=process.env.SUPABASE_PUBLISHABLE_KEY||'sb_publishable_qLmOCJUma91gIs8ekd8O-Q_9GsVqTqk'
const columns={vts_software:['name','version','platform','description','url'],vts_products:['name','category','brand','description','price','photo'],enquiries:['status'],vts_categories:['name'],vts_brands:['name'],vts_admins:[]}
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 const send=(status,body)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(body))}
 const secure=process.env.VERCEL||process.env.NODE_ENV==='production'
 const cookieName=secure?'__Host-vts_admin':'vts_admin_local'
 const cookie=(value,age)=>res.setHeader('Set-Cookie',cookieName+'='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age+(secure?'; Secure':''))
 try{
 if(req.method!=='POST')return send(405,{error:'Method not allowed'})
 const origin=req.headers.origin
 if(!origin||new URL(origin).host!==req.headers.host)return send(403,{error:'Invalid origin'})
 if(!String(req.headers['content-type']).startsWith('application/json'))return send(415,{error:'JSON required'})
 let body=req.body
 if(body===undefined){let raw='';for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>700000)return send(413,{error:'Request too large'})}body=JSON.parse(raw)}
 if(typeof body==='string')body=JSON.parse(body)
 if(!body||Buffer.byteLength(JSON.stringify(body))>700000)return send(400,{error:'Invalid request'})
 const call=async(path,token,options={})=>{
 const r=await fetch(URL_BASE+path,{...options,signal:AbortSignal.timeout(12000),headers:{apikey:KEY,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json',...options.headers}})
 const data=await r.json().catch(()=>null);return {ok:r.ok,data,status:r.status}
 }
 const admin=async token=>{
 if(!token)return null
 const auth=await call('/auth/v1/user',token)
 if(!auth.ok||!auth.data?.id)return null
 const role=await call('/rest/v1/vts_admins?select=id&id=eq.'+encodeURIComponent(auth.data.id),token)
 return role.ok&&role.data?.length===1?{id:auth.data.id,email:auth.data.email}:null
 }
 let token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)
 if(body.action==='logout'){cookie('',0);if(token)await call('/auth/v1/logout?scope=local',token,{method:'POST'});return send(200,{data:true})}
 if(body.action==='login'){
 if(typeof body.email!=='string'||body.email.length>254||typeof body.password!=='string'||body.password.length>1024)return send(400,{error:'Invalid sign-in details'})
 const login=await call('/auth/v1/token?grant_type=password',null,{method:'POST',body:JSON.stringify({email:body.email,password:body.password})})
 token=login.data?.access_token
 const user=login.ok?await admin(token):null
 if(!user)return send(401,{error:'Sign-in failed or administrator access is unavailable.'})
 cookie(token,900)
 return send(200,{data:{user}})
 }
 const user=await admin(token)
 if(!user){cookie('',0);return send(401,{error:'Please sign in again.'})}
 if(body.action==='session')return send(200,{data:{user}})
 if(body.action!=='query'||!Object.hasOwn(columns,body.table))return send(400,{error:'Invalid request'})
 const method=body.method||'GET',allowed=columns[body.table]
 if(!['GET','POST','PATCH','DELETE'].includes(method))return send(400,{error:'Invalid operation'})
 if(method!=='GET'&&(body.table==='vts_admins'||body.table==='enquiries'&&method!=='PATCH'))return send(403,{error:'Operation not allowed'})
 if(['PATCH','DELETE'].includes(method)&&(!body.filters||body.filters.length!==1))return send(400,{error:'Select one record'})
 const params=new URLSearchParams({select:'*'})
 for(const [key,value] of body.filters||[]){
 if(!['id','name'].includes(key)||typeof value!=='string'||value.length>120)return send(400,{error:'Invalid record'})
 params.set(key,'eq.'+value)
 }
 if(body.order?.length)params.set('order',body.order.map(([key,asc])=>{if(!['id','name','created_at'].includes(key))throw Error('order');return key+(asc?'.asc':'.desc')}).join(','))
 if(body.range){const [start,end]=body.range;if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<start||end-start>499)return send(400,{error:'Invalid range'});params.set('offset',start);params.set('limit',end-start+1)}
 if(method==='POST'||method==='PATCH'){
 if(!body.values||Array.isArray(body.values)||Object.keys(body.values).some(k=>!allowed.includes(k)))return send(400,{error:'Invalid fields'})
 }
 if(body.table==='vts_software'&&body.values?.url){
 try{const u=new URL(body.values.url);if(u.protocol!=='https:'||u.username||u.password)throw Error()}catch{return send(400,{error:'A public HTTPS download link is required.'})}
 }
 const result=await call('/rest/v1/'+body.table+'?'+params,token,{method,headers:{Prefer:'return=representation'},...(['POST','PATCH'].includes(method)?{body:JSON.stringify(body.values)}:{})})
 if(!result.ok)return send(result.status,{error:'Unable to save or load this record.',code:result.data?.code})
 cookie(token,900)
 if(body.single&&result.data?.length!==1)return send(404,{error:'Record unavailable'})
 return send(200,{data:body.single?result.data[0]:result.data})
 }catch{return send(500,{error:'Unable to complete request. Please try again.'})}
}
