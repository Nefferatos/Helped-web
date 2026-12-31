const get=async path=>{console.log('GET',path);return api(path)};const {employer:c}=await get('/employers/03149');
if(c.agency.caseReferenceNumber!='6690'||!/dichen/i.test(JSON.stringify(c.maid)))throw Error('wrong case');
;
const doc=c.documents.find(d=>/^3\. Service Agreement/i.test(d.fileName))
if(!doc?.fileUrl.startsWith('storage://'))throw Error('unexpected storage')
const res=await context.request.get(website+'/api/employer-files/view?ref='+encodeURIComponent(doc.fileUrl),{headers:{Authorization:'Bearer '+await site.evaluate(()=>localStorage.getItem('agency_admin_token'))},maxRedirects:0})
console.log(res.status(),res.headers()['content-type'])
if(!res.ok())return
const bytes=await res.body()

const company=(await get('/company')).companyProfile;
const {invoices}=await get('/agency-finance/invoices');
const test=await browser.newContext({serviceWorkers:'block',acceptDownloads:true});
const p=await test.newPage(),assert=require("assert");
p.setDefaultTimeout(30000);
const dummy={agencyId:1,id:1,role:'SUPER_ADMIN',username:'test',agencyName:company.short_name};
await test.addInitScript(user=>{localStorage.setItem('agency_admin_user',JSON.stringify(user));localStorage.setItem('agency_admin_token','local-test-only')},dummy);
const root='tmp/fee-review-build';
const requests=[];
await test.route('**/*',async r=>{
 const u=new URL(r.request().url()),path=u.pathname;
 if(u.origin!=='http://localhost:4117')return r.abort();
 if(/^\/(assets\/[a-z0-9_.-]+|api\/fdw-review\/\d+-\d+.jpg)$/i.test(path)&&fs.existsSync(root+path))return r.fulfill({path:root+path});
 if(path.startsWith('/api/')){
 if(r.request().method()!=='GET'){requests.push(path);return r.abort()}
 if(path==='/api/employer-files/view' && u.searchParams.get('ref')===doc.fileUrl)return r.fulfill({body:bytes,contentType:'application/pdf'});
 const responses={'/api/agency-auth/me':{admin:dummy},'/api/employers/03149':{employer:c},'/api/company':{companyProfile:company},'/api/agency-finance/invoices':{invoices:invoices.filter(i=>i.maid_case_reference==='6690')}};
 return r.fulfill({json:responses[path]||{maids:[],plans:[],total:0}});
 }
 if(r.request().isNavigationRequest())return r.fulfill({path:root+'/index.html'});
 return r.abort();
});
p.on('pageerror',e=>console.log('browser error',e.name));
await p.goto('http://localhost:4117/agencyadmin/employment-contracts/03149/edit?step=4',{waitUntil:'domcontentloaded'});
const button=p.getByRole('button',{name:'Auto-fill all 12 documents'});
await button.waitFor();await button.evaluate(b=>b.click());
const panel=p.locator('section[aria-label="Contract PDF drafts"]');
await panel.getByText(/12 review drafts/).waitFor();
console.log('warning',await panel.getByText(/Could not verify fees/).count());
const downloads=panel.getByRole('button',{name:'Download',exact:true});
assert.equal(await downloads.count(),12);
const py=require('node:child_process');
for(let i=0;i<12;i++){
 const ready=p.waitForEvent('download');await downloads.nth(i).evaluate(b=>b.click());
 const file=await ready;const id=parseInt(file.suggestedFilename().split(' - ')[1],10);assert.equal(id,[1,2,3,4,6,7,8,9,10,11,12,13][i]);
 const expected=({2:2,3:6,7:3,8:4,9:2,10:2})[id]||1;
 const check=py.spawnSync('python',['-c',`import sys,pymupdf as m,re,json
j=json.load(sys.stdin)
doc=m.open(sys.argv[1])
norm=lambda t:re.sub(r'\\s','',str(t)).lower()
text=norm(' '.join(p.get_text() for p in doc))
assert len(doc)==j['count']
if j["id"]==3:
 for y,fee in [(574,"1436.40"),(603,"1436.40"),(633,"0"),(673,"850"),(701,"850"),(714,"0"),(726,"850")]:
  assert any(abs(w[1]-y)<5 and w[4]==fee for w in doc[0].get_text("words")),y
if j["id"]==4:assert "1436.40" in text
assert all(norm(v) in text for v in j['values'])
for pg in doc:
 assert len(set(pg.get_pixmap(matrix=m.Matrix(.65,.65)).samples))>10
 assert not list(pg.widgets())
assert not m.TOOLS.mupdf_warnings()
print('passed')`,await file.path()],{input:JSON.stringify({id,count:expected,values:[...id===3?[]:[c.maid.name],...id===6?[]:[c.employer.name],...[3,4].includes(id)?[c.agency.placementFee.replace(/[^0-9.]/g,'')]:[]]})});
 console.log('form',id,'pages',expected,check.status,check.stdout.toString().slice(0,35),check.stderr.toString().slice(-85));
 await file.delete();
}
const pricing=panel.getByText('4. Pricing schedule',{exact:true}).locator('..');
await pricing.getByRole('button',{name:'Edit fields'}).evaluate(b=>b.click());
const price=panel.getByLabel('placement fee',{exact:true});assert.equal(await price.inputValue(),c.agency.placementFee.replace(/[^0-9.]/g,''));
await price.fill('123.45');await panel.getByRole('button',{name:'Update previews'}).evaluate(b=>b.click());
await panel.getByRole('button',{name:'Update previews'}).waitFor({state:'hidden'});
await pricing.getByRole('button',{name:'Preview'}).evaluate(b=>b.click());
await p.locator('iframe[title="Pricing schedule"]').waitFor({state:'attached'});
console.log("Pricing edit + preview passed. Blocked local non-GET count",requests.length);
await test.close();
const again=(await api('/employers/03149')).employer;console.log('unchanged',again.updatedAt===c.updatedAt&&JSON.stringify(again.documents)===JSON.stringify(c.documents))


