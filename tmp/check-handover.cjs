const {chromium}=require('../frontend/node_modules/playwright'),fs=require('fs'),assert=require('assert');
(async()=>{
const browser=await chromium.launch({channel:'chrome'});
try{
const context=await browser.newContext({serviceWorkers:'block',viewport:{width:1500,height:1050}});
const p=await context.newPage();p.setDefaultTimeout(8500);
const admin={agencyId:1,id:1,username:"Demo",role:"SUPER_ADMIN",agencyName:"Demo"};
const dir=process.env.USERPROFILE+'/Downloads/';
let file=fs.readFileSync(dir+fs.readdirSync(dir).find(f=>f.startsWith('1. Draft for WP Application 2026 - Mandira')));
const contract={employer:{employer:{},documents:[{fileName:'Draft.pdf',fileUrl:'demo.pdf',category:'Draft'}]}};
await context.route('**/*',async r=>{
 const u=new URL(r.request().url()),path=u.pathname;
 if(u.origin!=='http://localhost:4117')return r.abort();
 if(path.startsWith('/api/')){
 if(path==='/api/fdw-review/12-1.jpg')return r.fulfill({path:'frontend/public/api/fdw-review/12-1.jpg',contentType:'image/jpeg'});if(path==='/api/employer-files/view')return r.fulfill({body:file,contentType:'application/pdf'});
 return r.fulfill({json:path==='/api/agency-auth/me'?{admin}:path==='/api/employers/DEMO'?contract:{templates:[],applications:[],maids:[],total:0}});
 }
 if(r.request().isNavigationRequest())return r.fulfill({contentType:'text/html',body:fs.readFileSync('tmp/live-contract-check.html')});
 if(/^\/assets\/[a-z0-9_.-]+$/i.test(path)){
 const resp=await fetch('https://rinzinagency.com'+path);return r.fulfill({body:Buffer.from(await resp.arrayBuffer()),contentType:resp.headers.get('content-type')||'application/octet-stream',status:resp.status});
 }
 console.log('blocked',u.pathname.slice(0,70));return r.abort();
});
await context.addInitScript(user=>{localStorage.setItem('agency_admin_user',JSON.stringify(user));localStorage.setItem('agency_admin_token','local-fixture')},admin);
p.on('pageerror',e=>console.log(e.message.slice(0,100)));
try{for(const kind of ['Handover']){
 await p.goto('http://localhost:4117/agencyadmin/work-permit-applications',{waitUntil:'domcontentloaded'});
 await p.getByRole('button',{name:'Fillable PDF editor'}).evaluate(b=>b.click());
 await p.locator('input[type=file]').first().waitFor({state:'attached',timeout:15000});
 let data=kind==='WP'?file:fs.readFileSync(dir+fs.readdirSync(dir).find(f=>f.startsWith('12. HAND OVER FORM 2026 - Mingma')));
 await p.locator('input[type=file]').first().setInputFiles({name:kind+'.pdf',mimeType:'application/pdf',buffer:data});
 await p.waitForTimeout(8500);console.log((await p.getByRole('alert').allTextContents()).map(s=>s.slice(0,180)));
 console.log('images',await p.locator('main img').evaluateAll(a=>a.map(i=>i.naturalWidth)));console.log(kind,'canvas',await p.locator('canvas').count(),'inputs',await p.locator('input:not([type=file]),textarea').count(),'add field',await p.getByRole('button',{name:/add field/i}).count(),'error',await p.getByRole('alert').count(),'buttons',(await p.locator('main button').allTextContents()).slice(0,6).map(t=>t.slice(0,23)));
}
}catch(e){console.log(e.message.slice(0,350),new URL(p.url()).pathname)}
}finally{await browser.close()}
})()




