let terms={categories:[],brands:[]}
function fillOptions(select,rows,empty,chosen=select.value){
 select.replaceChildren(new Option(empty,''))
 rows.forEach(row=>select.add(new Option(row.name,row.name)))
 select.value=rows.some(r=>r.name===chosen)?chosen:''
}
async function loadTerms(){
 for(const type of ['categories','brands']){
 const rows=[]
 for(let offset=0;;offset+=500){
 const result=await db.from('vts_'+type).select('name').order('name').range(offset,offset+499)
 if(result.error)throw result.error
 rows.push(...result.data)
 if(result.data.length<500)break
 }
 terms[type]=rows
 }
 if(document.getElementById('brandFilter')){
 fillOptions(categoryFilter,terms.categories,'All categories')
 fillOptions(brandFilter,terms.brands,'All brands')
 categoryFilter.onchange=brandFilter.onchange=filterCards
 }
}
async function renderTerms(){
 taxonomyStatus.textContent='Loading…'
 try{await loadTerms()}catch{taxonomyStatus.textContent='Could not load. Please reopen this tab.';return}
 taxonomyStatus.textContent=''
 taxonomyLists.replaceChildren()
 for(const type of ['categories','brands']){
 const panel=document.createElement('article')
 const heading=document.createElement('h3');heading.textContent=type==='brands'?'Brands':'Categories'
 const add=document.createElement('button');add.textContent=type==='brands'?'Add brand':'Add category';add.onclick=()=>editTerm(type)
 panel.append(heading,add)
 for(const row of terms[type]){
 const block=document.createElement('div');block.className='actions';block.style.marginTop='16px'
 const name=document.createElement('span');name.textContent=row.name;name.style.overflowWrap='anywhere'
 const edit=document.createElement('button');edit.className='outline';edit.textContent='Edit';edit.onclick=()=>editTerm(type,row.name)
 const remove=document.createElement('button');remove.className='danger';remove.textContent='Delete'
 remove.onclick=async()=>{
 if(!confirm('Delete “'+row.name+'”? Products will remain, with this label removed.'))return
 remove.disabled=edit.disabled=true
 const result=await db.from('vts_'+type).delete().eq('name',row.name).select('name').single()
 if(result.error){taxonomyStatus.textContent='Unable to delete. Check your connection and access.';remove.disabled=edit.disabled=false;return}
 renderTerms()
 }
 block.append(name,edit,remove);panel.append(block)
 }
 if(!terms[type].length){const p=document.createElement('p');p.textContent='No entries yet.';panel.append(p)}
 taxonomyLists.append(panel)
 }
}
function editTerm(type,previous){
 termForm.reset()
 termTitle.textContent=(previous?'Edit ':'Add ')+(type==='brands'?'brand':'category')
 termForm.elements.term.value=previous||''
 termError.textContent=''
 termSave.disabled=termCancel.disabled=false
 termCancel.onclick=()=>termDialog.close()
 termDialog.oncancel=e=>{if(termSave.disabled)e.preventDefault()}
 termForm.onsubmit=async event=>{
 event.preventDefault()
 const name=termForm.elements.term.value.trim()
 if(!name){termError.textContent='Enter a name.';return}
 termSave.disabled=termCancel.disabled=true
 const table=db.from('vts_'+type)
 const result=await (previous?table.update({name}).eq('name',previous):table.insert({name})).select('name').single()
 termSave.disabled=termCancel.disabled=false
 if(result.error){termError.textContent=result.error.code==='23505'?'This name already exists.':'Could not save. Check your connection and access.';return}
 termDialog.close();renderTerms()
 }
 termDialog.showModal()
}
