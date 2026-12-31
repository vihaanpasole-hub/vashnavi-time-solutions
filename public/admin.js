const form=document.querySelector('form')
let page=0,timeout,locked=false
function lock(){
 if(locked)return
 locked=true;hideManager()
 clearTimeout(timeout)
 list.replaceChildren()
 form.reset()
 form.hidden=true
 notice.textContent='Signing out…'
 setTimeout(()=>location.reload(),1500)
 db.auth.signOut({scope:'local'}).finally(()=>location.reload())
}
function resetTimer(){
 clearTimeout(timeout)
 timeout=setTimeout(lock,900000)
}
function show(el,on){el.hidden=!on;el.style.display=on?'flex':'none'}
async function load(){
 list.replaceChildren()
 show(prev,false);show(next,false)
 const {data:{session}}=await db.auth.getSession()
 form.hidden=!!session;show(out,!!session)
 notice.textContent=session?'Loading requests…':'Sign in with your administrator account.'
 if(!session)return
 resetTimer()
 const check=await db.from('vts_admins').select('id').eq('id',session.user.id).single()
 if(check.error){
 await db.auth.signOut({scope:'local'})
 clearTimeout(timeout)
 form.hidden=false
 show(out,false)
 notice.textContent='Unable to verify administrator access.'
 return
 }
 if(locked)return
 if(tools.hidden)startManager()
 const {data,error}=await db.from('enquiries').select().order('created_at',{ascending:false}).range(page*25,page*25+25)
 if(locked)return
 if(error){notice.textContent='Could not load requests.';return}
 notice.textContent=data.length?'Newest requests first':'No quote requests yet.'
 show(prev,page>0);show(next,data.length>25)
 for(const row of data.slice(0,25)){
 const card=document.createElement('article')
 card.innerHTML='<small></small><h3></h3><a></a><p></p><label>Status<select><option>New</option><option>Contacted</option><option>Closed</option></select></label>'
 const [date,title,phone,details,label]=card.children
 date.textContent=new Date(row.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})+' IST'
 title.textContent=row.customer;phone.textContent=row.phone;phone.href='tel:'+row.phone;details.textContent=row.details
 const select=label.firstChild.nextSibling
 select.value=row.status
 select.onchange=async()=>{
 select.disabled=true
 const result=await db.from('enquiries').update({status:select.value}).eq('id',row.id).select().single()
 if(result.error){select.value=row.status;alert('Update failed. Please retry.')}else row.status=select.value
 select.disabled=false
 }
 list.append(card)
 }
}
if(db){
 form.onsubmit=async event=>{
 event.preventDefault()
 const {error}=await db.auth.signInWithPassword({email:email.value,password:password.value})
 form.reset()
 if(error)notice.textContent='Sign-in failed. Check your details.'
 else load()
 }
 out.onclick=lock
 for(const event of ['keydown','pointerdown','scroll'])window.addEventListener(event,()=>{if(!out.hidden&&!locked)resetTimer()})
 window.addEventListener('pagehide',()=>{list.replaceChildren();form.reset()})
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})
 prev.onclick=()=>{page--;load()};next.onclick=()=>{page++;load()}
 db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){list.replaceChildren();hideManager()}})
 load()
}
