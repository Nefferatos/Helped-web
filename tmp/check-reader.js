const get=async path=>{console.log('GET',path);return api(path)};const {employer:c}=await get('/employers/03149');
if(c.agency.caseReferenceNumber!='6690'||!/dichen/i.test(JSON.stringify(c.maid)))throw Error('wrong case');
;
const doc=c.documents.find(d=>/^3\. Service Agreement/i.test(d.fileName))
if(!doc?.fileUrl.startsWith('storage://'))throw Error('unexpected storage')
const res=await context.request.get(website+'/api/employer-files/view?ref='+encodeURIComponent(doc.fileUrl),{headers:{Authorization:'Bearer '+await site.evaluate(()=>localStorage.getItem('agency_admin_token'))},maxRedirects:0})
console.log(res.status(),res.headers()['content-type'])
if(!res.ok())return
const bytes=await res.body()

 process.chdir('frontend')
 const {createServer}=await import('../frontend/node_modules/vite/dist/node/index.js')
 const server=await createServer({server:{host:'127.0.0.1',hmr:false,port:5266,open:false}})
 await server.listen();setTimeout(()=>process.exit(2),60000).unref()
 try{
 const tab=await browser.newPage()
 const base=server.resolvedUrls.local[0]
 await tab.route('**/*',route=>{const url=route.request().url();return url===base?route.fulfill({contentType:'text/html',body:'<html></html>'}):url.startsWith(base)?route.continue():route.abort()})
 tab.on("pageerror",e=>console.log(e.message));console.log(base);await tab.goto(base);console.log("loaded")

 await tab.route('**/api/employer-files/**',r=>r.fulfill({body:bytes,contentType:'application/pdf'}))
 const out=await tab.evaluate(async ({ref,name,file})=>{
 const mod=await import('/src/lib/scanAgreement.ts')
 try {return await mod.scanAgreement([file],ref,name,AbortSignal.timeout(25000))}catch(e){return e.message}
 },{ref:c.agency.caseReferenceNumber,name:c.employer.name,file:{name:doc.fileName,url:doc.fileUrl,category:doc.category}})
 console.log(out)
 }finally{await server.close()}
