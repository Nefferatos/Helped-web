const {chromium}=require('../tools/bestmaid-sync/run.cjs'), {PDFDocument}=require('../frontend/node_modules/pdf-lib');
(async()=>{
 const doc=await PDFDocument.create(),page=doc.addPage()
 const rows=[['Maid Name','Example'],['Monthly Salary (S$)','750'],['Total Package Service Fee','SGD 1,250.50'],['Deposit Paid','$0'],['Placement Fee (Maid Loan)','$1,000'],['Documentation Fee','($) 50'],['Insurance Premium','$300']]
 for(const [i,row] of rows.entries())for(const [n,value] of row.entries())page.drawText(value,{x:40+260*n,y:770-30*i,size:12})
 const bytes=Array.from(await doc.save())
 process.chdir('frontend')
 const {createServer}=await import('../frontend/node_modules/vite/dist/node/index.js')
 const server=await createServer({server:{host:'127.0.0.1',hmr:false,port:5266,open:false}})
 await server.listen();setTimeout(()=>process.exit(2),60000).unref()
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const tab=await browser.newPage()
 const base=server.resolvedUrls.local[0]
 await tab.route('**/*',route=>{const url=route.request().url();return url===base?route.fulfill({contentType:'text/html',body:'<html></html>'}):url.startsWith(base)?route.continue():route.abort()})
 tab.on("pageerror",e=>console.log(e.message));console.log(base);await tab.goto(base);console.log("loaded")
 const out=await tab.evaluate(async bytes=>{
 const mod=await import('/src/pages/PdfAutofill.tsx')
 const draft=await mod.extractLabeledContractPdf(new File([new Uint8Array(bytes)],"contract.pdf",{type:"application/pdf"}))
 return [draft?.maid.salary,...['serviceFee','deposit','placementFee','documentFee','insuranceFee'].map(k=>draft?.agency[k])]
 },bytes)
 console.log('Parsed generated PDF',out)
 require('node:assert/strict').deepEqual(out,['750','1250.50','0','1000','50','300'])
 }finally{await browser.close();await server.close()}
})().catch(e=>{console.error(e);process.exit(1)})

