
/*
 ANAS DESIGNING WEAR — Google Apps Script backend
 1) Create a Google Sheet and copy its ID into SHEET_ID.
 2) Create a Drive folder for product images and copy its ID into DRIVE_FOLDER_ID.
 3) Set OWNER_EMAIL and ADMIN_EMAIL in Script Properties.
 4) Run setup() once as the owner, authorize requested permissions, then deploy as Web App.
*/
const CFG = {
  SHEET_ID: 'REPLACE_WITH_GOOGLE_SHEET_ID',
  DRIVE_FOLDER_ID: 'REPLACE_WITH_DRIVE_FOLDER_ID',
  OWNER_EMAIL: 'REPLACE_WITH_OWNER_EMAIL',
  ADMIN_EMAIL: 'REPLACE_WITH_ADMIN_EMAIL',
  SHEETS: ['Products','Orders','Settings']
};
function setup(){
  const ss=SpreadsheetApp.openById(CFG.SHEET_ID);
  const headers={Products:['id','name','category','price','oldPrice','description','sizes','colors','images','new','best','published','createdAt'],Orders:['orderId','date','customer','address','items','total','status','emailSent'],Settings:['key','value']};
  Object.keys(headers).forEach(n=>{let sh=ss.getSheetByName(n)||ss.insertSheet(n);if(sh.getLastRow()===0)sh.appendRow(headers[n]);});
  return 'Setup complete';
}
function doGet(){return json_({ok:true,service:'ANAS DESIGNING WEAR API',message:'POST JSON actions to this endpoint.'});}
function doPost(e){
  try{
    const body=JSON.parse(e.postData.contents||'{}');
    const action=body.action;
    if(action==='listProducts')return json_({ok:true,products:listProducts_(false)});
    if(action==='createOrder')return json_(createOrder_(body.order));
    if(action==='adminLogin')return json_(adminLogin_(body));
    requireAdmin_(body.token);
    if(action==='dashboard')return json_(dashboard_());
    if(action==='listOrders')return json_({ok:true,orders:listOrders_()});
    if(action==='saveProduct')return json_(saveProduct_(body.product));
    if(action==='deleteProduct')return json_(deleteProduct_(body.id));
    if(action==='setProductPublished')return json_(setProductPublished_(body.id,body.published));
    if(action==='updateOrderStatus')return json_(updateOrderStatus_(body.orderId,body.status));
    return json_({ok:false,error:'Unknown action'});
  }catch(err){return json_({ok:false,error:String(err.message||err)});}
}
function ss_(){return SpreadsheetApp.openById(CFG.SHEET_ID);}
function sheet_(name){const s=ss_().getSheetByName(name);if(!s)throw new Error('Missing '+name+' sheet. Run setup().');return s;}
function rows_(name){const sh=sheet_(name),v=sh.getDataRange().getValues();if(v.length<2)return [];const h=v[0];return v.slice(1).filter(r=>r.some(x=>x!=='')).map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]])));}
function listProducts_(includeHidden){return rows_('Products').filter(p=>includeHidden||String(p.published)!=='false').map(p=>({...p,price:Number(p.price),oldPrice:Number(p.oldPrice||0),sizes:parse_(p.sizes),colors:parse_(p.colors),images:parse_(p.images),new:String(p.new)==='true',best:String(p.best)==='true',published:String(p.published)==='true'}));}
function parse_(v){try{return Array.isArray(v)?v:JSON.parse(v||'[]')}catch(e){return String(v||'').split(',').filter(Boolean)}}
function createOrder_(order){
  if(!order||!order.customer||!Array.isArray(order.items)||!order.items.length)throw new Error('Invalid order.');
  const c=order.customer;
  if(!/^[6-9]\d{9}$/.test(String(c.mobile)))throw new Error('Enter a valid Indian mobile number.');
  if(!/^[1-9]\d{5}$/.test(String(c.pin)))throw new Error('Enter a valid PIN code.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(c.email)))throw new Error('Enter a valid email.');
  const products=listProducts_(false),items=order.items.map(i=>{const p=products.find(x=>x.id===i.id);if(!p)throw new Error('A selected product is no longer available: '+i.id);const qty=Math.max(1,Math.min(10,Number(i.qty)||1));if(!p.sizes.includes(i.size))throw new Error('Selected size is unavailable for '+p.name);if(!p.colors.includes(i.color))throw new Error('Selected colour is unavailable for '+p.name);return {id:p.id,name:p.name,price:p.price,size:i.size,color:i.color,qty,image:p.images[0]||''};});
  const total=items.reduce((s,x)=>s+x.price*x.qty,0),orderId='ADW-'+Utilities.formatDate(new Date(),Session.getScriptTimeZone(),'yyyyMMdd')+'-'+Utilities.getUuid().slice(0,6).toUpperCase();
  const address=[c.house,c.street,c.area,c.city,c.state,c.pin].filter(Boolean).join(', ');
  const receipt={orderId,date:new Date().toISOString(),customer:{name:c.name,mobile:c.mobile,email:c.email},address,items,total,status:'New'};
  const sh=sheet_('Orders');sh.appendRow([orderId,receipt.date,JSON.stringify(receipt.customer),address,JSON.stringify(items),total,'New','PENDING']);
  let emailSent=false,emailError='';
  try{const lines=items.map(x=>`${x.name} (${x.id}) | ${x.size} | ${x.color} | Qty ${x.qty} | Rs ${x.price*x.qty}`).join('\n');MailApp.sendEmail(CFG.OWNER_EMAIL,'New Order Received – ANAS DESIGNING WEAR',`Order: ${orderId}\nCustomer: ${c.name}\nMobile: ${c.mobile}\nEmail: ${c.email}\nAddress: ${address}\n\n${lines}\n\nTotal: Rs ${total}`);emailSent=true;sh.getRange(sh.getLastRow(),8).setValue('SENT');}catch(err){emailError=String(err.message||err);}
  return {ok:true,order:{...receipt,emailSent,emailError}};
}
function adminLogin_(body){const email=String(body.email||'').toLowerCase(),expected=PropertiesService.getScriptProperties().getProperty('ADMIN_EMAIL')||CFG.ADMIN_EMAIL;const password=PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');if(!password||password==='CHANGE_ME')throw new Error('Admin credentials have not been configured in Script Properties.');if(email!==expected.toLowerCase()||String(body.password)!==password)throw new Error('Invalid admin credentials.');const token=Utilities.getUuid()+Utilities.getUuid();CacheService.getScriptCache().put('admin_'+token,email,21600);return {ok:true,token};}
function requireAdmin_(token){if(!token||!CacheService.getScriptCache().get('admin_'+token))throw new Error('Admin session expired. Please sign in again.');}
function saveProduct_(p){
  if(!p||!p.id||!p.name||!p.category||!(Number(p.price)>=0))throw new Error('Missing or invalid product fields.');
  const folder=DriveApp.getFolderById(CFG.DRIVE_FOLDER_ID),urls=[];
  (p.images||[]).forEach(img=>{const bytes=Utilities.base64Decode(img.data);const blob=Utilities.newBlob(bytes,img.mimeType,img.name);const file=folder.createFile(blob);file.setSharing(DriveApp.Access.ANYONE_WITH_LINK,DriveApp.Permission.VIEW);urls.push('https://drive.google.com/thumbnail?id='+file.getId()+'&sz=w1600');});
  const sh=sheet_('Products'),values=sh.getDataRange().getValues(),headers=values[0],idx=values.findIndex((r,i)=>i>0&&String(r[0])===String(p.id));
  const row={id:p.id,name:p.name,category:p.category,price:Number(p.price),oldPrice:Number(p.oldPrice||0),description:p.description||'',sizes:JSON.stringify(p.sizes||[]),colors:JSON.stringify(p.colors||[]),images:JSON.stringify(urls),new:!!p.new,best:!!p.best,published:true,createdAt:new Date().toISOString()};
  const arr=headers.map(h=>row[h]??'');if(idx>0)sh.getRange(idx+1,1,1,arr.length).setValues([arr]);else sh.appendRow(arr);
  return {ok:true};
}
function deleteProduct_(id){const sh=sheet_('Products'),v=sh.getDataRange().getValues(),i=v.findIndex((r,n)=>n>0&&String(r[0])===String(id));if(i<1)throw new Error('Product not found.');sh.deleteRow(i+1);return {ok:true};}
function setProductPublished_(id,published){const sh=sheet_('Products'),v=sh.getDataRange().getValues(),i=v.findIndex((r,n)=>n>0&&String(r[0])===String(id));if(i<1)throw new Error('Product not found.');const col=v[0].indexOf('published')+1;sh.getRange(i+1,col).setValue(!!published);return {ok:true};}
function listOrders_(){return rows_('Orders').map(o=>({orderId:o.orderId,date:o.date,customer:parseObj_(o.customer),address:o.address,items:parse_(o.items),total:Number(o.total),status:o.status,emailSent:o.emailSent}));}
function parseObj_(v){try{return typeof v==='object'?v:JSON.parse(v)}catch(e){return {}}}
function updateOrderStatus_(id,status){const allowed=['New','Confirmed','Processing','Shipped','Delivered','Cancelled'];if(!allowed.includes(status))throw new Error('Invalid status.');const sh=sheet_('Orders'),v=sh.getDataRange().getValues(),i=v.findIndex((r,n)=>n>0&&String(r[0])===String(id));if(i<1)throw new Error('Order not found.');sh.getRange(i+1,7).setValue(status);return {ok:true};}
function dashboard_(){const p=listProducts_(true),o=listOrders_();return {ok:true,totalProducts:p.length,totalOrders:o.length,newOrders:o.filter(x=>x.status==='New').length,totalCategories:[...new Set(p.map(x=>x.category))].length};}
function json_(obj){return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);}
