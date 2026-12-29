const {websiteApi,protect,chromium}=require('../tools/bestmaid-sync/run.cjs'),{website,listUrl}=require('../tools/bestmaid-sync/source.cjs'),fs=require("fs");
const {parse}=require('../tools/bestmaid-preview/preview');
(async()=>{
const dir=process.env.LOCALAPPDATA+'/RinzinBestMaid/',session=JSON.parse(protect(fs.readFileSync(dir+'session.bin'),true));
const records=fs.readFileSync(dir+'latest.jsonl','utf8').trim().split('\n').map(s=>JSON.parse(s).entry).filter(r=>r.action==='Review');
const browser=await chromium.launch({channel:'chrome'});
try{
const context=await browser.newContext({storageState:session.storage,serviceWorkers:"block"});
const site=await context.newPage();await site.goto(website+'/agencyadmin/login',{waitUntil:'domcontentloaded'});
const api=websiteApi(site),{admin}=await api('/agency-auth/me');
if(admin.agencyId!==session.agencyId||admin.id!==session.adminId)throw Error('agency mismatch');
let rows=[];
for(;;){
const {maids,total}=await api('/maids?agencyId='+admin.agencyId+'&visibility=all&noPhotos=1&limit=100&offset='+rows.length);
rows.push(...maids);if(!maids.length||rows.length>=total)break;
}
for(const r of records.filter(r=>r.details.startsWith('Incomplete')).slice(0,3)){
const old=rows.find(m=>m.referenceCode.toUpperCase()===r.reference.toUpperCase());
const {maid}=await api('/maids/'+encodeURIComponent(old.referenceCode));
console.log(Object.keys(old).filter(k=>['agencyId','fullName','dateOfBirth','id','isPublic','updatedAt','referenceCode'].includes(k)&&old[k]!==maid[k]),Date.parse(old.updatedAt)-Date.parse(maid.updatedAt),Array.isArray(maid.photoDataUrls),typeof maid.videoDataUrl,!!maid.hasPhoto,!!maid.photoDataUrl);
}
for(const r of records.filter(r=>r.details.startsWith('Unrecognized')).slice(0,4)){
await site.waitForTimeout(1250);await site.goto(new URL('editthismaid.php?id='+r.id,listUrl).href,{waitUntil:'domcontentloaded'});
const t=await site.locator('body').innerText();
try{parse(t)}catch(e){console.log(e.message,['Maid Name','Ref. Code','Language Skill','Other Information','Maid Skills','From','Public Introduction','Introduction','(Employer login','Last updated','Historical Record'].filter(s=>!t.split('\n').some(l=>l.trim().startsWith(s))),t.split('\n').filter(l=>l.trim().startsWith('Ref. Code')).map(l=>l.trim().replace(/^Ref. Code\s+/,'').replace(/[A-Za-z0-9]/g,'x')))}
}
}finally{await browser.close()}
})()
