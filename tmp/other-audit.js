const summary=await api('/employers/list?pageSize=1');
console.log('list',summary.total)
site.on('response',r=>{if(r.url().endsWith('/api/employers'))console.log('response',r.status(),r.headers()['content-length'])});const contracts=await site.evaluate(async()=>{
 const r=await fetch('/api/employers',{headers:{Authorization:'Bearer '+localStorage.getItem('agency_admin_token')},signal:AbortSignal.timeout(65000)});
 if(!r.ok)throw Error('Contract list HTTP '+r.status);
 const {employers}=await r.json();
 const pick=(o,keys)=>Object.fromEntries(keys.split(' ').map(k=>[k,o?.[k]]));
 return employers.map(c=>({refCode:c.refCode,agencyId:c.agencyId,updatedAt:c.updatedAt,agency:pick(c.agency,'caseReferenceNumber wpApplicationId invoiceNumber serviceFee placementFee deposit balanceFee documentFee medicalFee transportFee sipFee insuranceFee'),employer:pick(c.employer,'name nric'),maid:pick(c.maid,'name referenceCode salary passportNo workPermitNo finNo'),spouse:{},familyMembers:[],pricing:c.documents?.some(d=>/pric(?:e|ing)[ _-]*(?:schedule|list)|form[ _-]*4a/i.test([d.fileName,d.category].join(' ')))||false}));
});
console.log('read',contracts.length)
if(contracts.some(c=>c.agencyId!=null&&c.agencyId!==admin.agencyId))throw Error('Agency mismatch')
const wp=(await api('/work-permit-applications')).applications;
const invoices=(await api('/agency-finance/invoices')).invoices;
const maids=[];
for(;;){const {maids:page,total}=await api('/maids?agencyId='+admin.agencyId+'&visibility=all&noPhotos=1&limit=100&offset='+maids.length);maids.push(...page);if(!page.length||maids.length>=total)break}
console.log({wp:wp.length,invoices:invoices.length,maids:maids.length});
const {buildContractData,missingPrices,matchInvoice}=require('./pack-local.cjs');
const norm=v=>String(v??'').trim().toUpperCase().replace(/\s+/g,' ');
const fields={id:'Employer ID',passport:'Passport',wp:'Work permit',salary:'Salary'};
const fees=['serviceFee','placementFee','deposit','balanceFee','insuranceFee','medicalFee','transportFee','documentFee','sipFee'];
const count=(rows,fn)=>rows.filter(fn).length;
const groups={};
function audit(c){
 const a=c.agency, m=c.maid, e=c.employer;
 const link=wp.find(w=>w.id===a.wpApplicationId&&w.id);
 let reason='',pack;
 try{pack=buildContractData(c,{},invoices,link?.application_data)}catch(err){reason=err.message}
 const checks=[e.nric,m.passportNo,m.workPermitNo,m.salary,...fees.map(k=>a[k])];
 const amount=v=>/^(?:SGD\s*|S?\$\s*)?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?:\/-)?$/i.test(String(v).trim());
 const statuses=checks.map((v,i)=>!norm(v)?'Blank':(i<3?/\d{3}/.test(norm(v).replace(/[ -]/g,'')):amount(v))?'Present':'Check');
 const sid=norm(a.caseReferenceNumber);
 return {ref:norm(c.refCode),case:sid,worker:!!norm(m.name),employer:!!norm(e.name),updated:c.updatedAt?.slice(0,10),statuses,link:link?'Linked':a.wpApplicationId?'Check':'None',inv:!!matchInvoice(c,invoices),pricing:c.pricing,generate:!reason,missing:pack?Object.keys(fields).filter(k=>!pack.values[k]).map(k=>fields[k]):[],fees:pack?missingPrices(pack.values):[]}
}
const rows=contracts.map(audit);
const other=rows.filter(r=>r.ref!=='03149'),active=other.filter(r=>r.worker&&r.employer&&r.case);
function describe(list){return {total:list.length,workerMissing:count(list,r=>!r.worker),employerMissing:count(list,r=>!r.employer),caseMissing:count(list,r=>!r.case),wpLinked:count(list,r=>r.link==='Linked'),invoiceMatch:count(list,r=>r.inv),pricingNamed:count(list,r=>r.pricing),canGenerate:count(list,r=>r.generate),anyMissing:count(list,r=>!r.generate||r.missing.length||r.fees.length),noFees:count(list,r=>r.statuses.slice(4).every(s=>s!=='Present')),allFour:count(list,r=>r.statuses.slice(0,4).every(s=>s==='Present')),same:count(list,r=>r.statuses.slice(0,4).every(s=>s!=='Present')&&r.statuses[5]==='Present'&&r.statuses.slice(4).filter(s=>s==='Present').length===1),status:Object.fromEntries([...Object.keys(fields),...fees].map((k,i)=>[k,['Blank','Check','Present'].map(s=>count(list,r=>r.statuses[i]===s))]))}}
console.log('other',JSON.stringify(describe(other)),'active',JSON.stringify(describe(active)));
const related=maids.map(m=>{const exact=contracts.filter(c=>norm(m.referenceCode)&&norm(c.maid.referenceCode)===norm(m.referenceCode));const names=contracts.filter(c=>norm(m.fullName)&&norm(c.maid.name)===norm(m.fullName));return {ref:m.referenceCode,public:m.isPublic,status:exact.length?'Reference match':names.length?'Name only':'No match'}});
for(const part of [related,related.filter(r=>r.public)])console.log(part.length,count(part,r=>r.status==='Reference match'),count(part,r=>r.status==='Name only'),count(part,r=>r.status==='No match'));
console.log('unique refs',new Set(rows.map(r=>r.ref)).size,'duplicate case rows',active.filter(r=>active.filter(x=>x.case===r.case).length>1).length);
const save=JSON.stringify({other,related,summary:describe(other),wp:wp.length,invoices:invoices.length});
fs.writeFileSync(dir+'contract-audit.json',save);


