import{r as p,j as e}from"./react-vendor-GT99tIwz.js";import{L as X,a as _,e as J}from"./router-D5dd3fo2.js";import{P as Q}from"./phone-input-S3osR1D-.js";import{i as Z,g as ee,aq as re,X as z,y as E,ai as ae,S as te,L as ie,ak as Y,a as F,M as ne,Q as oe,bE as se,t as O,v as le}from"./index-CJ_Zr0AE.js";import{S as ce}from"./shield-qxGWFma-.js";import{F as de}from"./filter-CwIeUykR.js";import{C as D}from"./chevron-down-DJXlf0Gf.js";import{G as me}from"./globe-4rtm1cIL.js";import{B as pe}from"./book-open-CzN2SyHr.js";import{C as G}from"./circle-check-D13aZjnf.js";import"./index-D1CjpAgF.js";import"./index-C07zFVBG.js";import"./query-_pkXeNo7.js";import"./supabase-BkBBw7Nv.js";const N={teal3:"#1c7a93",amber:"#FCD34D"},I={keyword:"",agencyPreference:"No Preference",biodataCreatedWithin:"No Preference",maidType:"",willingOffDays:!1,hasChildren:!1,withVideo:!1,natFilipino:!1,natIndonesian:!1,natMyanmar:!1,natIndian:!1,natSriLankan:!1,natCambodian:!1,natBangladeshi:!1,natOthers:!1,natNoPreference:!0,expHomeCountry:!1,expSingapore:!1,expMalaysia:!1,expHongKong:!1,expTaiwan:!1,expMiddleEast:!1,expOtherCountries:!1,expNoPreference:!0,dutyCareInfant:!1,dutyCareYoungChildren:!1,dutyCareElderlyDisabled:!1,dutyCooking:!1,dutyGeneralHousekeeping:!1,dutyNoPreference:!0,eduCollege:!1,eduHighSchool:!1,eduSecondary:!1,eduPrimary:!1,eduNoPreference:!0,langEnglish:!1,langMandarin:!1,langBahasaIndonesia:!1,langHindi:!1,langTamil:!1,langNoPreference:!0,age21to25:!1,age26to30:!1,age31to35:!1,age36to40:!1,age41above:!1,ageNoPreference:!0,marSingle:!1,marMarried:!1,marWidowed:!1,marDivorced:!1,marSeparated:!1,marNoPreference:!0,height150below:!1,height151to155:!1,height156to160:!1,height161above:!1,heightNoPreference:!0,relFreeThinker:!1,relChristian:!1,relCatholic:!1,relBuddhist:!1,relMuslim:!1,relHindu:!1,relSikh:!1,relOthers:!1,relNoPreference:!0},ge={noOffDay:!1,hasChildren:!1,married:!1,newMaid:!1,transferMaid:!1,exSingaporeMaid:!1},R=[{noPreference:"natNoPreference",specifics:["natFilipino","natIndonesian","natMyanmar","natIndian","natSriLankan","natCambodian","natBangladeshi","natOthers"]},{noPreference:"expNoPreference",specifics:["expHomeCountry","expSingapore","expMalaysia","expHongKong","expTaiwan","expMiddleEast","expOtherCountries"]},{noPreference:"dutyNoPreference",specifics:["dutyCareInfant","dutyCareYoungChildren","dutyCareElderlyDisabled","dutyCooking","dutyGeneralHousekeeping"]},{noPreference:"eduNoPreference",specifics:["eduCollege","eduHighSchool","eduSecondary","eduPrimary"]},{noPreference:"langNoPreference",specifics:["langEnglish","langMandarin","langBahasaIndonesia","langHindi","langTamil"]},{noPreference:"ageNoPreference",specifics:["age21to25","age26to30","age31to35","age36to40","age41above"]},{noPreference:"marNoPreference",specifics:["marSingle","marMarried","marWidowed","marDivorced","marSeparated"]},{noPreference:"heightNoPreference",specifics:["height150below","height151to155","height156to160","height161above"]},{noPreference:"relNoPreference",specifics:["relFreeThinker","relChristian","relCatholic","relBuddhist","relMuslim","relHindu","relSikh","relOthers"]}],W={natFilipino:"Filipino",natIndonesian:"Indonesian",natMyanmar:"Myanmar",natIndian:"Indian",natSriLankan:"Sri Lankan",natCambodian:"Cambodian",natBangladeshi:"Bangladeshi",natOthers:"Other nationality",expHomeCountry:"Home country",expSingapore:"Singapore",expMalaysia:"Malaysia",expHongKong:"Hong Kong",expTaiwan:"Taiwan",expMiddleEast:"Middle East",expOtherCountries:"Other countries",dutyCareInfant:"Infant care",dutyCareYoungChildren:"Young children",dutyCareElderlyDisabled:"Elderly / disabled",dutyCooking:"Cooking",dutyGeneralHousekeeping:"Housekeeping",eduCollege:"College / degree",eduHighSchool:"High school",eduSecondary:"Secondary",eduPrimary:"Primary level",langEnglish:"English",langMandarin:"Mandarin",langBahasaIndonesia:"Bahasa / Malay",langHindi:"Hindi",langTamil:"Tamil",age21to25:"21–25 yrs",age26to30:"26–30 yrs",age31to35:"31–35 yrs",age36to40:"36–40 yrs",age41above:"41+ yrs",marSingle:"Single",marMarried:"Married",marWidowed:"Widowed",marDivorced:"Divorced",marSeparated:"Separated",height150below:"≤150 cm",height151to155:"151–155 cm",height156to160:"156–160 cm",height161above:"161+ cm",relFreeThinker:"Free thinker",relChristian:"Christian",relCatholic:"Catholic",relBuddhist:"Buddhist",relMuslim:"Muslim",relHindu:"Hindu",relSikh:"Sikh",relOthers:"Other religion",willingOffDays:"Off-days OK",hasChildren:"Has children",withVideo:"With video"},fe=["No Preference","Filipino","Indonesian","Indian","Sri Lankan","Myanmar","Cambodian","Bangladeshi","Nepali"],be=["No Preference","Housekeeping","Elderly Care","Infant Care","Kid Care","Cooking","Other"],he=["No Preference","18–25","26–35","36–45","46+"],ue=["No Preference","English","Mandarin","Malay","Tamil","Tagalog","Bahasa Indonesia"],A=a=>{const s=a.get("filters");if(!s)return null;try{const n=JSON.parse(s);return n&&typeof n=="object"?{...I,...n}:null}catch{return null}},K=a=>[a.natFilipino?"Filipino maid":"",a.natIndonesian?"Indonesian maid":"",a.natMyanmar?"Myanmar maid":"",a.natIndian?"Indian maid":"",a.natSriLankan?"Sri Lankan maid":"",a.natCambodian?"Cambodian maid":"",a.natBangladeshi?"Bangladeshi maid":"",a.natOthers?"Other nationality":""].find(Boolean)||"",xe=a=>a.eduCollege?"College / Degree":a.eduHighSchool?"High School":a.eduSecondary?"Secondary":a.eduPrimary?"Primary":"",B=a=>a.langEnglish?"English":a.langMandarin?"Mandarin":a.langBahasaIndonesia?"Bahasa Indonesia":a.langHindi?"Hindi":a.langTamil?"Tamil":"",$=a=>a.age21to25?"21 to 25":a.age26to30?"26 to 30":a.age31to35?"31 to 35":a.age36to40?"36 to 40":a.age41above?"41 and above":"",ye=a=>{const s=new URLSearchParams;s.set("filters",JSON.stringify(a)),a.keyword.trim()&&s.set("q",a.keyword.trim()),a.maidType.trim()&&s.set("type",a.maidType.trim());const n=K(a);n&&s.set("nationality",n);const m=xe(a);m&&s.set("education",m);const c=B(a);c&&s.set("language",c);const g=$(a);return g&&s.set("age",g),a.willingOffDays&&s.set("offDays","true"),a.withVideo&&s.set("withVideo","true"),s},V=a=>[a.maidType?`Type: ${a.maidType}`:"",K(a),a.dutyCareInfant?"Infant care":"",a.dutyCareYoungChildren?"Young children":"",a.dutyCareElderlyDisabled?"Elderly / disabled":"",a.dutyCooking?"Cooking":"",a.dutyGeneralHousekeeping?"Housekeeping":"",B(a),$(a),a.withVideo?"Video available":""].filter(Boolean).slice(0,6),Be=({prefillFilters:a,onBack:s})=>{const n=p.useMemo(()=>Z(),[]),[m,c]=p.useState(!1),[g,j]=p.useState(!!ee()),[t,b]=p.useState({name:(n==null?void 0:n.name)??"",email:(n==null?void 0:n.email)??"",phone:(n==null?void 0:n.phone)??"",nationality:a.natFilipino?"Filipino":a.natIndonesian?"Indonesian":a.natIndian?"Indian":"No Preference",duty:a.dutyCareInfant?"Infant Care":a.dutyCareYoungChildren?"Kid Care":a.dutyCareElderlyDisabled?"Elderly Care":a.dutyCooking?"Cooking":a.dutyGeneralHousekeeping?"Housekeeping":"No Preference",age:"No Preference",language:B(a),notes:""}),[v,w]=p.useState({...ge,hasChildren:a.hasChildren,newMaid:a.maidType==="New Maid",transferMaid:a.maidType==="Transfer Maid",exSingaporeMaid:a.maidType==="Ex-Singapore Maid"}),C=p.useMemo(()=>V(a),[a]);p.useEffect(()=>{let o=!0;return re().then(l=>{o&&j(!!l)}).catch(()=>{o&&j(!1)}),()=>{o=!1}},[]);const h=(o,l)=>b(d=>({...d,[o]:l})),P=async o=>{if(o.preventDefault(),!g){O.error("Please sign in to send a request.");return}c(!0);try{const l=Object.entries(v).filter(([,f])=>f).map(([f])=>f.replace(/([A-Z])/g," $1").toLowerCase()),d=await fetch("/api/requests",{method:"POST",headers:{"Content-Type":"application/json",...le()},body:JSON.stringify({...(n==null?void 0:n.id)!=null&&{clientId:n.id},agencyId:1,type:"general",details:{clientName:t.name.trim(),clientEmail:t.email.trim(),clientPhone:t.phone.trim(),nationality:t.nationality,primaryDuty:t.duty,ageGroup:t.age,language:t.language,...t.notes.trim()&&{otherRequirements:t.notes.trim()},...l.length&&{requirements:l.join(", ")}}})}),y=await d.json().catch(()=>({}));if(!d.ok)throw new Error(y.error||y.message||"Your request could not be sent.");O.success("Your request has been sent to the agency."),s()}catch(l){O.error(l instanceof Error?l.message:"Your request could not be sent.")}finally{c(!1)}};return e.jsxs("section",{className:"cm-request w-full","aria-label":"Request agency help",children:[e.jsx("style",{children:`
      .cm-request .cm-request-header{padding:1.2rem 1.5rem}
      .cm-request .cm-req-sub{max-width:680px;font-size:.8rem!important;line-height:1.4}
      .cm-request .cm-req-title{max-width:calc(100% - 5.5rem);font-size:clamp(1.1rem,2.2vw,1.35rem)}
      .cm-request .cm-req-eyebrow,.cm-request .cm-req-back{font-size:.72rem!important}
      .cm-request form p{font-size:.75rem!important;line-height:1.35}
      .cm-request .cm-lbl{font-size:.75rem!important;letter-spacing:0!important;text-transform:none!important;color:#334155!important;margin-bottom:0}
      .cm-request .cm-req-star{font-size:.68rem!important;color:#b45309!important}
      .cm-request .cm-form-input,.cm-request .cm-form-select,.cm-request .cm-form-textarea{background:#fff!important;color:#0f172a!important;font-size:.82rem!important;letter-spacing:normal!important;text-transform:none!important;padding-top:.48rem!important;padding-bottom:.48rem!important}
      .cm-request form > .grid > div{padding:12px!important}
      .cm-request form .grid label.flex{min-height:36px;padding:.4rem .55rem;font-size:.8rem;line-height:1.2}
      .cm-request .cm-form-textarea{min-height:3.5rem!important}
      .cm-request .cm-btn-submit,.cm-request .cm-btn-cancel,.cm-request form a{font-size:.8rem!important;padding-top:.55rem;padding-bottom:.55rem}
      .cm-request .cm-form-input:focus,.cm-request .cm-form-select:focus,.cm-request .cm-form-textarea:focus{border-color:#0e7490!important;box-shadow:0 0 0 3px rgba(14,116,144,.12)!important}
      @media(max-width:480px){.cm-request .cm-request-header{padding:1rem}.cm-request-header .cm-req-title{max-width:100%;padding-top:1.5rem}.cm-request-header .cm-req-back{top:.6rem;right:.6rem}}
    `}),e.jsxs("div",{className:"cm-request-header",children:[e.jsxs("button",{type:"button",className:"cm-req-back",onClick:s,"aria-label":"Close request form",children:[e.jsx(z,{size:17}),e.jsx("span",{className:"hidden sm:inline",children:"Close"})]}),e.jsxs("div",{className:"cm-req-eyebrow",children:[e.jsx(E,{size:11})," Personalised agency matching"]}),e.jsx("h2",{className:"cm-req-title",children:"Tell us what kind of helper you need"}),e.jsx("p",{className:"cm-req-sub",children:"Share your contact details and preferences. Our agency team will review your request and follow up with suitable profiles."}),C.length>0&&e.jsxs("div",{className:"cm-req-prefill",children:[e.jsx("p",{className:"cm-req-prefill-lbl",children:"We added these preferences from your search"}),e.jsx("div",{className:"cm-req-prefill-pills",children:C.map(o=>e.jsx("span",{className:"cm-req-prefill-pill",children:o},o))})]})]}),e.jsxs("form",{onSubmit:o=>void P(o),className:"space-y-4 p-4 sm:p-5",children:[!g&&e.jsxs("div",{role:"status",className:"flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between",children:[e.jsx("span",{children:"Sign in to submit your request and keep track of the agency’s response."}),e.jsx(X,{to:"/employer-login",className:"inline-flex min-h-10 items-center justify-center rounded-lg bg-teal-800 px-4 font-bold text-white hover:bg-teal-900",children:"Employer sign in"})]}),e.jsxs("div",{className:"grid gap-4 lg:grid-cols-2 lg:items-start",children:[e.jsxs("div",{className:"rounded-2xl border border-slate-200 bg-white p-4 sm:p-5",children:[e.jsxs("div",{className:"mb-4 flex items-center gap-3",children:[e.jsx("span",{className:"grid h-8 w-8 place-items-center rounded-full bg-teal-50 text-sm font-bold text-teal-800",children:"1"}),e.jsxs("div",{children:[e.jsx("h3",{className:"text-sm font-bold text-slate-900",children:"Your contact details"}),e.jsx("p",{className:"text-xs text-slate-500",children:"So the team knows how to reach you"})]})]}),e.jsxs("div",{className:"grid gap-4 sm:grid-cols-2",children:[e.jsxs("label",{className:"cm-lbl",children:["Full name ",e.jsx("span",{className:"cm-req-star",children:"Required"}),e.jsx("input",{autoComplete:"name",className:"cm-form-input mt-1.5",required:!0,maxLength:120,value:t.name,onChange:o=>h("name",o.target.value),placeholder:"Your name"})]}),e.jsxs("label",{className:"cm-lbl",children:["Email address ",e.jsx("span",{className:"cm-req-star",children:"Required"}),e.jsx("input",{autoComplete:"email",className:"cm-form-input mt-1.5",required:!0,type:"email",maxLength:254,value:t.email,onChange:o=>h("email",o.target.value),placeholder:"you@example.com"})]}),e.jsxs("label",{className:"cm-lbl sm:col-span-2",children:["Phone number ",e.jsx("span",{className:"cm-req-star",children:"Required"}),e.jsx(Q,{className:"cm-form-input mt-1.5",required:!0,value:t.phone,onChange:o=>h("phone",o)})]})]}),e.jsxs("label",{className:"cm-lbl mt-4 block",children:["Additional notes ",e.jsx("span",{className:"font-normal normal-case tracking-normal text-slate-400",children:"(optional)"}),e.jsx("textarea",{className:"cm-form-textarea mt-1.5 min-h-20",rows:2,maxLength:1500,value:t.notes,onChange:o=>h("notes",o.target.value),placeholder:"Tell us about your household, preferred start date, or anything else that may help us find a suitable match."}),e.jsxs("span",{className:"mt-1 block text-right text-[11px] font-normal normal-case tracking-normal text-slate-400",children:[t.notes.length,"/1500"]})]})]}),e.jsxs("div",{className:"rounded-2xl border border-slate-200 bg-white p-4 sm:p-5",children:[e.jsxs("div",{className:"mb-4 flex items-center gap-3",children:[e.jsx("span",{className:"grid h-8 w-8 place-items-center rounded-full bg-teal-50 text-sm font-bold text-teal-800",children:"2"}),e.jsxs("div",{children:[e.jsx("h3",{className:"text-sm font-bold text-slate-900",children:"Helper preferences"}),e.jsx("p",{className:"text-xs text-slate-500",children:"Choose what matters to your household"})]})]}),e.jsx("div",{className:"grid gap-4 sm:grid-cols-2",children:[["nationality","Nationality",["No Preference",...fe.slice(1)]],["duty","Main responsibility",be],["age","Age range",he],["language","Preferred language",ue]].map(([o,l,d])=>e.jsxs("label",{className:"cm-lbl",children:[l,e.jsx("select",{className:"cm-form-select mt-1.5",value:t[o],onChange:y=>h(o,y.target.value),children:d.map(y=>e.jsx("option",{value:y,children:y},y))})]},o))}),e.jsx("p",{className:"mb-2 mt-5 text-xs font-bold uppercase tracking-wider text-slate-500",children:"Other preferences"}),e.jsx("div",{className:"grid gap-2 sm:grid-cols-2 lg:grid-cols-3",children:[["noOffDay","No off-day preference"],["hasChildren","Has children"],["married","Married"],["newMaid","New maid"],["transferMaid","Transfer maid"],["exSingaporeMaid","Ex-Singapore maid"]].map(([o,l])=>e.jsxs("label",{className:"flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 transition hover:border-teal-300 hover:bg-teal-50",children:[e.jsx("input",{className:"h-4 w-4 accent-teal-700",type:"checkbox",checked:v[o],onChange:()=>w(d=>({...d,[o]:!d[o]}))}),l]},o))})]})]}),e.jsxs("div",{className:"flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between",children:[e.jsx("p",{className:"text-xs leading-5 text-slate-500",children:"Your details will be sent securely to the agency team for follow-up."}),e.jsxs("div",{className:"flex gap-2",children:[e.jsx("button",{type:"button",className:"cm-btn-cancel",onClick:s,disabled:m,children:"Cancel"}),e.jsx("button",{type:"submit",className:"cm-btn-submit",disabled:m||!g,children:m?"Sending…":"Send request"})]})]})]})]})},ve=`
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Syne:wght@700;800&display=swap');

:root {
  --teal:       #0E4E5E;
  --teal-2:     #156478;
  --teal-3:     #1c7a93;
  --teal-4:     #2896b0;
  --teal-pale:  #eaf4f7;
  --amber:      #FCD34D;
  --amber-glow: rgba(252,211,77,0.22);
  --amber-ring: rgba(252,211,77,0.3);
  --surface:    #f0f7f9;
  --white:      #ffffff;
  --ink:        #091c22;
  --ink-2:      #1a3a44;
  --ink-3:      #000000;
  --ink-4:      #000000;
  --rule:       #cde0e6;
  --rule-2:     #ddeef2;
  --r-sm: 8px; --r-md: 12px; --r-lg: 16px; --r-xl: 22px;
}

/* ── Page root ── */
.cm-root {
  min-height: 100vh;
  background: var(--surface);
  font-family: 'Inter', system-ui, sans-serif;
  position: relative;
  overflow-x: hidden;
}

/* ── Ambient page orbs ── */
.cm-orb {
  position: fixed; border-radius: 50%;
  pointer-events: none; z-index: 0;
}
.cm-orb-1 {
  width:600px;height:600px;top:-200px;left:-180px;
  background: radial-gradient(circle, rgba(14,78,94,0.09) 0%, transparent 68%);
  animation: cmOrb1 22s ease-in-out infinite alternate;
}
.cm-orb-2 {
  width:460px;height:460px;bottom:-140px;right:-120px;
  background: radial-gradient(circle, rgba(252,211,77,0.13) 0%, transparent 65%);
  animation: cmOrb2 28s ease-in-out infinite alternate;
}
@keyframes cmOrb1 { from{transform:translate(0,0)} to{transform:translate(80px,100px)} }
@keyframes cmOrb2 { from{transform:translate(0,0)} to{transform:translate(-60px,-80px)} }

/* ── Hero ── */
.cm-hero {
  position: relative; overflow: hidden;
  padding: 3.5rem 1.5rem 3rem;
  background: linear-gradient(130deg, #091c22 0%, var(--teal) 45%, var(--teal-2) 100%);
}
.cm-hero::before {
  content:'';
  position:absolute;inset:0;
  background: repeating-linear-gradient(
    -52deg,transparent 0px,transparent 28px,
    rgba(255,255,255,0.018) 28px,rgba(255,255,255,0.018) 29px
  );
  pointer-events:none;
}
.cm-hero-blob-1 {
  position:absolute;top:-80px;right:-60px;
  width:340px;height:340px;border-radius:50%;
  background:radial-gradient(circle,rgba(252,211,77,0.16) 0%,transparent 68%);
  animation: blobPulse 6s ease-in-out infinite alternate;
}
.cm-hero-blob-2 {
  position:absolute;bottom:-60px;left:-40px;
  width:260px;height:260px;border-radius:50%;
  background:radial-gradient(circle,rgba(14,78,94,0.25) 0%,transparent 65%);
  animation: blobPulse 9s ease-in-out infinite alternate-reverse;
}
.cm-hero-blob-3 {
  position:absolute;top:50%;right:30%;
  width:180px;height:180px;border-radius:50%;
  background:radial-gradient(circle,rgba(252,211,77,0.08) 0%,transparent 65%);
  animation: blobPulse 12s ease-in-out infinite alternate;
}
@keyframes blobPulse {
  from { transform:scale(1); opacity:0.8; }
  to   { transform:scale(1.18); opacity:1; }
}

.cm-hero-inner {
  position:relative;z-index:1;
  max-width:960px;margin:0 auto;
  display:grid;gap:2rem;
  align-items:center;
}
@media(min-width:900px){ .cm-hero-inner { grid-template-columns: 1fr auto; } }

.cm-hero-eyebrow {
  display:inline-flex;align-items:center;gap:0.5rem;
  padding:0.35rem 0.9rem;
  border-radius:100px;
  background:rgba(252,211,77,0.12);
  border:1px solid rgba(252,211,77,0.25);
  font-size:0.7rem;font-weight:700;
  color:rgba(252,211,77,0.9);
  letter-spacing:0.08em;text-transform:uppercase;
  margin-bottom:1rem;
  animation: heroFade 0.6s ease 0.1s both;
}
.cm-hero-title {
  font-family:'Syne',sans-serif;
  font-size:clamp(1.9rem,4vw,3.2rem);
  font-weight:800;
  color:#fff;
  line-height:1.08;
  letter-spacing:-0.02em;
  margin:0 0 0.75rem;
  animation: heroFade 0.6s ease 0.18s both;
}
.cm-hero-accent { color:var(--amber); }
.cm-hero-sub {
  font-size:0.9rem;color:rgba(255,255,255,0.62);
  line-height:1.7;max-width:480px;margin:0 0 1.5rem;
  animation: heroFade 0.6s ease 0.26s both;
}
@keyframes heroFade {
  from{opacity:0;transform:translateY(14px)}
  to{opacity:1;transform:none}
}

.cm-hero-steps {
  display:flex;flex-wrap:wrap;gap:0.5rem;
  animation: heroFade 0.6s ease 0.34s both;
}
.cm-hero-step {
  display:flex;align-items:center;gap:0.55rem;
  padding:0.5rem 0.9rem;
  border-radius:var(--r-md);
  background:rgba(255,255,255,0.07);
  border:1px solid rgba(255,255,255,0.12);
  font-size:0.75rem;font-weight:600;color:rgba(255,255,255,0.8);
  backdrop-filter:blur(4px);
}
.cm-hero-step-num {
  width:20px;height:20px;border-radius:50%;
  background:var(--amber);
  display:flex;align-items:center;justify-content:center;
  font-size:0.65rem;font-weight:800;color:var(--teal);flex-shrink:0;
}

/* ── Trust pills ── */
.cm-trust-pills {
  display:flex;flex-direction:row;flex-wrap:wrap;gap:0.6rem;
  animation: heroFade 0.6s ease 0.4s both;
}
@media(min-width:900px){ .cm-trust-pills{flex-direction:column;} }
.cm-trust-pill {
  display:flex;align-items:center;gap:0.65rem;
  padding:0.65rem 1rem;
  border-radius:var(--r-md);
  background:rgba(255,255,255,0.07);
  border:1px solid rgba(255,255,255,0.12);
  backdrop-filter:blur(6px);
  transition:background 0.2s,transform 0.2s;
}
.cm-trust-pill:hover{background:rgba(255,255,255,0.12);transform:translateY(-1px);}
.cm-trust-icon {
  width:32px;height:32px;border-radius:var(--r-sm);
  background:rgba(252,211,77,0.15);border:1px solid rgba(252,211,77,0.25);
  display:flex;align-items:center;justify-content:center;flex-shrink:0;
}
.cm-trust-val { font-family:'Syne',sans-serif;font-size:1rem;font-weight:800;color:#fff;line-height:1; }
.cm-trust-lbl { font-size:0.66rem;color:rgba(255,255,255,0.5);margin-top:0.1rem;font-weight:500; }



/* ── Content wrapper ── */
.cm-content {
  position:relative;z-index:1;
  max-width:960px;margin:0 auto;
  padding:1.5rem 1.25rem 3rem;
  display:flex;flex-direction:column;gap:1.25rem;
}

/* ── Filter Panel ── */
.cm-panel {
  background:var(--white);
  border-radius:var(--r-xl);
  border:1px solid var(--rule);
  overflow:hidden;
  box-shadow:0 2px 16px rgba(14,78,94,0.07),0 1px 3px rgba(14,78,94,0.04);
  animation:panelIn 0.5s cubic-bezier(0.22,1,0.36,1) 0.1s both;
}
@keyframes panelIn{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}

.cm-content > .cm-panel + .cm-panel { display:none; }
.cm-classic-filter{padding:0;color:#132f37;font:12px Arial,Helvetica,sans-serif}
.cm-classic-head{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 18px;background:linear-gradient(135deg,#0e4e5e,#176b7e);border-bottom:3px solid #f2c94c}
.cm-classic-title{margin:0;color:#fff;font-size:17px;font-weight:700}
.cm-classic-subtitle{margin:3px 0 0;color:rgba(255,255,255,.72);font-size:11px}
.cm-classic-count{display:inline-flex;align-items:center;justify-content:center;min-width:28px;height:28px;padding:0 7px;border-radius:4px;background:#f2c94c;color:#0e4e5e;font-weight:700}
.cm-classic-body{padding:16px 18px 18px}
.cm-classic-row{display:grid;grid-template-columns:145px minmax(0,420px);align-items:center;min-height:36px}
.cm-classic-label,.cm-classic-heading{font-weight:700;color:#173b44}
.cm-classic-input,.cm-classic-select{width:100%;height:30px;border:1px solid #a9bcc1;border-radius:3px;background:#fff;padding:4px 8px;box-sizing:border-box;color:#102e36;font:12px Arial,Helvetica,sans-serif;transition:border-color .15s,box-shadow .15s}
.cm-classic-input:focus,.cm-classic-select:focus{outline:none;border-color:#167086;box-shadow:0 0 0 2px rgba(22,112,134,.12)}
.cm-classic-input::placeholder{color:#80979d}
.cm-classic-select{max-width:300px;padding:3px 6px}
.cm-classic-radio-row,.cm-classic-check-row{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px}
.cm-classic-option{display:inline-flex;align-items:center;gap:5px;min-height:20px;padding:1px 3px;border-radius:3px;white-space:nowrap;cursor:pointer;transition:background .15s,color .15s}
.cm-classic-option:hover{background:#eaf4f7;color:#0e4e5e}
.cm-classic-option:has(input:checked){color:#0b596b;font-weight:700;background:transparent}
.cm-classic-option input{width:13px;height:13px;margin:0;accent-color:#087ff5}
.cm-classic-quick{padding:7px 0 12px}
.cm-classic-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:#cbdadd;border:1px solid #cbdadd}
.cm-classic-group{padding:11px 10px 10px;min-width:0;background:#fff}
.cm-classic-heading{margin:0 0 6px;padding-bottom:5px;border-bottom:1px solid #e2ecee;font-size:12px;color:#0e4e5e}
.cm-classic-options{display:flex;flex-direction:column;align-items:flex-start}
.cm-classic-actions{display:flex;align-items:center;gap:9px;padding-top:14px}
.cm-classic-actions button{min-height:34px;padding:6px 19px;border-radius:4px;font:700 12px Arial,Helvetica,sans-serif;cursor:pointer;transition:transform .15s,box-shadow .15s,background .15s}
.cm-3d-search-button{display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:8px 14px!important;border:1px solid #0a3d49!important;border-radius:9px!important;position:relative;isolation:isolate;overflow:hidden;white-space:nowrap;background:linear-gradient(180deg,#207f92 0%,#126276 48%,#0e4e5e 100%)!important;color:#fff!important;font-size:12px!important;font-weight:800!important;text-shadow:0 1px 1px rgba(0,0,0,.2);box-shadow:0 5px 0 #083744,0 7px 13px rgba(8,55,68,.28),inset 0 1px 0 rgba(255,255,255,.28)!important;transform:translateY(-2px);transition:transform .16s ease,box-shadow .16s ease,filter .16s ease!important}
.cm-classic-head .cm-3d-search-button{border-color:#d6a900!important;background:linear-gradient(180deg,#ffe36b 0%,#f6c928 52%,#eab308 100%)!important;color:#173b44!important;text-shadow:0 1px 0 rgba(255,255,255,.45);box-shadow:0 5px 0 #b88900,0 7px 13px rgba(82,61,0,.25),inset 0 1px 0 rgba(255,255,255,.65)!important}
.cm-classic-head .cm-3d-search-button:hover{background:linear-gradient(180deg,#ffeb8f 0%,#f8d64b 52%,#f0b900 100%)!important;box-shadow:0 6px 0 #b88900,0 10px 18px rgba(82,61,0,.3),inset 0 1px 0 rgba(255,255,255,.7)!important}
.cm-classic-head .cm-3d-search-button:active{box-shadow:0 1px 0 #b88900,0 2px 5px rgba(82,61,0,.2),inset 0 1px 2px rgba(0,0,0,.12)!important}
.cm-3d-search-button::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(110deg,transparent 25%,rgba(255,255,255,.24) 48%,transparent 70%);transform:translateX(-130%);transition:transform .55s ease}
.cm-3d-search-button:hover{filter:brightness(1.08);transform:translateY(-3px);box-shadow:0 6px 0 #083744,0 10px 18px rgba(8,55,68,.32),inset 0 1px 0 rgba(255,255,255,.32)!important}
.cm-3d-search-button:hover::after{transform:translateX(130%)}
.cm-3d-search-button:active{transform:translateY(2px);filter:brightness(.97);box-shadow:0 1px 0 #083744,0 2px 5px rgba(8,55,68,.2),inset 0 1px 2px rgba(0,0,0,.12)!important}
.cm-3d-search-button:focus-visible{outline:3px solid #f2c94c;outline-offset:3px}
@media(prefers-reduced-motion:reduce){.cm-3d-search-button,.cm-3d-search-button::after{transition:none!important}}
.cm-classic-clear{border:1px solid #b7c8cc;background:#fff;color:#395860}.cm-classic-clear:hover{background:#f2f7f8}
@media(max-width:640px){.cm-classic-head{padding:12px 14px}.cm-classic-body{padding:13px 14px 15px}.cm-classic-row{grid-template-columns:1fr;gap:4px;padding:4px 0}.cm-classic-grid{grid-template-columns:1fr 1fr}}
@media(max-width:420px){.cm-classic-grid{grid-template-columns:1fr}.cm-classic-count{display:none}.cm-classic-actions button{flex:1}}

.cm-panel-header {
  display:flex;
  align-items:center;
  justify-content:space-between;
  gap:0.75rem;
  padding:0.85rem 1.25rem;
  background:linear-gradient(
    90deg,
    rgba(14,78,94,0.04),
    rgba(252,211,77,0.03)
  );
  border-bottom:1px solid var(--rule-2);

  position: sticky;
  top: 0;
  z-index: 1000;
}
.cm-panel-title {
  display:flex;align-items:center;gap:0.6rem;
  font-size:0.82rem;font-weight:700;color:var(--ink-2);
}
.cm-panel-icon {
  width:30px;height:30px;border-radius:var(--r-sm);
  background:linear-gradient(135deg,var(--teal),var(--teal-2));
  display:flex;align-items:center;justify-content:center;flex-shrink:0;
  box-shadow:0 2px 8px rgba(14,78,94,0.2);
}
.cm-count-badge {
  display:inline-flex;align-items:center;justify-content:center;
  height:18px;min-width:18px;padding:0 4px;
  border-radius:5px;
  background:linear-gradient(135deg,var(--teal),var(--teal-2));
  font-size:0.62rem;font-weight:800;color:#fff;
}
.cm-count-badge-amber {
  background:linear-gradient(135deg,var(--amber),#f59e0b);
  color:var(--teal);
}

/* Tags row */
.cm-tags-row {
  display:flex;flex-wrap:wrap;gap:0.5rem;
  padding:0.65rem 1.25rem;
  background:rgba(14,78,94,0.03);
  border-bottom:1px solid var(--rule-2);
  animation:fadeIn 0.25s ease both;
}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}

.cm-tag {
  display:inline-flex;align-items:center;gap:0.3rem;
  padding:0.22rem 0.6rem;
  border-radius:var(--r-sm);
  background:var(--teal-pale);
  border:1px solid rgba(14,78,94,0.18);
  font-size:0.72rem;font-weight:600;color:var(--teal);
}
.cm-tag-x {
  background:none;border:none;cursor:pointer;padding:0.1rem;
  border-radius:3px;color:var(--ink-4);
  display:flex;align-items:center;
  transition:color 0.15s;
}
.cm-tag-x:hover{color:#dc2626;}

/* Section label */
.cm-section-lbl {
  font-size:0.62rem;font-weight:800;
  letter-spacing:0.14em;text-transform:uppercase;
  color:var(--ink-4);margin-bottom:0.65rem;
}

/* Primary grid */
.cm-primary-grid {
  display:grid;gap:1.1rem;padding:1.1rem 1.25rem;
  border-bottom:1px solid var(--rule-2);
}
@media(min-width:640px){.cm-primary-grid{grid-template-columns:1fr 1fr;}}

/* Input / select base */
.cm-input {
  width:100%;border:1.5px solid var(--rule);border-radius:var(--r-sm);
  background:var(--surface);
  padding:0.68rem 0.9rem 0.68rem 2.4rem;
  font-size:0.85rem;font-family:'Inter',sans-serif;color:var(--ink);
  outline:none;box-sizing:border-box;
  transition:border-color 0.2s,box-shadow 0.2s,background 0.2s;
}
.cm-input::placeholder{color:var(--ink-4);font-weight:300;}
.cm-input:focus{
  border-color:var(--teal-3);background:var(--white);
  box-shadow:0 0 0 3px rgba(14,78,94,0.1),0 1px 4px rgba(14,78,94,0.06);
}
.cm-select {
  width:100%;border:1.5px solid var(--rule);border-radius:var(--r-sm);
  background:var(--surface);
  padding:0.68rem 2.2rem 0.68rem 0.9rem;
  font-size:0.85rem;font-family:'Inter',sans-serif;color:var(--ink);
  outline:none;box-sizing:border-box;appearance:none;cursor:pointer;
  transition:border-color 0.2s,box-shadow 0.2s,background 0.2s;
}
.cm-select:focus{
  border-color:var(--teal-3);background:var(--white);
  box-shadow:0 0 0 3px rgba(14,78,94,0.1);
}
.cm-field{position:relative;}
.cm-field-icon{
  position:absolute;left:0.75rem;top:50%;transform:translateY(-50%);
  pointer-events:none;display:flex;color:var(--ink-4);
  transition:color 0.15s;
}
.cm-select-arrow{
  position:absolute;right:0.75rem;top:50%;transform:translateY(-50%);
  pointer-events:none;color:var(--ink-4);display:flex;
}
.cm-input-clear{
  position:absolute;right:0.75rem;top:50%;transform:translateY(-50%);
  background:none;border:none;cursor:pointer;padding:0.15rem;
  color:var(--ink-4);display:flex;align-items:center;border-radius:4px;
  transition:color 0.15s;
}
.cm-input-clear:hover{color:var(--ink-2);}

/* Chip (pill button) */
.cm-chip {
  display:inline-flex;align-items:center;gap:0.35rem;
  border-radius:var(--r-sm);border:1.5px solid var(--rule);
  padding:0.38rem 0.75rem;
  font-size:0.75rem;font-weight:600;
  background:var(--white);color:var(--ink-3);
  cursor:pointer;transition:all 0.15s;select:none;
}
.cm-chip:hover{border-color:rgba(14,78,94,0.35);background:var(--teal-pale);color:var(--teal-2);}
.cm-chip-on {
  background:linear-gradient(135deg,var(--teal),var(--teal-2));
  border-color:var(--teal);color:#fff;
  box-shadow:0 2px 8px rgba(14,78,94,0.2);
}
.cm-chip-on-amber {
  background:linear-gradient(135deg,var(--amber),#f59e0b);
  border-color:var(--amber);color:var(--teal);
  box-shadow:0 2px 8px rgba(252,211,77,0.35);
}
.cm-chip-on-blue {
  background:linear-gradient(135deg,#3b82f6,#2563eb);
  border-color:#3b82f6;color:#fff;
  box-shadow:0 2px 8px rgba(59,130,246,0.25);
}

/* Filter accordion */
.cm-accordion {
  border-radius:var(--r-md);border:1px solid var(--rule-2);
  background:var(--surface);overflow:hidden;
}
.cm-accordion-btn {
  width:100%;display:flex;align-items:center;justify-content:space-between;
  padding:0.6rem 0.85rem;
  background:none;border:none;cursor:pointer;
  transition:background 0.15s;
  text-align:left;
}
.cm-accordion-btn:hover{background:rgba(14,78,94,0.04);}
.cm-accordion-title {
  display:flex;align-items:center;gap:0.5rem;
  font-size:0.62rem;font-weight:800;letter-spacing:0.12em;
  text-transform:uppercase;color:var(--ink-4);
}
.cm-accordion-body{display:flex;flex-wrap:wrap;gap:0.5rem;padding:0.5rem 0.85rem 0.85rem;}

/* Detailed grid */
.cm-detail-grid {
  padding:1.1rem 1.25rem;
  display:grid;grid-template-columns:1fr;gap:0.75rem;
}
@media(min-width:640px){.cm-detail-grid{grid-template-columns:1fr 1fr;}}
@media(min-width:960px){.cm-detail-grid{grid-template-columns:1fr 1fr 1fr;}}

/* Action row */
.cm-action-row {
  display:flex;flex-wrap:wrap;gap:0.75rem;align-items:center;
  padding:1rem 1.25rem;
  background:linear-gradient(90deg,rgba(14,78,94,0.03),rgba(252,211,77,0.03));
  border-top:1px solid var(--rule-2);
}

/* Buttons */
.cm-btn-search {
  display:inline-flex;align-items:center;gap:0.55rem;
  padding:0.78rem 1.5rem;
  border-radius:var(--r-md);border:none;cursor:pointer;
  background:linear-gradient(130deg,var(--teal),var(--teal-2));
  color:#fff;font-size:0.85rem;font-weight:700;font-family:'Inter',sans-serif;
  box-shadow:0 3px 14px rgba(14,78,94,0.26),inset 0 1px 0 rgba(255,255,255,0.07);
  position:relative;overflow:hidden;
  transition:transform 0.18s,box-shadow 0.18s,background 0.18s;
}
.cm-btn-search::before{
  content:'';position:absolute;inset:0;
  background:linear-gradient(105deg,transparent 20%,rgba(252,211,77,0.15) 50%,transparent 80%);
  transform:translateX(-130%);transition:transform 0.55s ease;
}
.cm-btn-search:hover::before{transform:translateX(130%);}
.cm-btn-search:hover{
  background:linear-gradient(130deg,var(--teal-2),var(--teal-3));
  box-shadow:0 6px 24px rgba(14,78,94,0.3);transform:translateY(-1px);
}
.cm-btn-search:active{transform:none;box-shadow:0 1px 4px rgba(14,78,94,0.2);}

.cm-btn-request {
  display:inline-flex;align-items:center;gap:0.55rem;
  padding:0.78rem 1.25rem;
  border-radius:var(--r-md);cursor:pointer;
  background:rgba(252,211,77,0.12);
  border:1.5px solid rgba(252,211,77,0.4);
  color:var(--teal);font-size:0.85rem;font-weight:700;font-family:'Inter',sans-serif;
  transition:background 0.18s,border-color 0.18s,transform 0.15s;
}
.cm-btn-request:hover{
  background:rgba(252,211,77,0.2);border-color:rgba(252,211,77,0.6);
  transform:translateY(-1px);
}

.cm-btn-clear {
  display:inline-flex;align-items:center;gap:0.4rem;
  padding:0.65rem 1rem;
  border-radius:var(--r-md);cursor:pointer;
  background:#fff;border:1.5px solid rgba(220,38,38,0.25);
  color:#dc2626;font-size:0.8rem;font-weight:600;font-family:'Inter',sans-serif;
  transition:background 0.15s,border-color 0.15s;
  margin-left:auto;
}
.cm-btn-clear:hover{background:#fef2f2;border-color:rgba(220,38,38,0.4);}

.cm-btn-collapse {
  display:inline-flex;align-items:center;gap:0.35rem;
  padding:0.45rem 0.75rem;
  border-radius:var(--r-sm);cursor:pointer;
  background:#fff;border:1.5px solid var(--rule);
  color:var(--ink-3);font-size:0.75rem;font-weight:600;
  transition:background 0.15s;
}
.cm-btn-collapse:hover{background:var(--surface);}

/* ── Results panel ── */
.cm-results {
  border-radius:var(--r-xl);border:1px solid var(--rule);
  background:var(--white);overflow:hidden;
  box-shadow:0 2px 16px rgba(14,78,94,0.06);
  animation:panelIn 0.4s cubic-bezier(0.22,1,0.36,1) both;
}
.cm-results-header {
  display:flex;align-items:center;justify-content:space-between;
  padding:0.75rem 1.25rem;
  background:linear-gradient(90deg,rgba(14,78,94,0.03),transparent);
  border-bottom:1px solid var(--rule-2);
}
.cm-results-title {
  display:flex;align-items:center;gap:0.6rem;
  font-size:0.82rem;font-weight:700;color:var(--ink-2);
}

/* Maid grid */
.cm-maid-grid {
  display:grid;
  grid-template-columns:repeat(2,1fr);
  gap:0.85rem;padding:1rem;
}
@media(min-width:480px){.cm-maid-grid{grid-template-columns:repeat(3,1fr);}}
@media(min-width:640px){.cm-maid-grid{grid-template-columns:repeat(4,1fr);}}
@media(min-width:800px){.cm-maid-grid{grid-template-columns:repeat(5,1fr);}}
@media(min-width:960px){.cm-maid-grid{grid-template-columns:repeat(6,1fr);}}

/* Maid card */
.cm-maid-card {
  border-radius:var(--r-lg);border:1px solid var(--rule);
  background:var(--white);overflow:hidden;cursor:pointer;
  transition:transform 0.22s,box-shadow 0.22s,border-color 0.22s;
  animation:cardPop 0.4s cubic-bezier(0.22,1,0.36,1) both;
}
.cm-maid-card:hover{
  transform:translateY(-4px);
  box-shadow:0 12px 32px rgba(14,78,94,0.13);
  border-color:rgba(14,78,94,0.3);
}
@keyframes cardPop{from{opacity:0;transform:scale(0.94)}to{opacity:1;transform:none}}

.cm-maid-photo{position:relative;width:100%;aspect-ratio:3/4;background:#e5eef1;}
.cm-maid-photo img{width:100%;height:100%;object-fit:cover;object-position:top;display:block;}
.cm-maid-overlay{
  position:absolute;inset-x-0;bottom:0;height:60px;
  background:linear-gradient(to top,rgba(9,28,34,0.75),transparent);
}
.cm-maid-name{
  position:absolute;bottom:0.45rem;left:0.45rem;right:0.45rem;
  font-size:0.7rem;font-weight:700;color:#fff;
  text-shadow:0 1px 3px rgba(0,0,0,0.5);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.cm-maid-badge{
  position:absolute;top:0.4rem;left:0.4rem;
  padding:0.15rem 0.45rem;
  border-radius:5px;font-size:0.6rem;font-weight:800;
  letter-spacing:0.06em;text-transform:uppercase;
}
.cm-maid-badge-new     {background:var(--teal);color:#fff;}
.cm-maid-badge-transfer{background:#3b82f6;color:#fff;}
.cm-maid-badge-exsg    {background:var(--amber);color:var(--teal);}
.cm-maid-video-badge{
  position:absolute;top:0.4rem;right:0.4rem;
  display:inline-flex;align-items:center;gap:0.2rem;
  padding:0.15rem 0.45rem;
  border-radius:5px;background:#7c3aed;
  font-size:0.6rem;font-weight:700;color:#fff;
}
.cm-maid-info{padding:0.6rem 0.65rem;display:flex;flex-direction:column;gap:0.35rem;}
.cm-maid-ref{font-size:0.6rem;color:var(--ink-4);font-family:monospace;letter-spacing:0.08em;text-transform:uppercase;}
.cm-maid-pills{display:flex;flex-wrap:wrap;gap:0.3rem;}
.cm-pill-nat{
  display:inline-flex;align-items:center;gap:0.3rem;
  background:var(--surface);border-radius:5px;
  padding:0.18rem 0.45rem;
  font-size:0.65rem;font-weight:600;color:var(--ink-3);
}
.cm-pill-duty{
  background:var(--teal-pale);border:1px solid rgba(14,78,94,0.14);
  border-radius:5px;padding:0.18rem 0.45rem;
  font-size:0.65rem;font-weight:600;color:var(--teal-2);
}

/* Locked card */
.cm-locked-card{
  border-radius:var(--r-lg);border:1px solid var(--rule-2);
  background:var(--surface);overflow:hidden;cursor:pointer;
  transition:border-color 0.2s,box-shadow 0.2s;
}
.cm-locked-card:hover{border-color:rgba(14,78,94,0.2);box-shadow:0 4px 16px rgba(14,78,94,0.07);}
.cm-locked-photo{
  aspect-ratio:3/4;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0.75rem;
  background:linear-gradient(135deg,#e8eef1,#d4e4ea);
}
.cm-locked-icon{
  width:40px;height:40px;border-radius:var(--r-md);
  background:rgba(14,78,94,0.08);
  display:flex;align-items:center;justify-content:center;
}
.cm-locked-lines{display:flex;flex-direction:column;gap:0.45rem;width:60%;}
.cm-locked-line{height:5px;border-radius:3px;background:rgba(14,78,94,0.12);}
.cm-locked-footer{
  padding:0.5rem;text-align:center;
  font-size:0.65rem;font-weight:700;color:var(--teal-2);
  letter-spacing:0.06em;text-transform:uppercase;
  border-top:1px solid var(--rule-2);
}

/* Login gate banner */
.cm-gate {
  border-radius:var(--r-xl);border:1.5px solid rgba(252,211,77,0.4);
  background:linear-gradient(120deg,rgba(252,211,77,0.06),rgba(14,78,94,0.04));
  overflow:hidden;
  animation:panelIn 0.45s ease both;
}
.cm-gate-inner {
  display:grid;gap:1.25rem;padding:1.25rem 1.5rem;
  align-items:center;
}
@media(min-width:640px){.cm-gate-inner{grid-template-columns:1fr auto;}}
.cm-gate-icon {
  width:44px;height:44px;border-radius:var(--r-md);flex-shrink:0;
  background:linear-gradient(135deg,var(--amber),#f59e0b);
  display:flex;align-items:center;justify-content:center;
  box-shadow:0 3px 12px rgba(252,211,77,0.4);
}
.cm-gate-title{font-size:0.95rem;font-weight:800;color:var(--teal);margin-bottom:0.25rem;}
.cm-gate-sub{font-size:0.82rem;color:var(--ink-3);line-height:1.6;}
.cm-gate-btns{display:flex;flex-wrap:wrap;gap:0.6rem;flex-shrink:0;}
.cm-gate-btn-primary{
  padding:0.65rem 1.25rem;border-radius:var(--r-md);border:none;cursor:pointer;
  background:linear-gradient(135deg,var(--amber),#f59e0b);
  color:var(--teal);font-size:0.82rem;font-weight:800;font-family:'Inter',sans-serif;
  box-shadow:0 2px 10px rgba(252,211,77,0.4);
  transition:transform 0.15s,box-shadow 0.15s;
}
.cm-gate-btn-primary:hover{transform:translateY(-1px);box-shadow:0 5px 18px rgba(252,211,77,0.45);}
.cm-gate-btn-outline{
  padding:0.65rem 1.25rem;border-radius:var(--r-md);cursor:pointer;
  background:#fff;border:1.5px solid rgba(252,211,77,0.45);
  color:var(--teal);font-size:0.82rem;font-weight:700;font-family:'Inter',sans-serif;
  transition:background 0.15s,border-color 0.15s;
}
.cm-gate-btn-outline:hover{background:rgba(252,211,77,0.08);border-color:rgba(252,211,77,0.65);}

/* Loading / empty states */
.cm-state-box{
  display:flex;flex-direction:column;align-items:center;justify-content:center;
  gap:1rem;padding:5rem 2rem;text-align:center;
}
.cm-spinner{
  width:36px;height:36px;border-radius:50%;
  border:3px solid var(--rule);border-top-color:var(--teal);
  animation:spin 0.7s linear infinite;
}
@keyframes spin{to{transform:rotate(360deg)}}
.cm-state-icon{
  width:56px;height:56px;border-radius:var(--r-lg);
  background:var(--teal-pale);
  display:flex;align-items:center;justify-content:center;
}
.cm-state-title{font-size:0.95rem;font-weight:800;color:var(--ink-2);}
.cm-state-sub{font-size:0.82rem;color:var(--ink-4);margin-top:0.25rem;}

/* ── Agency CTA strip ── */
.cm-cta {
  border-radius:var(--r-xl);overflow:hidden;
  background:linear-gradient(130deg,#091c22 0%,var(--teal) 50%,var(--teal-2) 100%);
  box-shadow:0 8px 32px rgba(14,78,94,0.18);
  animation:panelIn 0.5s ease 0.15s both;
  position:relative;
}
.cm-cta-blob-1{
  position:absolute;top:-60px;right:-40px;
  width:240px;height:240px;border-radius:50%;
  background:radial-gradient(circle,rgba(252,211,77,0.18) 0%,transparent 68%);
  animation:blobPulse 7s ease-in-out infinite alternate;
  pointer-events:none;
}
.cm-cta-blob-2{
  position:absolute;bottom:-50px;left:-30px;
  width:180px;height:180px;border-radius:50%;
  background:radial-gradient(circle,rgba(14,78,94,0.35) 0%,transparent 65%);
  animation:blobPulse 10s ease-in-out infinite alternate-reverse;
  pointer-events:none;
}
.cm-cta-inner {
  position:relative;z-index:1;
  display:grid;gap:1.5rem;align-items:center;
  padding:2rem 1.75rem;
}
@media(min-width:640px){.cm-cta-inner{grid-template-columns:1fr auto;}}
.cm-cta-eyebrow {
  display:inline-flex;align-items:center;gap:0.45rem;
  padding:0.28rem 0.8rem;border-radius:100px;
  background:rgba(252,211,77,0.12);border:1px solid rgba(252,211,77,0.25);
  font-size:0.65rem;font-weight:700;color:rgba(252,211,77,0.9);
  letter-spacing:0.08em;text-transform:uppercase;
  margin-bottom:0.85rem;
}
.cm-cta-title {
  font-family:'Syne',sans-serif;
  font-size:1.4rem;font-weight:800;color:#fff;
  line-height:1.15;letter-spacing:-0.01em;margin-bottom:0.6rem;
}
.cm-cta-sub{font-size:0.85rem;color:rgba(255,255,255,0.58);line-height:1.65;max-width:420px;margin-bottom:1rem;}
.cm-cta-features{display:flex;flex-wrap:wrap;gap:0.5rem;}
.cm-cta-feat {
  display:inline-flex;align-items:center;gap:0.45rem;
  padding:0.38rem 0.75rem;border-radius:var(--r-sm);
  background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);
  font-size:0.73rem;font-weight:600;color:rgba(255,255,255,0.82);
}
.cm-cta-filter-preview{
  border-radius:var(--r-md);border:1px solid rgba(255,255,255,0.12);
  background:rgba(255,255,255,0.06);
  padding:0.85rem 1rem;margin-bottom:1rem;min-width:200px;
}
.cm-cta-filter-lbl{
  font-size:0.6rem;font-weight:800;letter-spacing:0.14em;
  text-transform:uppercase;color:rgba(255,255,255,0.45);margin-bottom:0.6rem;
}
.cm-cta-filter-pills{display:flex;flex-wrap:wrap;gap:0.4rem;}
.cm-cta-filter-pill {
  padding:0.22rem 0.6rem;border-radius:var(--r-sm);
  background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.15);
  font-size:0.68rem;font-weight:600;color:rgba(255,255,255,0.85);
}
.cm-cta-btn {
  display:inline-flex;align-items:center;gap:0.55rem;
  padding:0.85rem 1.5rem;border-radius:var(--r-md);
  border:none;cursor:pointer;
  background:linear-gradient(135deg,var(--amber),#f59e0b);
  color:var(--teal);font-size:0.9rem;font-weight:800;font-family:'Inter',sans-serif;
  box-shadow:0 4px 20px rgba(252,211,77,0.35);
  transition:transform 0.18s,box-shadow 0.18s;
  position:relative;overflow:hidden;
}
.cm-cta-btn::before{
  content:'';position:absolute;inset:0;
  background:linear-gradient(105deg,transparent 20%,rgba(255,255,255,0.2) 50%,transparent 80%);
  transform:translateX(-130%);transition:transform 0.5s ease;
}
.cm-cta-btn:hover::before{transform:translateX(130%);}
.cm-cta-btn:hover{transform:translateY(-2px);box-shadow:0 8px 28px rgba(252,211,77,0.45);}

/* ── Request form ── */
.cm-request {
  border-radius:var(--r-xl);border:1px solid var(--rule);
  background:var(--white);overflow:hidden;
  box-shadow:0 8px 32px rgba(14,78,94,0.10);
  animation:panelIn 0.5s cubic-bezier(0.22,1,0.36,1) both;
}
.cm-request-header {
  padding:1.75rem 1.75rem 1.5rem;
  background:linear-gradient(130deg,#091c22 0%,var(--teal) 55%,var(--teal-2) 100%);
  position:relative;overflow:hidden;
}
.cm-request-header-blob{
  position:absolute;top:-40px;right:-20px;
  width:160px;height:160px;border-radius:50%;
  background:radial-gradient(circle,rgba(252,211,77,0.18) 0%,transparent 68%);
  pointer-events:none;
  animation:blobPulse 6s ease-in-out infinite alternate;
}
.cm-req-eyebrow{
  display:inline-flex;align-items:center;gap:0.45rem;
  padding:0.28rem 0.8rem;border-radius:100px;
  background:rgba(252,211,77,0.12);border:1px solid rgba(252,211,77,0.25);
  font-size:0.65rem;font-weight:700;color:rgba(252,211,77,0.9);
  letter-spacing:0.08em;text-transform:uppercase;
  margin-bottom:0.85rem;
}
.cm-req-title{
  font-family:'Syne',sans-serif;
  font-size:1.35rem;font-weight:800;color:#fff;line-height:1.15;
  letter-spacing:-0.01em;margin-bottom:0.4rem;
}
.cm-req-sub{font-size:0.82rem;color:rgba(255,255,255,0.88);line-height:1.6;max-width:380px;}
.cm-req-back{
  position:absolute;top:1.25rem;right:1.25rem;z-index:1;
  display:inline-flex;align-items:center;gap:0.4rem;
  padding:0.42rem 0.9rem;border-radius:var(--r-sm);
  background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.2);
  color:#fff;font-size:0.75rem;font-weight:600;cursor:pointer;
  transition:background 0.15s;
}
.cm-req-back:hover{background:rgba(255,255,255,0.18);}
.cm-req-prefill{
  margin-top:1rem;padding:0.75rem 1rem;
  border-radius:var(--r-md);
  background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.12);
}
.cm-req-prefill-lbl{
  font-size:0.6rem;font-weight:800;letter-spacing:0.14em;
  text-transform:uppercase;color:rgba(255,255,255,0.45);margin-bottom:0.55rem;
}
.cm-req-prefill-pills{display:flex;flex-wrap:wrap;gap:0.4rem;}
.cm-req-prefill-pill{
  padding:0.22rem 0.6rem;border-radius:var(--r-sm);
  background:rgba(255,255,255,0.1);border:1px solid rgba(255,255,255,0.15);
  font-size:0.7rem;font-weight:600;color:rgba(255,255,255,0.88);
}

/* Form sections */
.cm-form-section{padding:1.25rem 1.5rem;border-bottom:1px solid var(--rule-2);}
.cm-form-step{display:flex;align-items:center;gap:0.65rem;margin-bottom:1rem;}
.cm-step-num{
  width:26px;height:26px;border-radius:var(--r-sm);flex-shrink:0;
  background:linear-gradient(135deg,var(--teal),var(--teal-2));
  display:flex;align-items:center;justify-content:center;
  font-size:0.7rem;font-weight:800;color:#fff;
}
.cm-step-label{font-size:0.85rem;font-weight:700;color:#0b1f25;}
.cm-form-grid{display:grid;gap:0.9rem;}
@media(min-width:560px){.cm-form-grid{grid-template-columns:1fr 1fr;}}
.cm-lbl{
  display:block;font-size:0.62rem;font-weight:800;
  letter-spacing:0.1em;text-transform:uppercase;
  color:#274a55;margin-bottom:0.4rem;
}
.cm-req-star{color:#dc2626;font-size:0.7rem;font-weight:400;text-transform:none;letter-spacing:0;}
.cm-form-input{
  width:100%;border:1.5px solid var(--rule);border-radius:var(--r-sm);
  background:var(--surface);padding:0.68rem 0.9rem;
  font-size:0.85rem;font-family:'Inter',sans-serif;color:var(--ink);
  outline:none;box-sizing:border-box;
  transition:border-color 0.2s,box-shadow 0.2s,background 0.2s;
}
.cm-form-input::placeholder{color:var(--ink-4);font-weight:300;}
.cm-form-input:focus{
  border-color:var(--teal-3);background:var(--white);
  box-shadow:0 0 0 3px rgba(14,78,94,0.1);
}
.cm-form-select{
  width:100%;border:1.5px solid var(--rule);border-radius:var(--r-sm);
  background:var(--surface);padding:0.68rem 2.2rem 0.68rem 0.9rem;
  font-size:0.85rem;font-family:'Inter',sans-serif;color:var(--ink);
  outline:none;box-sizing:border-box;appearance:none;cursor:pointer;
  transition:border-color 0.2s,box-shadow 0.2s,background 0.2s;
}
.cm-form-select:focus{border-color:var(--teal-3);background:var(--white);box-shadow:0 0 0 3px rgba(14,78,94,0.1);}
.cm-form-textarea{
  width:100%;border:1.5px solid var(--rule);border-radius:var(--r-sm);
  background:var(--surface);padding:0.68rem 0.9rem;
  font-size:0.85rem;font-family:'Inter',sans-serif;color:var(--ink);
  outline:none;box-sizing:border-box;resize:none;
  transition:border-color 0.2s,box-shadow 0.2s,background 0.2s;
}
.cm-form-textarea:focus{border-color:var(--teal-3);background:var(--white);box-shadow:0 0 0 3px rgba(14,78,94,0.1);}

/* Form footer */
.cm-form-footer{
  display:flex;flex-wrap:wrap;gap:0.75rem;
  align-items:center;justify-content:flex-end;
  padding:1rem 1.5rem;
  background:rgba(14,78,94,0.02);
}
.cm-btn-submit{
  display:inline-flex;align-items:center;gap:0.55rem;
  padding:0.78rem 1.75rem;border-radius:var(--r-md);
  border:none;cursor:pointer;
  background:linear-gradient(130deg,var(--teal),var(--teal-2));
  color:#fff;font-size:0.875rem;font-weight:700;font-family:'Inter',sans-serif;
  box-shadow:0 3px 14px rgba(14,78,94,0.25),inset 0 1px 0 rgba(255,255,255,0.07);
  transition:transform 0.18s,box-shadow 0.18s,opacity 0.18s;
  position:relative;overflow:hidden;min-width:150px;justify-content:center;
}
.cm-btn-submit::before{
  content:'';position:absolute;inset:0;
  background:linear-gradient(105deg,transparent 20%,rgba(252,211,77,0.15) 50%,transparent 80%);
  transform:translateX(-130%);transition:transform 0.55s ease;
}
.cm-btn-submit:hover::before{transform:translateX(130%);}
.cm-btn-submit:hover:not(:disabled){
  background:linear-gradient(130deg,var(--teal-2),var(--teal-3));
  box-shadow:0 6px 22px rgba(14,78,94,0.28);transform:translateY(-1px);
}
.cm-btn-submit:disabled{opacity:0.55;cursor:not-allowed;}
.cm-btn-cancel{
  padding:0.68rem 1.25rem;border-radius:var(--r-md);cursor:pointer;
  background:#fff;border:1.5px solid var(--rule);
  color:var(--ink-3);font-size:0.85rem;font-weight:600;font-family:'Inter',sans-serif;
  transition:background 0.15s;
}
.cm-btn-cancel:hover{background:var(--surface);}
.cm-btn-spinner{
  width:14px;height:14px;border-radius:50%;
  border:2px solid rgba(255,255,255,0.25);border-top-color:#fff;
  animation:spin 0.65s linear infinite;
}

/* ── Footer ── */
.cm-footer {
  background: var(--ink);
  padding: 64px 0 0;
  position: relative;
  z-index: 1;
}
.cm-footer-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 36px;
  margin-bottom: 48px;
}
@media(min-width:640px) { .cm-footer-grid { grid-template-columns: 1fr 1fr; } }
@media(min-width:960px) { .cm-footer-grid { grid-template-columns: 1.4fr 1fr 1.2fr 1.2fr 0.8fr; } }
.cm-footer-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 24px;
}
.cm-footer-heading {
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  margin: 0 0 16px;
  font-family: 'Inter', sans-serif;
}
.cm-footer-link-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.cm-footer-link {
  color: #fff;
  font-size: 13px;
  text-decoration: none;
  transition: color 0.15s;
  font-family: 'Inter', sans-serif;
}
.cm-footer-link:hover { color: var(--amber); }
.cm-footer-contact-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  font-size: 13px;
  color: #fff;
  font-family: 'Inter', sans-serif;
  line-height: 1.6;
}
.cm-footer-social-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: 1.5px solid rgba(255,255,255,0.18);
  color: #1877F2;
  transition: all 0.15s;
  text-decoration: none;
}
.cm-footer-social-btn:hover {
  color: var(--ink);
  background: #1877F2;
  border-color: #1877F2;
}
.cm-footer-bottom {
  border-top: 1px solid rgba(255,255,255,0.1);
  padding: 20px 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
}
.cm-footer-copyright {
  font-size: 12px;
  color: #fff;
  margin: 0;
  font-family: 'Inter', sans-serif;
}
.cm-footer-legal {
  display: flex;
  gap: 6px;
}
.cm-footer-legal-link {
  font-size: 12px;
  color: #fff;
  text-decoration: none;
  padding: 0 8px;
  font-family: 'Inter', sans-serif;
  transition: color 0.15s;
}
.cm-footer-legal-link:hover { color: var(--amber); }

/* Accessibility baseline: keep all readable UI copy at 16px or larger and
   use a high-contrast dark ink on light surfaces. Dark sections deliberately
   retain their light text for contrast. */
.cm-root {
  font-size:16px;
  color:#091c22;
  --ink-2:#091c22;
  --ink-3:#000000;
  --ink-4:#000000;
}
.cm-classic-filter,
.cm-classic-input,.cm-classic-select,
.cm-classic-heading,
.cm-panel-title,.cm-btn-collapse,.cm-btn-clear,
.cm-tag,.cm-section-lbl,.cm-input,.cm-select,.cm-chip,
.cm-filter-section-title,.cm-maid-name,.cm-maid-ref,.cm-maid-meta,
.cm-gate-title,.cm-gate-sub,.cm-state-title,.cm-state-sub,
.cm-step-label,.cm-form-label,.cm-form-input,.cm-form-select,.cm-form-textarea {
  font-size:16px;
}
.cm-classic-filter,.cm-classic-input,.cm-classic-select,
.cm-classic-heading,.cm-panel-title,.cm-btn-collapse,.cm-btn-clear,
.cm-tag,.cm-section-lbl,.cm-input,.cm-select,.cm-chip,
.cm-filter-section-title,.cm-maid-name,.cm-maid-ref,.cm-maid-meta,
.cm-gate-title,.cm-gate-sub,.cm-state-title,.cm-state-sub,
.cm-step-label,.cm-form-label,.cm-form-input,.cm-form-select,.cm-form-textarea {
  color:#091c22;
}
.cm-root p,.cm-root button,.cm-root input,.cm-root select,.cm-root textarea,
.cm-hero-eyebrow,.cm-hero-sub,.cm-hero-step,.cm-trust-val,.cm-trust-lbl,
.cm-count-badge,.cm-maid-badge,.cm-maid-status,.cm-cta-eyebrow,.cm-cta-sub,
.cm-cta-feat,.cm-cta-filter-lbl,.cm-cta-filter-pill,.cm-req-eyebrow,
.cm-req-sub,.cm-req-back,.cm-req-filter-lbl,.cm-req-filter-pill,
.cm-step-num,.cm-req-star,.cm-footer-copyright,.cm-footer-legal-link {
  font-size:16px !important;
}
`,x=({label:a,checked:s,onChange:n,variant:m="teal"})=>{const c=m==="amber"?"cm-chip-on-amber":m==="blue"?"cm-chip-on-blue":"cm-chip-on";return e.jsxs("button",{type:"button",onClick:n,className:`cm-chip ${s?c:""}`,children:[s&&e.jsx(G,{size:10,style:{flexShrink:0}}),a]})},we=({label:a,onRemove:s})=>e.jsxs("span",{className:"cm-tag",children:[a,e.jsx("button",{type:"button",className:"cm-tag-x",onClick:s,"aria-label":`Remove ${a}`,children:e.jsx(z,{size:9})})]}),k=({title:a,children:s,count:n,defaultOpen:m=!1,icon:c})=>{const[g,j]=p.useState(m||!!n&&n>0);return e.jsxs("div",{className:"cm-accordion",children:[e.jsxs("button",{type:"button",className:"cm-accordion-btn",onClick:()=>j(t=>!t),children:[e.jsxs("span",{className:"cm-accordion-title",children:[c&&e.jsx("span",{style:{color:N.teal3},children:c}),a,!!n&&n>0&&e.jsx("span",{className:"cm-count-badge",children:n})]}),e.jsx(D,{size:13,style:{color:"var(--ink-4)",flexShrink:0,transform:g?"rotate(180deg)":"none",transition:"transform 0.2s"}})]}),g&&e.jsx("div",{className:"cm-accordion-body",children:s})]})},ke=({draft:a,set:s,toggle:n,chooseNoPreference:m,onSearch:c,onClear:g})=>{const j=[["Nationality",[["natFilipino","Filipino"],["natIndonesian","Indonesian"],["natMyanmar","Myanmar"],["natIndian","Indian"],["natSriLankan","Sri Lankan"],["natCambodian","Cambodian"],["natBangladeshi","Bangladeshi"],["natOthers","Others"]],"natNoPreference"],["Working Experience",[["expHomeCountry","Home Country"],["expSingapore","Singapore"],["expMalaysia","Malaysia"],["expHongKong","Hong Kong"],["expTaiwan","Taiwan"],["expMiddleEast","Middle East"],["expOtherCountries","Other Countries"]],"expNoPreference"],["Duty",[["dutyCareInfant","Care for Infant"],["dutyCareYoungChildren","Care for Young Children"],["dutyCareElderlyDisabled","Care for Elderly/Disabled"],["dutyCooking","Cooking"],["dutyGeneralHousekeeping","General Housekeeping"]],"dutyNoPreference"],["Language",[["langEnglish","English"],["langMandarin","Mandarin/Chinese-Dialect"],["langBahasaIndonesia","Bahasa Indonesia/Malaysia"],["langHindi","Hindi"],["langTamil","Tamil"]],"langNoPreference"],["Education",[["eduCollege","College"],["eduHighSchool","High School"],["eduSecondary","Secondary"],["eduPrimary","Primary"]],"eduNoPreference"],["Religion",[["relFreeThinker","Free Thinker"],["relChristian","Christian"],["relCatholic","Catholic"],["relBuddhist","Buddhist"],["relMuslim","Muslim"],["relHindu","Hindu"],["relSikh","Sikh"],["relOthers","Others"]],"relNoPreference"]];return e.jsx("div",{className:"cm-panel",children:e.jsxs("div",{className:"cm-classic-filter",children:[e.jsxs("div",{className:"cm-classic-head",children:[e.jsxs("div",{children:[e.jsx("h2",{className:"cm-classic-title",children:"Search Maid Profiles"}),e.jsx("p",{className:"cm-classic-subtitle",children:"Select one or more preferences to narrow your results."})]}),e.jsx("div",{style:{display:"flex",alignItems:"center",gap:8,flexShrink:0,flexWrap:"wrap",justifyContent:"flex-end"},children:e.jsxs("button",{type:"button",className:"cm-classic-search cm-3d-search-button",onClick:c,children:[e.jsx(F,{size:14}),"Search Maids"]})})]}),e.jsxs("div",{className:"cm-classic-body",children:[e.jsxs("div",{className:"cm-classic-row",children:[e.jsx("label",{className:"cm-classic-label",htmlFor:"maid-keywords",children:"Keywords"}),e.jsx("input",{id:"maid-keywords",className:"cm-classic-input",placeholder:"Enter search keywords such as: Filipino maid, baby sitter, etc.",value:a.keyword,onChange:t=>s("keyword",t.target.value),onKeyDown:t=>t.key==="Enter"&&c()})]}),e.jsxs("div",{className:"cm-classic-row",children:[e.jsx("label",{className:"cm-classic-label",htmlFor:"biodata-created",children:"Bio-data Created within"}),e.jsx("select",{id:"biodata-created",className:"cm-classic-select",value:a.biodataCreatedWithin,onChange:t=>s("biodataCreatedWithin",t.target.value),children:["No Preference","Last 3 days","Last 7 days","Last 15 days"].map(t=>e.jsx("option",{children:t},t))})]}),e.jsxs("div",{className:"cm-classic-row",children:[e.jsx("span",{className:"cm-classic-label",children:"Maid Type"}),e.jsx("div",{className:"cm-classic-radio-row",children:["New Maid","Transfer Maid","Ex-Singapore Maid"].map(t=>e.jsxs("label",{className:"cm-classic-option",children:[e.jsx("input",{type:"radio",name:"maid-type",checked:a.maidType===t,onChange:()=>s("maidType",t)}),t]},t))})]}),e.jsx("div",{className:"cm-classic-check-row cm-classic-quick",children:[["willingOffDays","Willing to work on off-days"],["hasChildren","Has Children"],["withVideo","With Video"]].map(([t,b])=>e.jsxs("label",{className:"cm-classic-option",children:[e.jsx("input",{type:"checkbox",checked:!!a[t],onChange:()=>n(t)}),b]},t))}),e.jsx("div",{className:"cm-classic-grid",children:j.map(([t,b,v])=>e.jsxs("section",{className:"cm-classic-group",children:[e.jsx("h3",{className:"cm-classic-heading",children:t}),e.jsxs("div",{className:"cm-classic-options",children:[b.map(([w,C])=>e.jsxs("label",{className:"cm-classic-option",children:[e.jsx("input",{type:"checkbox",checked:!!a[w],onChange:()=>n(w)}),C]},w)),e.jsxs("label",{className:"cm-classic-option",children:[e.jsx("input",{type:"checkbox",checked:!!a[v],onChange:()=>m(v,b.map(([w])=>w))}),"No Preference"]})]})]},t))}),e.jsxs("div",{className:"cm-classic-actions",children:[e.jsx("button",{type:"button",className:"cm-classic-search cm-3d-search-button",onClick:c,children:"Search Maids"}),e.jsx("button",{type:"button",className:"cm-classic-clear",onClick:g,children:"Clear"})]})]})]})})},Le=({resultsPath:a="/client/maids/search",loginPath:s="/employer-login",embedded:n=!1})=>{const m=_(),[c,g]=J(),j=p.useMemo(()=>A(c)??I,[c]),[t,b]=p.useState(j),[v,w]=p.useState(!0),C=a==="/search-maids/results";p.useEffect(()=>{if(c.get("intent")!=="request")return;const r=c.get("filters");m(r?`/client/requests?filters=${encodeURIComponent(r)}`:"/client/requests",{replace:!0})},[m,c]),p.useEffect(()=>{const r=A(c);r&&b(r)},[c]);const h=p.useMemo(()=>{let r=0;t.keyword.trim()&&r++,t.maidType&&r++,t.biodataCreatedWithin!=="No Preference"&&r++;for(const i of Object.keys(W))t[i]===!0&&r++;return r},[t]),P=p.useMemo(()=>{const r=[];t.keyword.trim()&&r.push({key:"keyword",label:`"${t.keyword.trim()}"`}),t.maidType&&r.push({key:"maidType",label:`Type: ${t.maidType}`}),t.biodataCreatedWithin!=="No Preference"&&r.push({key:"biodataCreatedWithin",label:`Within: ${t.biodataCreatedWithin}`});for(const[i,u]of Object.entries(W))t[i]===!0&&r.push({key:i,label:u});return r},[t]),o=p.useMemo(()=>V(t),[t]),l=(r,i)=>b(u=>({...u,[r]:i})),d=r=>b(i=>{const u=!i[r],S=R.find(M=>M.specifics.includes(r));if(!S)return{...i,[r]:u};const q={...i,[r]:u,[S.noPreference]:!1};return S.specifics.every(M=>M===r?!u:!i[M])&&(q[S.noPreference]=!0),q}),y=(r,i)=>b(u=>i.reduce((S,q)=>({...S,[q]:!1}),{...u,[r]:!0})),f=r=>r.filter(i=>t[i]===!0).length,U=r=>{if(r==="keyword"){l("keyword","");return}if(r==="maidType"){l("maidType","");return}if(r==="biodataCreatedWithin"){l("biodataCreatedWithin","No Preference");return}if(R.find(u=>u.specifics.includes(r))){d(r);return}l(r,!1)},H=()=>{b(I),g(new URLSearchParams([["filters",JSON.stringify(I)]]),{replace:!0})},T=()=>{const r=ye(t);m(`${a}?${r.toString()}`)},L=()=>m(`/client/requests?filters=${encodeURIComponent(JSON.stringify(t))}`);return e.jsxs(e.Fragment,{children:[!n&&e.jsx(ae,{}),e.jsxs("div",{className:"cm-root",children:[e.jsx("style",{children:ve}),e.jsx("div",{className:"cm-orb cm-orb-1"}),e.jsx("div",{className:"cm-orb cm-orb-2"}),e.jsx("div",{className:"cm-shimmer-bar"}),e.jsxs("div",{className:"cm-hero",children:[e.jsx("div",{className:"cm-hero-blob-1"}),e.jsx("div",{className:"cm-hero-blob-2"}),e.jsx("div",{className:"cm-hero-blob-3"}),e.jsxs("div",{className:"cm-hero-inner",children:[e.jsxs("div",{children:[e.jsxs("div",{className:"cm-hero-eyebrow",children:[e.jsx(te,{size:11,fill:N.amber,color:N.amber}),"Verified Domestic Helper Profiles"]}),e.jsxs("h1",{className:"cm-hero-title",children:["Find Your Perfect",e.jsx("br",{}),e.jsx("span",{className:"cm-hero-accent",children:"Domestic Helper"})]}),e.jsx("p",{className:"cm-hero-sub",children:"Browse verified profiles with advanced filters, or let our expert team personally shortlist the best candidates for your household."}),e.jsx("div",{className:"cm-hero-steps",children:[{n:"1",l:"Set Filters"},{n:"2",l:"Browse Profiles"},{n:"3",l:"Request Help"}].map(({n:r,l:i})=>e.jsxs("span",{className:"cm-hero-step",children:[e.jsx("span",{className:"cm-hero-step-num",children:r}),i]},r))})]}),e.jsx("div",{className:"cm-trust-pills",children:[{icon:e.jsx(ce,{size:15,color:N.amber}),val:"Verified",lbl:"All profiles checked"},{icon:e.jsx(ie,{size:15,color:N.amber}),val:"Fast",lbl:"Quick agency response"},{icon:e.jsx(Y,{size:15,color:N.amber}),val:"Trusted",lbl:"By families in SG"}].map(r=>e.jsxs("div",{className:"cm-trust-pill",children:[e.jsx("div",{className:"cm-trust-icon",children:r.icon}),e.jsxs("div",{children:[e.jsx("div",{className:"cm-trust-val",children:r.val}),e.jsx("div",{className:"cm-trust-lbl",children:r.lbl})]})]},r.lbl))})]})]}),e.jsxs("div",{className:"cm-content",children:[e.jsx(ke,{draft:t,set:l,toggle:d,chooseNoPreference:y,onSearch:()=>void T(),onClear:H}),e.jsxs("div",{className:"cm-panel",children:[e.jsxs("div",{className:"cm-panel-header",children:[e.jsxs("div",{className:"cm-panel-title",children:[e.jsx("div",{className:"cm-panel-icon",children:e.jsx(de,{size:14,color:"#fff"})}),"Search Filters",h>0&&e.jsx("span",{className:"cm-count-badge",children:h})]}),e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:"0.5rem"},children:[h>0&&e.jsxs("button",{type:"button",className:"cm-btn-clear",onClick:H,style:{padding:"0.38rem 0.75rem",fontSize:"0.75rem",marginLeft:0},children:[e.jsx(z,{size:11})," Clear all"]}),e.jsxs("button",{type:"button",className:"cm-btn-collapse",onClick:()=>w(r=>!r),children:[e.jsx(D,{size:12,style:{transform:v?"rotate(180deg)":"none",transition:"transform 0.2s"}}),v?"Collapse":"Expand"]})]})]}),P.length>0&&e.jsx("div",{className:"cm-tags-row",children:P.map(({key:r,label:i})=>e.jsx(we,{label:i,onRemove:()=>U(r)},`${r}-${i}`))}),v&&e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"cm-primary-grid",children:[e.jsxs("div",{children:[e.jsx("p",{className:"cm-section-lbl",children:"Keyword Search"}),e.jsxs("div",{className:"cm-field",children:[e.jsx("span",{className:"cm-field-icon",children:e.jsx(F,{size:14})}),e.jsx("input",{className:"cm-input",placeholder:"Name, ref code, nationality…",value:t.keyword,onChange:r=>l("keyword",r.target.value),onKeyDown:r=>r.key==="Enter"&&void T()}),t.keyword&&e.jsx("button",{type:"button",className:"cm-input-clear",onClick:()=>l("keyword",""),children:e.jsx(z,{size:12})})]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"cm-section-lbl",children:"Profile Created Within"}),e.jsxs("div",{className:"cm-field",children:[e.jsx("select",{className:"cm-select",value:t.biodataCreatedWithin,onChange:r=>l("biodataCreatedWithin",r.target.value),children:["No Preference","1 week","2 weeks","1 month","3 months","6 months","1 year"].map(r=>e.jsx("option",{children:r},r))}),e.jsx("span",{className:"cm-select-arrow",children:e.jsx(D,{size:14})})]})]}),e.jsxs("div",{children:[e.jsx("p",{className:"cm-section-lbl",children:"Maid Type"}),e.jsx("div",{style:{display:"flex",flexWrap:"wrap",gap:"0.4rem",marginTop:"0.35rem"},children:["New Maid","Transfer Maid","Ex-Singapore Maid"].map(r=>e.jsx(x,{label:r,checked:t.maidType===r,onChange:()=>l("maidType",t.maidType===r?"":r),variant:r==="New Maid"?"teal":r==="Transfer Maid"?"blue":"amber"},r))})]}),e.jsxs("div",{children:[e.jsx("p",{className:"cm-section-lbl",children:"Quick Filters"}),e.jsx("div",{style:{display:"flex",flexWrap:"wrap",gap:"0.4rem",marginTop:"0.35rem"},children:[["willingOffDays","🌟 Off-days OK"],["hasChildren","👶 Has Children"],["withVideo","🎥 Has Video"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))})]})]}),e.jsxs("div",{className:"cm-detail-grid",children:[e.jsx("p",{className:"cm-section-lbl",style:{gridColumn:"1/-1"},children:"Detailed Preferences"}),e.jsx(k,{title:"Nationality",defaultOpen:!0,count:f(["natFilipino","natIndonesian","natMyanmar","natIndian","natSriLankan","natCambodian","natBangladeshi","natOthers"]),icon:e.jsx(me,{size:12}),children:[["natFilipino","Filipino"],["natIndonesian","Indonesian"],["natMyanmar","Myanmar"],["natIndian","Indian"],["natSriLankan","Sri Lankan"],["natCambodian","Cambodian"],["natBangladeshi","Bangladeshi"],["natOthers","Others"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))}),e.jsx(k,{title:"Work Experience",defaultOpen:!0,count:f(["expHomeCountry","expSingapore","expMalaysia","expHongKong","expTaiwan","expMiddleEast","expOtherCountries"]),icon:e.jsx(ne,{size:12}),children:[["expHomeCountry","Home Country"],["expSingapore","Singapore"],["expMalaysia","Malaysia"],["expHongKong","Hong Kong"],["expTaiwan","Taiwan"],["expMiddleEast","Middle East"],["expOtherCountries","Others"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))}),e.jsx(k,{title:"Duties",defaultOpen:!0,count:f(["dutyCareInfant","dutyCareYoungChildren","dutyCareElderlyDisabled","dutyCooking","dutyGeneralHousekeeping"]),icon:e.jsx(Y,{size:12}),children:[["dutyCareInfant","Infant Care"],["dutyCareYoungChildren","Young Children"],["dutyCareElderlyDisabled","Elderly / Disabled"],["dutyCooking","Cooking"],["dutyGeneralHousekeeping","Housekeeping"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))}),e.jsx(k,{title:"Language",count:f(["langEnglish","langMandarin","langBahasaIndonesia","langHindi","langTamil"]),children:[["langEnglish","English"],["langMandarin","Mandarin"],["langBahasaIndonesia","Bahasa / Malay"],["langHindi","Hindi"],["langTamil","Tamil"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))}),e.jsx(k,{title:"Age Group",count:f(["age21to25","age26to30","age31to35","age36to40","age41above"]),children:[["age21to25","21–25"],["age26to30","26–30"],["age31to35","31–35"],["age36to40","36–40"],["age41above","41+"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))}),e.jsx(k,{title:"Marital Status",count:f(["marSingle","marMarried","marWidowed","marDivorced","marSeparated"]),children:[["marSingle","Single"],["marMarried","Married"],["marWidowed","Widowed"],["marDivorced","Divorced"],["marSeparated","Separated"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))}),e.jsx(k,{title:"Education",count:f(["eduCollege","eduHighSchool","eduSecondary","eduPrimary"]),icon:e.jsx(pe,{size:12}),children:[["eduCollege","College / Degree"],["eduHighSchool","High School"],["eduSecondary","Secondary"],["eduPrimary","Primary Level"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))}),e.jsx(k,{title:"Height",count:f(["height150below","height151to155","height156to160","height161above"]),children:[["height150below","≤150 cm"],["height151to155","151–155 cm"],["height156to160","156–160 cm"],["height161above","161+ cm"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))}),e.jsx(k,{title:"Religion",count:f(["relFreeThinker","relChristian","relCatholic","relBuddhist","relMuslim","relHindu","relSikh","relOthers"]),children:[["relFreeThinker","Free Thinker"],["relChristian","Christian"],["relCatholic","Catholic"],["relBuddhist","Buddhist"],["relMuslim","Muslim"],["relHindu","Hindu"],["relSikh","Sikh"],["relOthers","Others"]].map(([r,i])=>e.jsx(x,{label:i,checked:!!t[r],onChange:()=>d(r)},r))})]}),e.jsxs("div",{className:"cm-action-row",children:[e.jsxs("button",{type:"button",className:"cm-btn-search",onClick:()=>void T(),children:[e.jsx(F,{size:14}),"Search Maids",h>0&&e.jsx("span",{style:{padding:"0.1rem 0.45rem",borderRadius:5,background:"rgba(255,255,255,0.18)",fontSize:"0.7rem",fontWeight:800},children:h})]}),!C&&e.jsxs("button",{type:"button",className:"cm-btn-request",onClick:L,children:[e.jsx(E,{size:14,style:{color:N.amber}})," Request Agency Help"]}),h>0&&e.jsxs("button",{type:"button",className:"cm-btn-clear",onClick:H,children:[e.jsx(z,{size:11})," Clear"]})]})]})]}),!n&&!C&&e.jsxs("div",{className:"cm-cta",children:[e.jsx("div",{className:"cm-cta-blob-1"}),e.jsx("div",{className:"cm-cta-blob-2"}),e.jsxs("div",{className:"cm-cta-inner",children:[e.jsxs("div",{children:[e.jsxs("div",{className:"cm-cta-eyebrow",children:[e.jsx(E,{size:10})," Prefer a personal touch?"]}),e.jsx("h2",{className:"cm-cta-title",children:"Let the agency shortlist for you."}),e.jsx("p",{className:"cm-cta-sub",children:"Send your requirements and get curated candidate suggestions from our team."}),e.jsx("div",{className:"cm-cta-features",children:["Free service","Expert matching","Personal support"].map(r=>e.jsxs("span",{className:"cm-cta-feat",children:[e.jsx(G,{size:11,style:{color:"rgba(252,211,77,0.7)"}}),r]},r))})]}),e.jsxs("div",{children:[o.length>0&&e.jsxs("div",{className:"cm-cta-filter-preview",children:[e.jsx("p",{className:"cm-cta-filter-lbl",children:"Your current filters"}),e.jsx("div",{className:"cm-cta-filter-pills",children:o.slice(0,4).map(r=>e.jsx("span",{className:"cm-cta-filter-pill",children:r},r))})]}),e.jsxs("button",{type:"button",className:"cm-cta-btn",onClick:L,children:["Continue to Requests ",e.jsx(oe,{size:15})]})]})]})]})]}),!n&&e.jsx(se,{})]})]})};export{ve as GLOBAL_CSS,Be as RequestForm,Le as default,I as defaultFilters};
