const get=async path=>{console.log('GET',path);return api(path)};const {employer:c}=await get('/employers/03149');
if(c.agency.caseReferenceNumber!='6690'||!/dichen/i.test(JSON.stringify(c.maid)))throw Error('wrong case');
const company=(await get('/company')).companyProfile;
const {invoices}=await get('/agency-finance/invoices');
const {buildContractData,renderContractPack,documentValues,missingFields}=require('./pack-local.cjs');
const pack=buildContractData(c,company,invoices);
console.log(Object.fromEntries(Object.entries(c.agency).filter(([k])=>/fee|price|deposit|amount/i.test(k))),c.documents?.map((d,i)=>[i,d.category,d.fileName?.split(/[–-]/)[0].slice(0,32),d.fileUrl?.startsWith('/')]),pack.warnings);
const result=await renderContractPack(pack,async p=>new Blob([fs.readFileSync('frontend/public/api/fdw-review/'+p.n+'-'+p.i+'.jpg')]));
const py=require('node:child_process');
const fields=documentValues(pack,3)
console.log(Object.fromEntries(['fee','Deposit','Balance','placement','Service portion','Loan portion','Recovery'].map(k=>[k,fields[k]??null])))
const check=py.spawnSync('python',['-c',`import sys,pymupdf as m
doc=m.open(stream=sys.stdin.buffer.read(),filetype='pdf')
print(len(doc),[(round(w[0]),round(w[1]),w[4]) for w in doc[0].get_text('words') if w[1]>340 and w[4].replace(',','').replace('.','').isnumeric()])`],{input:Buffer.from(await result.get(3).arrayBuffer())})
console.log(check.stdout.toString(),check.stderr.toString())
