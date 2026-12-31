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
const vals=contracts.filter(c=>c.refCode!=='03149')
for(const k of ['salary','serviceFee','placementFee','medicalFee','deposit','balanceFee','insuranceFee','transportFee']){
 const m=new Map();
 for(const c of vals){
 const s=String((k==='salary'?c.maid:c.agency)[k]??'').trim().toLowerCase().replace(/\d/g,'#').replace(/[a-z]+/g,w=>/^(sgd|s|per|month|months|mth|mo|pm|basic|rest|day|off|days|and|no|salary|monthly|with|of|total|maid|loan|n|a|fee|nil|na|wp|name|pay|service|sunday|sun|free|compensation|only|every|offday|offdays|nett|net|wage|permonth|singapore|dollars|weekly|allowance|x|wk|weeks|plus|include|including|food)$/.test(w)?w:'?').slice(0,70);
 m.set(s,(m.get(s)||0)+1)}
 console.log(k,JSON.stringify([...m].sort((a,b)=>b[1]-a[1]).slice(0,k==='salary'?25:8)))
}
