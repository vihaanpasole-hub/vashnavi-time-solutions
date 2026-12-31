const byId=id=>document.getElementById(id)
const adminView=!!byId('inventory')
const money=new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',minimumFractionDigits:0,maximumFractionDigits:2})
let revision=0
function photoBox(box,photo){
 box.hidden=!photo
 if(!photo)return
 box.style.background=photo.length===1
 ? 'url(products.jpg) '+(photo%2*100)+'% '+(Math.floor(photo/2)*100)+'% / 200% 200% no-repeat'
 : 'white url("'+photo+'") center / contain no-repeat'
}
function filterCards(){
 const chosen=categoryFilter.value,brand=brandFilter.value
 const rows=document.querySelectorAll('.catalog article')
 rows.forEach(row=>row.hidden=(chosen&&chosen!==row.dataset.kind)||(brand&&brand!==row.dataset.brand))
 if(rows.length)feedback.textContent=document.querySelector('.catalog article:not([hidden])')?'':'No products match these filters.'
}
async function refreshProducts(){
 const version=++revision
 try{await loadTerms()}catch{feedback.textContent='Unable to load categories and brands. Please reload.';return}
 if(version!==revision)return
 const container=adminView?inventory:document.querySelector('.catalog')
 feedback.textContent='Loading products…'
 const records=[]
 for(let i=0;;i+=20){
 const {data,error}=await db.from('vts_products').select('*').order('created_at',{ascending:false}).order('id').range(i,i+19)
 if(version!==revision)return
 if(error){feedback.textContent='Unable to load products. ';const retry=document.createElement('button');retry.textContent='Retry';retry.onclick=refreshProducts;feedback.append(retry);return}
 records.push(...data)
 if(data.length<20)break
 }
 container.replaceChildren()
 feedback.textContent=records.length?'':'No products yet.'
 for(const item of records){
 const card=document.createElement('article')
 card.dataset.kind=item.category||''
 card.dataset.brand=item.brand||''
 card.innerHTML=adminView?'<div class=thumb></div><div class=info><small></small><h3></h3><strong></strong></div><div class=actions><button class=outline>Edit</button><button class=danger>Delete</button></div>':'<div class=photo></div><div class=copy><h3></h3><p></p><strong></strong><button>Get a Quote</button></div>'
 photoBox(card.firstChild,item.photo)
 card.querySelector('h3').textContent=item.name
 card.querySelector('strong').textContent=item.price==null?'Price on request':money.format(item.price)
 if(adminView){
 card.querySelector('small').textContent=[item.category,item.brand].filter(Boolean).join(' · ')
 const [edit,remove]=card.querySelectorAll('button')
 edit.onclick=()=>editProduct(item)
 remove.onclick=async()=>{
 if(!confirm('Delete “'+item.name+'” and its photo from the catalogue? This cannot be undone.'))return
 remove.disabled=edit.disabled=true
 const result=await db.from('vts_products').delete().eq('id',item.id).select('id').single()
 if(result.error){alert('Could not delete product. Refresh and try again.');remove.disabled=edit.disabled=false;return}
 refreshProducts()
 }
 }else{
 card.querySelector('p').textContent=[item.brand,item.description].filter(Boolean).join(' · ')
 const button=card.querySelector('button')
 button.onclick=()=>enquire(button)
 }
 container.append(card)
 }
 if(!adminView)filterCards()
}
function chooseTab(products){
 softwarePanel.hidden=true
 taxonomyPanel.hidden=true
 manager.hidden=!products
 requests.hidden=notice.hidden=products
 productsTab.classList.toggle('outline',!products)
 requestsTab.classList.toggle('outline',products)
 if(products)refreshProducts()
}
function startManager(){
 tools.hidden=false
 softwareTab.onclick=()=>{manager.hidden=requests.hidden=notice.hidden=taxonomyPanel.hidden=true;softwarePanel.hidden=false;loadSoftware()}
 taxonomyTab.onclick=()=>{softwarePanel.hidden=true;manager.hidden=requests.hidden=notice.hidden=true;taxonomyPanel.hidden=false;renderTerms()}
 productsTab.onclick=()=>chooseTab(true)
 requestsTab.onclick=()=>chooseTab(false)
 addProduct.onclick=()=>editProduct()
 chooseTab(true)
}
function hideManager(){
 revision++
 editor.close()
 productForm.reset()
 tools.hidden=manager.hidden=taxonomyPanel.hidden=true
 termDialog.close();softwareDialog.close();softwarePanel.hidden=true;softwareList.replaceChildren()
 notice.hidden=false
 inventory.replaceChildren()
}
async function encodePhoto(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760)throw Error()
 const bitmap=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const ratio=Math.min(1,1100/Math.max(bitmap.width,bitmap.height))
 canvas.width=Math.max(1,Math.round(bitmap.width*ratio))
 canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white'
 ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
 bitmap.close()
 for(const quality of [.87,.72,.54,.4]){
 const result=canvas.toDataURL('image/jpeg',quality)
 if(result.length<600000&&result.startsWith('data:image/jpeg;base64,/9j/'))return result
 }
 throw Error()
}
function editProduct(item={}){
 productForm.reset()
 const fields=productForm.elements
 let photo=item.photo,serial=0
 editorTitle.textContent=item.id?'Edit product':'Add product'
 fields.namedItem('title').value=item.name||''
 fillOptions(fields.category,terms.categories,'Uncategorized',item.category||'')
 fillOptions(fields.brand,terms.brands,'No brand',item.brand||'')
 fields.amount.value=item.price??''
 fields.description.value=item.description||''
 picture.required=!item.id
 productError.textContent=''
 saveProduct.disabled=false
 photoBox(preview,photo)
 picture.onchange=async()=>{
 const n=++serial
 productError.textContent=''
 saveProduct.disabled=true
 try{
 const encoded=picture.files.length?await encodePhoto(picture.files[0]):item.photo
 if(n===serial)photo=encoded
 }catch{
 if(n!==serial)return
 picture.value=''
 photo=item.photo
 productError.textContent='Choose a valid JPG, PNG or WebP photo up to 10 MB.'
 }finally{if(n===serial){photoBox(preview,photo);saveProduct.disabled=false}}
 }
 editor.onclose=()=>{serial++;productForm.reset();preview.style.background='';productForm.onsubmit=picture.onchange=null}
 cancelProduct.onclick=()=>editor.close()
 editor.oncancel=e=>{if(cancelProduct.disabled)e.preventDefault()}
 productForm.onsubmit=async e=>{
 e.preventDefault()
 if(saveProduct.disabled)return
 const name=fields.namedItem('title').value.trim()
 if(!name||!photo){productError.textContent='Enter a name and choose a photo.';return}
 const values={name,photo,category:fields.category.value||null,brand:fields.brand.value||null,price:fields.amount.value===''?null:fields.amount.valueAsNumber,description:fields.description.value.trim()}
 saveProduct.disabled=cancelProduct.disabled=picture.disabled=true
 productError.textContent='Saving…'
 const table=db.from('vts_products')
 const result=await (item.id?table.update(values).eq('id',item.id):table.insert(values)).select('id').single()
 saveProduct.disabled=cancelProduct.disabled=picture.disabled=false
 if(result.error){productError.textContent='Could not save. Check your connection and admin access.';return}
 editor.close()
 refreshProducts()
 }
 editor.showModal()
}
if(!adminView){
 refreshProducts()
 window.addEventListener('pageshow',e=>{if(e.persisted)refreshProducts()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshProducts()})
}
