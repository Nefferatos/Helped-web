const get=async path=>{console.log('GET',path);return api(path)};const {employer:c}=await get('/employers/03149');
if(c.agency.caseReferenceNumber!='6690'||!/dichen/i.test(JSON.stringify(c.maid)))throw Error('wrong case');
const company=(await get('/company')).companyProfile;
const {invoices}=await get('/agency-finance/invoices');
const {buildContractData,renderContractPack,documentValues,missingFields}=require('./pack-local.cjs');
const pack=buildContractData(c,company,invoices);
console.log(pack.warnings,[c.maid.passportNo,c.maid.finNo,c.employer.nric,c.maid.salary,c.maid.workPermitNo].map(v=>v.replace(/[A-Za-z]/g,"X").replace(/[0-9]/g,"#")));
const result=await renderContractPack(pack,async p=>new Blob([fs.readFileSync('frontend/public/api/fdw-review/'+p.n+'-'+p.i+'.jpg')]));
const py=require('node:child_process');
for(const [id,blob] of result){
 const fields=documentValues(pack,id);
 const check=py.spawnSync('python',['-c',`import sys,pymupdf as m,re,base64,json
j=json.load(sys.stdin)
doc=m.open(stream=base64.b64decode(j['pdf']),filetype='pdf')
norm=lambda t:re.sub(r'\\s','',str(t)).lower()
text=norm(' '.join(p.get_text() for p in doc))
for p in doc:
 assert len(set(p.get_pixmap(matrix=m.Matrix(.5,.5)).samples))>10
print(len(doc),'pages',len(text),'chars', [k for k,v in j['checks'].items() if v and norm(v) in text])`],{input:JSON.stringify({pdf:Buffer.from(await blob.arrayBuffer()).toString('base64'),checks:Object.fromEntries(['employer','worker','passport','placement','fin','nationality','ref'].map(k=>[k,fields[k]]))})});
 console.log(id,check.stdout.toString().trim(),check.status,'blank fields',missingFields(pack,id).length)
}
const again=(await api('/employers/03149')).employer;console.log('unchanged',again.updatedAt===c.updatedAt&&JSON.stringify(again.documents)===JSON.stringify(c.documents))


