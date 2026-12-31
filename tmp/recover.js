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
const {buildContractData}=require('./pack-local.cjs')
const old=v=>/^(?:SGD\s*|S?\$\s*)?(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?:\/-)?$/i.test(String(v??'').trim())
const stats={}
let ready=0
for(const c of contracts.filter(c=>c.refCode!=='03149')){
 const eligible=!!(c.maid.name?.trim()&&c.employer.name?.trim()&&String(c.agency.caseReferenceNumber??'').trim())
 if(eligible)ready++
 const {values}=buildContractData({...c,maid:{...c.maid,name:'Sample'},employer:{name:'Demo'},agency:{...c.agency,caseReferenceNumber:'test'}},{})
 for(const [key,field] of Object.entries({salary:'salary',fee:'serviceFee',placement:'placementFee',Deposit:'deposit',Balance:'balanceFee','Price line 2':'documentFee','Price line 3':'medicalFee','Price line 7':'transportFee','Price line 8':'sipFee','Price line 9':'insuranceFee'})){
 const raw=key==='salary'?c.maid.salary:c.agency[field]
 const t=stats[key]??={usable:0,added:0,eligibleAdded:0,removed:0}
 if(values[key]){t.usable++;if(!old(raw)){t.added++;if(eligible)t.eligibleAdded++}}else if(old(raw))t.removed++
 }
}
console.log(ready,stats)
