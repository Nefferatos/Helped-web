const get=async path=>{console.log('GET',path);return api(path)};const {employer:c}=await get('/employers/03149');
if(c.agency.caseReferenceNumber!='6690'||!/dichen/i.test(JSON.stringify(c.maid)))throw Error('wrong case');
const doc=c.documents.find(d=>/^3\. Service Agreement/i.test(d.fileName))
if(!doc?.fileUrl.startsWith('storage://'))throw Error('unexpected storage')
const res=await context.request.get(website+'/api/employer-files/view?ref='+encodeURIComponent(doc.fileUrl),{headers:{Authorization:'Bearer '+await site.evaluate(()=>localStorage.getItem('agency_admin_token'))},maxRedirects:0})
console.log(res.status(),res.headers()['content-type'])
if(!res.ok())return
const bytes=await res.body()
const check=require('node:child_process').spawnSync('python',['-c',`import sys,pymupdf as m,re
doc=m.open(stream=sys.stdin.buffer.read(),filetype='pdf')
p=doc[0]
print(len(doc),p.rect,len(p.get_text()),len(list(p.widgets())),len(list(p.annots())))
for a in p.annots():
 if a.rect.y0<500:print(a.type[1],a.rect, ('case' if '6690' in a.info['content'] else 'company' if sys.argv[1].lower() in a.info['content'].lower() else str(len(a.info['content']))))
for w in p.get_text('words'):
 if False and any(x.isdigit() for x in w[4]):print(round(w[0]),round(w[1]),w[4][:14])
p.get_pixmap(matrix=m.Matrix(1.6,1.6),clip=m.Rect(20,515,575,755)).save("tmp/fee-area.png")`,c.employer.name],{input:bytes})
console.log(check.stdout.toString(),check.stderr.toString())

