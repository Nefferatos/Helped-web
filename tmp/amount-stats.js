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
for(const k of ['salary','deposit','serviceFee']){
 let counts={}; for(const c of vals){let v=String((k==='salary'?c.maid:c.agency)[k]??'').toLowerCase().trim();let key=v.replace(/[0-9]/g,'#').replace(/[a-z]{12,}/g,'?');
 if(k==='salary'){const x=Number(v.replace(/[^0-9.]/g,''));key=!v?'empty':x===0?'zero':x<100?'1-99':x>9999?'above 9999':x>=1000?'1000-9999':'100-999';}
 if(k!=='salary'&&(!v||/^[\d,$.]+$/.test(v)))continue;
 counts[key]=(counts[key]??0)+1}
 console.log(k,Object.entries(counts).filter(([k,n])=>n>=2||!/[a-z]{3}/.test(k)).slice(0,25))
}
