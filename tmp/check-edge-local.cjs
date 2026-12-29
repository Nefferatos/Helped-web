const {chromium}=require('../frontend/node_modules/playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
const browser=await chromium.launch({channel:'msedge'});
try{
const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1500,height:1050}});
const p=await context.newPage();p.setDefaultTimeout(8500);
const admin={agencyId:1,id:1,username:"Demo",role:"SUPER_ADMIN",agencyName:"Demo"};
const dir=process.env.USERPROFILE+'/Downloads/';
let file=fs.readFileSync(dir+fs.readdirSync(dir).find(f=>f.startsWith('1. Draft for WP Application 2026 - Mandira')));
const contract={employer:{employer:{},documents:[{fileName:'Draft.pdf',fileUrl:'demo.pdf',category:'Draft'}]}};
await context.route('**/*',async r=>{
 const u=new URL(r.request().url()),path=u.pathname;
 if(u.origin!=='http://localhost:4117') return r.abort();
 if(path.startsWith('/api/')){
 if(path==='/api/fdw-review/12-1.jpg')return r.fulfill({path:'frontend/public/api/fdw-review/12-1.jpg',contentType:'image/jpeg'});if(path==='/api/employer-files/view')return r.fulfill({body:file,contentType:'application/pdf'});
 return r.fulfill({json:path==='/api/agency-auth/me'?{admin}:path==='/api/employers/DEMO'?contract:{templates:[],applications:[],maids:[],total:0}});
 }
 if(r.request().isNavigationRequest())return r.fulfill({contentType:'text/html',body:fs.readFileSync('tmp/live-contract-check.html')});
 if(/^\/assets\/[a-z0-9_.-]+$/i.test(path)){
 const resp=await fetch('https://rinzinagency.com'+path);return r.fulfill({body:Buffer.from(await resp.arrayBuffer()),contentType:resp.headers.get('content-type')||'application/octet-stream',status:resp.status});
 }
 return r.abort();
});
await context.addInitScript(user=>{localStorage.setItem('agency_admin_user',JSON.stringify(user));localStorage.setItem('agency_admin_token','local-fixture')},admin);
p.on('pageerror',e=>console.log(e.message.slice(0,100)));
await p.goto('http://localhost:4117/agencyadmin/employment-contracts/DEMO/esign',{waitUntil:'domcontentloaded'});
try{
await p.getByRole('button',{name:'Assign template'}).first().click({timeout:20000});
const editor=p.locator('section[aria-label="PDF signature field placement editor"]');
await p.waitForFunction(()=>document.querySelector('section[aria-label="PDF signature field placement editor"] canvas')?.width>310,null,{timeout:18000});
await p.waitForTimeout(850);
for(const type of ['TEXT','CHECKBOX']){
 await editor.getByLabel('Field type').selectOption(type);
 await editor.getByRole('button',{name:'Add field'}).click();
 const field=editor.locator('.cursor-move').last();await field.scrollIntoViewIfNeeded();
 const b=await field.boundingBox();await p.mouse.move(b.x+8,b.y+8);await p.mouse.down();await p.mouse.move(b.x+120,b.y+65,{steps:8});await p.mouse.up();
 const a=await field.boundingBox();assert(a.x>b.x+90);console.log(type,'placement verified',await editor.locator('.cursor-move').count());
}
for(const kind of ['WP','Handover']){
 await p.goto('http://localhost:4117/agencyadmin/work-permit-applications',{waitUntil:'domcontentloaded'});
 await p.getByRole('button',{name:'Fillable PDF editor'}).evaluate(b=>b.click());
 await p.locator('input[type=file]').first().waitFor({state:'attached',timeout:15000});
 let data=kind==='WP'?file:fs.readFileSync(dir+fs.readdirSync(dir).find(f=>f.startsWith('12. HAND OVER FORM 2026 - Mingma')));
 await p.locator('input[type=file]').first().setInputFiles({name:kind+'.pdf',mimeType:'application/pdf',buffer:data});
 await p.waitForTimeout(5500);
 console.log('images',await p.locator('main img').evaluateAll(a=>a.map(i=>i.naturalWidth)));console.log(kind,'canvas',await p.locator('canvas').count(),'inputs',await p.locator('input:not([type=file]),textarea').count(),'add field',await p.getByRole('button',{name:/add field/i}).count(),'error',await p.getByRole('alert').count(),'buttons',(await p.locator('main button').allTextContents()).slice(0,6).map(t=>t.slice(0,23)));
}
}catch(e){console.log(e.message.slice(0,350),new URL(p.url()).pathname)}
}finally{await browser.close()}
})()



