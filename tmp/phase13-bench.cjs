const {Miniflare}=require("miniflare"),{buildSync}=require("esbuild"),{PDFDocument}=require("pdf-lib"),fs=require("fs"),cp=require("child_process");
const jpg=fs.readFileSync("tmp/qa.jpg");
const script=buildSync({stdin:{resolveDir:process.cwd(),contents:`
import { createGeneratedInPersonContractPdf as gen } from "./functions/api/esignature-pdf.ts";
export default {async fetch(r){ const pdf=await gen({sourceBytes:new Uint8Array(await r.arrayBuffer()),templateKey:"fictional",templateVersion:1,contractRefCode:"0123",bindings:{SALARY:"700"},fields:[{id:"salary",pageIndex:0,x:.2,y:.2,width:.3,height:.05,dataBinding:"SALARY",required:true,label:"Salary"}]});return new Response(pdf)}}`},bundle:true,platform:"browser",format:"esm",write:false}).outputFiles[0].text;
function stats(){return JSON.parse(cp.execFileSync("powershell.exe",["-NoProfile","-Command","ConvertTo-Json -Compress -InputObject @(Get-Process workerd -ErrorAction SilentlyContinue |Select-Object Id,CPU,PeakWorkingSet64)"],{encoding:"utf8"}))}
(async()=>{
const old=stats().map(p=>p.Id);
const mf=new Miniflare({modules:true,compatibilityDate:"2024-10-01",cf:false,script,outboundService:()=>new Response(null,{status:403})});
try{
await mf.ready;
const read=()=>stats().filter(p=>!old.includes(p.Id));
for(const count of [12,60,111]){
const doc=await PDFDocument.create();
let page;
for(let i=0;i<count;i++){if(i%12===0)page=doc.addPage();page.drawImage(await doc.embedJpg(jpg),{x:i%3*190,y:Math.floor(i%12/3)*200,width:180,height:194})}
const body=Buffer.from(await doc.save());
for(const n of [1,2,4]){
const start=read(),t=performance.now();
const outputs=await Promise.all(Array.from({length:n},async()=>{const r=await mf.dispatchFetch("http://bench.local/",{method:"POST",body});if(!r.ok)throw Error(String(r.status));return new Uint8Array(await r.arrayBuffer())}));
const ms=performance.now()-t,end=read();
for(const output of outputs)if((await PDFDocument.load(output)).getPageCount()!==doc.getPageCount())throw Error("page count");
console.log(JSON.stringify({bytes:body.length,n,out:outputs[0].length,ms:Math.round(ms),cpu:end.map(p=>Math.round((p.CPU-start.find(q=>q.Id===p.Id)?.CPU)*1000)),peak:end.map(p=>Math.round(p.PeakWorkingSet64/1048576))}));
}
}
}finally{await mf.dispose()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
