const {websiteApi,protect,chromium}=require('../tools/bestmaid-sync/run.cjs'),{website}=require('../tools/bestmaid-sync/source.cjs'),fs=require('fs');
(async()=>{const dir=process.env.LOCALAPPDATA+'/RinzinBestMaid/',session=JSON.parse(protect(fs.readFileSync(dir+'session.bin'),true));
const browser=await chromium.launch({channel:'chrome'});try{
const context=await browser.newContext({storageState:session.storage,serviceWorkers:'block'});const site=await context.newPage();await site.goto(website+'/agencyadmin/login',{waitUntil:'domcontentloaded'});const api=websiteApi(site),{admin}=await api('/agency-auth/me');
if(admin.agencyId!==session.agencyId||admin.id!==session.adminId)throw Error('agency mismatch');
const run=eval('(async()=>{'+fs.readFileSync('tmp/agreement-check.js','utf8')+'})');await run()
}finally{await browser.close()}})().catch(e=>console.log(e.message.slice(0,110)))

