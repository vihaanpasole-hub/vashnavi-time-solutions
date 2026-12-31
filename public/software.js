const softwareAdmin=!!document.getElementById('softwarePanel')
let softwareRows=[],softwareEpoch=0
function downloadUrl(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null}catch{return null}
}
async function loadSoftware(){
 const epoch=++softwareEpoch
 softwareStatus.textContent='Loading downloads…'
 let rows=[]
 for(let offset=0;;offset+=100){
 const {data,error}=await db.from('vts_software').select('*').order('created_at',{ascending:false}).order('id').range(offset,offset+99)
 if(epoch!==softwareEpoch)return
 if(error){softwareStatus.textContent='Downloads could not be loaded. ';const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=loadSoftware;softwareStatus.append(retry);return}
 rows.push(...data)
 if(data.length<100)break
 }
 if(softwareAdmin&&softwarePanel.hidden)return
 softwareRows=rows;renderSoftware()
}
function renderSoftware(){
 const query=softwareAdmin?'':softwareSearch.value.trim().toLowerCase()
 const rows=softwareRows.filter(r=>[r.name,r.platform,r.version,r.description].join(' ').toLowerCase().includes(query))
 softwareList.replaceChildren()
 softwareStatus.textContent=rows.length?'':query?'No matching downloads.':'No software downloads have been added yet.'
 rows.forEach(row=>{
 const card=document.createElement('article')
 card.style.background='white';card.style.overflowWrap='anywhere'
 const title=document.createElement('h3');title.textContent=row.name
 const meta=document.createElement('p');meta.textContent=[row.version,row.platform].filter(Boolean).join(' · ')
 const description=document.createElement('p');description.textContent=row.description
 const actions=document.createElement('div');actions.className='actions'
 const href=downloadUrl(row.url)
 if(href){const link=document.createElement('a');link.className='btn';link.textContent='Download';link.href=href;link.target='_blank';link.rel='noopener noreferrer';actions.append(link)}
 if(softwareAdmin){
 const edit=document.createElement('button');edit.textContent='Edit';edit.className='outline';edit.onclick=()=>editSoftware(row)
 const remove=document.createElement('button');remove.textContent='Delete';remove.className='danger'
 remove.onclick=async()=>{
 if(!confirm('Remove “'+row.name+'” from downloads?'))return
 edit.disabled=remove.disabled=true
 const {error}=await db.from('vts_software').delete().eq('id',row.id).select('id').single()
 if(error){softwareStatus.textContent='Unable to delete. Please try again.';edit.disabled=remove.disabled=false}else loadSoftware()
 }
 actions.append(edit,remove)
 }
 card.append(title,meta,description,actions);softwareList.append(card)
 })
}
function editSoftware(row={}){
 softwareForm.reset();softwareError.textContent=''
 softwareTitle.textContent=row.id?'Edit software':'Add software'
 for(const key of ['name','version','platform','description','url'])softwareForm.elements.namedItem(key).value=row[key]||''
 softwareSave.disabled=softwareCancel.disabled=false
 softwareCancel.onclick=()=>softwareDialog.close()
 softwareDialog.oncancel=e=>{if(softwareSave.disabled)e.preventDefault()}
 softwareForm.onsubmit=async e=>{
 e.preventDefault()
 const values=Object.fromEntries([...new FormData(softwareForm)].map(([k,v])=>[k,v.trim()]))
 const url=downloadUrl(values.url)
 if(!values.name||!url){softwareError.textContent='Enter a name and a valid public HTTPS download link.';return}
 values.url=url
 softwareSave.disabled=softwareCancel.disabled=true
 softwareError.textContent='Saving…'
 const table=db.from('vts_software')
 const {error}=await (row.id?table.update(values).eq('id',row.id):table.insert(values)).select('id').single()
 softwareSave.disabled=softwareCancel.disabled=false
 if(error){softwareError.textContent='Unable to save. Check your connection and administrator access.';return}
 softwareDialog.close();loadSoftware()
 }
 softwareDialog.showModal()
}
if(softwareAdmin){addSoftware.onclick=()=>editSoftware()}
else{softwareSearch.oninput=renderSoftware;loadSoftware()}
