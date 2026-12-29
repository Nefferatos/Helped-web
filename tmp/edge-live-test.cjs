const {chromium}=require('../frontend/node_modules/playwright');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:false});
const page=await browser.newPage({viewport:{width:1380,height:900}});
const url='https://rinzinagency.com/agencyadmin/employment-contracts/03149/esign';
try{
await page.goto(url,{waitUntil:'domcontentloaded'});
const btn=page.getByRole('button',{name:/^(Assign template|Edit mapping)$/});
await page.waitForTimeout(4000);
console.log('Edge',browser.version(),new URL(page.url()).pathname);
if(page.url().includes('/login')||await page.locator('input[type=password]').count()){
 console.log('Waiting for Edge login');
 await page.waitForURL(u=>u.origin==='https://rinzinagency.com'&&u.pathname.startsWith('/agencyadmin')&&!u.pathname.includes('/login'),{timeout:300000});
 await page.waitForTimeout(1800);
 if(!page.url().startsWith(url))await page.goto(url,{waitUntil:'domcontentloaded'});
}
await btn.first().waitFor({timeout:18000}).catch(()=>{});
console.log('PDF buttons',await btn.count(),'no selected PDFs',await page.getByText(/No selected PDF forms/).count(),new URL(page.url()).pathname);
if(await btn.count()){
 await btn.first().click();
 const editor=page.locator('section[aria-label="PDF signature field placement editor"]');
 await page.waitForFunction(()=>document.querySelector('section[aria-label="PDF signature field placement editor"] canvas')?.width>310,null,{timeout:30000});
 await page.waitForTimeout(1200);
 for(const type of ['TEXT','CHECKBOX']){
 await editor.getByLabel('Field type').selectOption(type);
 let fields=editor.locator('.cursor-move'),count=await fields.count();
 await editor.getByRole('button',{name:'Add field'}).click();
 if(await fields.count()!==count+1)throw Error('Count mismatch');
 const field=fields.last();await field.scrollIntoViewIfNeeded();
 let b=await field.boundingBox();await page.mouse.move(b.x+8,b.y+8);await page.mouse.down();await page.mouse.move(b.x+110,b.y+50,{steps:8});await page.mouse.up();
 console.log(type,'added, moved:',(await field.boundingBox()).x>b.x+75);
 }
 await page.reload({waitUntil:'domcontentloaded'});console.log('Test changes discarded');
}
}finally{await browser.close()}
})().catch(e=>console.log(e.name,e.message.split('\n')[0].slice(0,160)))
