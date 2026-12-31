import{r as a,j as e}from"./react-vendor-GT99tIwz.js";import{c as T,i as W,ai as B,U as D,h as H,Q as M,S as P,o as z,z as A,bE as L,y as Y,v as O}from"./index-BaBFcONH.js";import{P as X}from"./phone-input-QiIXelv9.js";import{I as k}from"./inbox-035Ur7QY.js";import{Z as I}from"./zap-DNDRV8dH.js";import{C as N}from"./circle-check-8CCPbrhb.js";import{A as _}from"./arrow-left-CfZP7-AV.js";import{L as $}from"./loader-circle-C_uyWScz.js";import"./query-_pkXeNo7.js";import"./router-D5dd3fo2.js";import"./supabase-BkBBw7Nv.js";import"./index-D1CjpAgF.js";import"./index-C07zFVBG.js";import"./chevron-down-C1NnmrV9.js";/**
 * @license lucide-react v0.462.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const K=T("CalendarClock",[["path",{d:"M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5",key:"1osxxc"}],["path",{d:"M16 2v4",key:"4m81vk"}],["path",{d:"M8 2v4",key:"1cmpym"}],["path",{d:"M3 10h5",key:"r794hk"}],["path",{d:"M17.5 17.5 16 16.3V14",key:"akvzfd"}],["circle",{cx:"16",cy:"16",r:"6",key:"qoo3c4"}]]),Q=`
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');

  .enq-root * { box-sizing: border-box; }
  .enq-root { width: 100%; min-width: 0; font-family: 'Inter', sans-serif; color: #000; }
  .enq-root main,
  .enq-root main > div { width: 100%; min-width: 0; }

  /* Keep hierarchy from the component styles, while using readable form text. */
  .enq-root main p { color: #000; }
  .enq-root main label,
  .enq-root main input,
  .enq-root main textarea,
  .enq-root main select { font-size: 16px !important; color: #000 !important; }
  .enq-root main button { color: #000 !important; }
  .enq-input::placeholder { color: #374151 !important; }
  .enq-root .enq-submit-btn,
  .enq-root .enq-submit-btn * { color: #fff !important; }
  .enq-root .enq-submit-btn .enq-free-badge { color: #000 !important; }

  @keyframes enq-fadeUp {
    from { opacity: 0; transform: translateY(22px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes enq-fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes enq-shimmer {
    0%   { background-position: -200% center; }
    100% { background-position: 200% center; }
  }
  @keyframes enq-pulse-dot {
    0%, 100% { transform: scale(1); opacity: 1; }
    50%       { transform: scale(1.4); opacity: 0.7; }
  }
  @keyframes enq-spin-slow {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes enq-bounce-in {
    0%   { transform: scale(0.7); opacity: 0; }
    60%  { transform: scale(1.08); opacity: 1; }
    100% { transform: scale(1); }
  }
  @keyframes enq-check-draw {
    from { stroke-dashoffset: 60; }
    to   { stroke-dashoffset: 0; }
  }
  @keyframes enq-slide-right {
    from { transform: translateX(-8px); opacity: 0; }
    to   { transform: translateX(0); opacity: 1; }
  }

  .enq-fade-up   { animation: enq-fadeUp 0.55s cubic-bezier(.22,.68,0,1.2) both; }
  .enq-fade-in   { animation: enq-fadeIn 0.4s ease both; }
  .enq-bounce-in { animation: enq-bounce-in 0.6s cubic-bezier(.22,.68,0,1.2) both; }

  .enq-delay-1 { animation-delay: 0.08s; }
  .enq-delay-2 { animation-delay: 0.16s; }
  .enq-delay-3 { animation-delay: 0.24s; }
  .enq-delay-4 { animation-delay: 0.32s; }
  .enq-delay-5 { animation-delay: 0.40s; }
  .enq-delay-6 { animation-delay: 0.48s; }
  .enq-delay-7 { animation-delay: 0.56s; }

  .enq-shimmer-text {
    background: linear-gradient(90deg, #FCD34D 0%, #fff8d6 40%, #FCD34D 60%, #f59e0b 100%);
    background-size: 200% auto;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
    animation: enq-shimmer 3s linear infinite;
  }

  .enq-topic-btn {
    transition: all 0.18s cubic-bezier(.22,.68,0,1.2);
    cursor: pointer;
    background: none;
    border: none;
    padding: 0;
    width: 100%;
    text-align: left;
  }
  .enq-topic-btn:hover .enq-topic-inner {
    transform: translateX(4px);
    border-color: #FCD34D;
    background: #fffbeb;
    box-shadow: 0 4px 16px rgba(252,211,77,0.18);
  }
  .enq-topic-btn.active .enq-topic-inner {
    border-color: #FCD34D;
    background: linear-gradient(135deg, #fffbeb 0%, #fef9c3 100%);
    box-shadow: 0 4px 20px rgba(252,211,77,0.25);
  }
  .enq-topic-inner {
    display: flex;
    align-items: center;
    gap: 12px;
    border: 1.5px solid #e5e7eb;
    border-radius: 14px;
    padding: 12px 14px;
    transition: all 0.18s cubic-bezier(.22,.68,0,1.2);
  }

  .enq-input {
    width: 100%;
    border: 1.5px solid #d1d5db;
    border-radius: 14px;
    background: #fff;
    padding: 12px 16px;
    font-size: 14px;
    color: #111827;
    outline: none;
    transition: border-color 0.15s, box-shadow 0.15s;
    font-family: 'Inter', sans-serif;
  }
  .enq-input:focus {
    border-color: #0E4E5E;
    box-shadow: 0 0 0 4px rgba(14,78,94,0.10);
  }
  .enq-input::placeholder { color: #6b7280; }

  .enq-submit-btn {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: #0E4E5E;
    color: #fff;
    border: none;
    border-radius: 14px;
    padding: 13px 24px;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
    position: relative;
    overflow: hidden;
    transition: background 0.15s, transform 0.12s, box-shadow 0.15s;
    font-family: 'Inter', sans-serif;
  }
  .enq-submit-btn:hover:not(:disabled) {
    background: #0a3845;
    transform: translateY(-1px);
    box-shadow: 0 8px 24px rgba(14,78,94,0.30);
  }
  .enq-submit-btn:active:not(:disabled) { transform: translateY(0); }
  .enq-submit-btn::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.12) 50%, transparent 100%);
    transform: translateX(-100%);
    transition: transform 0.4s;
  }
  .enq-submit-btn:hover::after { transform: translateX(100%); }
  .enq-submit-btn:disabled { opacity: 0.65; cursor: not-allowed; transform: none; }

  .enq-step-card {
    transition: transform 0.2s cubic-bezier(.22,.68,0,1.2), box-shadow 0.2s;
  }
  .enq-step-card:hover { transform: translateY(-4px); box-shadow: 0 12px 32px rgba(14,78,94,0.12); }

  .enq-card-form { transition: box-shadow 0.2s; }
  .enq-card-form:hover { box-shadow: 0 12px 40px rgba(14,78,94,0.10); }

  .enq-pulse-dot {
    display: inline-block;
    width: 8px; height: 8px;
    border-radius: 50%;
    background: #FCD34D;
    animation: enq-pulse-dot 1.6s ease-in-out infinite;
    flex-shrink: 0;
  }

  .enq-hero-slash {
    position: absolute;
    top: -30px; right: -20px;
    width: 180px; height: 180px;
    background: linear-gradient(135deg, #FCD34D22, #FCD34D44);
    border-radius: 40px;
    transform: rotate(20deg);
    pointer-events: none;
  }

  /* ── Responsive: Steps grid ── */
  .enq-steps-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 18px;
  }

  /* ── Responsive: Main content grid ── */
  .enq-main-grid {
    display: grid;
    grid-template-columns: 310px minmax(0, 1fr);
    gap: 20px;
    align-items: start;
  }
  .enq-main-grid > * { min-width: 0; }

  /* ── Responsive: Name/Email row ── */
  .enq-name-email-grid {
    display: grid;
    gap: 16px;
    grid-template-columns: 1fr 1fr;
  }

  /* ── Responsive: Submit row ── */
  .enq-submit-row {
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
  }

  /* ── Hero padding ── */
  .enq-hero {
    padding: 36px 38px 34px;
    margin-bottom: 22px;
  }

  /* ── Confirmation ── */
  .enq-confirm-wrap {
    max-width: 600px;
    margin: 0 auto;
  }

  /* Tablet: ≤ 1024px */
  @media (max-width: 1024px) {
    .enq-main-grid {
      grid-template-columns: 285px minmax(0, 1fr);
      gap: 16px;
    }
    .enq-steps-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  /* Mobile-landscape / small tablet: ≤ 768px */
  @media (max-width: 768px) {
    .enq-main-grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .enq-main-grid > * {
      width: 100%;
      min-width: 0;
    }
    .enq-main-grid .enq-card-form,
    .enq-main-grid .enq-tips-card {
      max-width: 100%;
    }
    .enq-hero {
      padding: 28px 24px 26px;
      margin-bottom: 18px;
    }
    .enq-steps-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 16px;
    }
  }

  /* Mobile: ≤ 480px */
  @media (max-width: 480px) {
    .enq-hero {
      padding: 24px 18px 22px;
    }
    .enq-steps-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 16px;
    }
    .enq-name-email-grid {
      grid-template-columns: 1fr;
    }
    .enq-submit-row {
      flex-direction: column;
      align-items: flex-start;
    }
    .enq-submit-btn {
      width: 100%;
      justify-content: center;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .enq-fade-up, .enq-fade-in, .enq-bounce-in { animation: none; }
    .enq-shimmer-text { animation: none; -webkit-text-fill-color: #FCD34D; }
    .enq-pulse-dot { animation: none; }
    .enq-submit-btn::after { display: none; }
  }

  /* ── Footer responsive grid ── */
  @media (max-width: 900px) {
    .enq-footer-grid { grid-template-columns: 1fr 1fr !important; gap: 28px !important; }
  }
  @media (max-width: 520px) {
    .enq-footer-grid { grid-template-columns: 1fr !important; }
  }
`,C=[{label:"Hire a Full-Time Maid",icon:"🏠",desc:"Live-in or live-out domestic helper",prefill:"I'm looking for a full-time maid. I prefer [live-in / live-out]. My household has [number] people and I need help with [cleaning / cooking / laundry / etc.]. My preferred start date is [date] and my budget is around [amount] per month."},{label:"Part-Time Cleaning",icon:"🧹",desc:"Regular or one-off deep cleans",prefill:"I'm interested in part-time cleaning services. I need [regular weekly/bi-weekly or a one-off deep clean] for my [apartment / house] in [area]. Preferred schedule: [days/times]. Budget: [range]."},{label:"Elderly Care",icon:"❤️",desc:"Companion or caretaker support",prefill:"I'm looking for elderly care support for my [family member]. They need [companionship / personal care / medical assistance]. Preferred hours: [full-time / part-time / live-in]. Start date: [date]."},{label:"Nanny / Babysitter",icon:"👶",desc:"Childcare at home",prefill:"I need a [nanny / babysitter] for my child/children aged [ages]. Hours needed: [full-time / part-time, days and times]. Key requirements: [languages, activities, experience with infants, etc.]. Start date: [date]."},{label:"Cook / Chef",icon:"🍳",desc:"Meal prep or full-time cook",prefill:"I'm looking for a [cook / personal chef] to [prepare daily meals / meal prep weekly / cook for events]. Cuisine preferences: [local / international / dietary requirements]. Hours: [full-time / part-time]. Start date: [date]."}],G=[{icon:k,label:"Send your enquiry",num:"01"},{icon:D,label:"Agency team reviews",num:"02"},{icon:I,label:"Inbox updated live",num:"03"},{icon:H,label:"Agency contacts you",num:"04"}];function V({onReset:m}){return e.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"60px 24px 80px",textAlign:"center"},className:"enq-fade-in",children:[e.jsxs("div",{className:"enq-bounce-in",style:{marginBottom:32,position:"relative"},children:[e.jsx("div",{style:{width:112,height:112,borderRadius:"50%",background:"linear-gradient(135deg, #0E4E5E 0%, #1a6b80 100%)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 16px 48px rgba(14,78,94,0.30)"},children:e.jsx(N,{style:{width:52,height:52,color:"#FCD34D"}})}),e.jsx("div",{style:{position:"absolute",top:-4,right:-4,width:32,height:32,borderRadius:"50%",background:"#FCD34D",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 12px rgba(252,211,77,0.50)"},children:e.jsx(Y,{style:{width:16,height:16,color:"#0E4E5E"}})})]}),e.jsx("h2",{className:"enq-fade-up enq-delay-1",style:{fontSize:"clamp(26px, 6vw, 36px)",fontWeight:900,color:"#0E4E5E",marginBottom:12,letterSpacing:"-0.03em"},children:"Enquiry Received!"}),e.jsx("p",{className:"enq-fade-up enq-delay-2",style:{color:"#6b7280",maxWidth:420,marginBottom:40,lineHeight:1.7,fontSize:15},children:"Your message has been sent to the agency team. They'll review it and follow up with you shortly."}),e.jsxs("div",{className:"enq-fade-up enq-delay-3",style:{width:"100%",maxWidth:480,borderRadius:20,border:"1.5px solid #e5e7eb",background:"#fff",padding:"24px 28px",marginBottom:28,textAlign:"left",boxShadow:"0 4px 24px rgba(14,78,94,0.07)"},children:[e.jsx("p",{style:{fontSize:10,fontWeight:800,textTransform:"uppercase",letterSpacing:"0.12em",color:"#6b7280",marginBottom:20},children:"What happens next"}),e.jsx("div",{style:{display:"flex",flexDirection:"column",gap:16},children:[{icon:k,color:"#0E4E5E",bg:"rgba(14,78,94,0.08)",text:"Enquiry is now in the agency inbox"},{icon:D,color:"#0E4E5E",bg:"rgba(14,78,94,0.08)",text:"Admin or agency team will review it"},{icon:K,color:"#d97706",bg:"rgba(252,211,77,0.20)",text:"Expect a reply within 1–2 business hours"},{icon:z,color:"#0E4E5E",bg:"rgba(14,78,94,0.08)",text:"Check your phone or email for follow-up"}].map(({icon:t,color:r,bg:d,text:h},c)=>e.jsxs("div",{className:`enq-fade-up enq-delay-${c+3}`,style:{display:"flex",alignItems:"center",gap:14},children:[e.jsx("div",{style:{width:40,height:40,borderRadius:12,background:d,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:e.jsx(t,{style:{width:18,height:18,color:r}})}),e.jsx("p",{style:{fontSize:14,fontWeight:600,color:"#374151"},children:h})]},c))})]}),e.jsxs("div",{className:"enq-fade-up enq-delay-5",style:{display:"inline-flex",alignItems:"center",gap:8,borderRadius:999,background:"linear-gradient(135deg, #0E4E5E, #1a6b80)",padding:"10px 20px",marginBottom:32},children:[e.jsx("span",{className:"enq-pulse-dot"}),e.jsxs("p",{style:{fontSize:13,fontWeight:600,color:"#FFFFFF"},children:["Typical response: ",e.jsx("span",{style:{fontWeight:900},children:"1–2 business hours"})]})]}),e.jsxs("button",{type:"button",onClick:m,className:"enq-fade-up enq-delay-6",style:{display:"inline-flex",alignItems:"center",gap:8,borderRadius:14,border:"1.5px solid #d1d5db",background:"#fff",padding:"11px 22px",fontSize:14,fontWeight:700,color:"#374151",cursor:"pointer",transition:"all 0.15s",fontFamily:"Inter, sans-serif"},onMouseEnter:t=>{t.currentTarget.style.borderColor="#0E4E5E",t.currentTarget.style.color="#0E4E5E",t.currentTarget.style.background="rgba(14,78,94,0.04)"},onMouseLeave:t=>{t.currentTarget.style.borderColor="#d1d5db",t.currentTarget.style.color="#374151",t.currentTarget.style.background="#fff"},children:[e.jsx(_,{style:{width:16,height:16}}),"Submit another enquiry"]})]})}function Z({initialName:m,initialEmail:t,initialPhone:r,initialMessage:d,onSuccess:h}){const[c,p]=a.useState(m),[f,n]=a.useState(t),[s,b]=a.useState(r),[l,j]=a.useState(d),[y,E]=a.useState(!1),[S,v]=a.useState(""),[o,w]=a.useState({}),q=i=>w(x=>x[i]?{...x,[i]:void 0}:x);a.useEffect(()=>{p(i=>i||m)},[m]),a.useEffect(()=>{n(i=>i||t)},[t]),a.useEffect(()=>{b(i=>i||r)},[r]),a.useEffect(()=>{d&&j(d)},[d]);const F=async i=>{i.preventDefault();const x=s.replace(/\D/g,""),g={};if(c.trim()||(g.name="Full name is required."),f.trim()?/^[^\s@]+@[^\s@.]+\.[^\s@]+$/.test(f.trim())||(g.email="Please enter a valid email address."):g.email="Email address is required.",s.trim()?x.length<8&&(g.phone="Enter a valid phone number including country code, e.g. +65 9123 4567."):g.phone="Phone number is required.",l.trim()||(g.message="Message is required."),Object.keys(g).length>0){w(g),v("Please fix the highlighted fields below.");return}w({});try{E(!0),v("");const u=await fetch("/api/enquiries",{method:"POST",headers:{"Content-Type":"application/json",...O()},body:JSON.stringify({username:c.trim(),email:f.trim(),phone:s.trim(),message:l.trim()})}),R=await u.json().catch(()=>({}));if(!u.ok)throw new Error(R.error||"Failed to submit enquiry");j(""),h()}catch(u){v(u instanceof Error?u.message:"Failed to submit enquiry")}finally{E(!1)}};return e.jsxs("form",{onSubmit:i=>void F(i),style:{display:"flex",flexDirection:"column",gap:16},children:[e.jsxs("div",{className:"enq-name-email-grid",children:[e.jsxs("div",{children:[e.jsxs("label",{style:{display:"block",fontSize:13,fontWeight:600,color:"#374151",marginBottom:8},children:["Full Name ",e.jsx("span",{style:{color:"#ef4444"},children:"*"})]}),e.jsx("input",{value:c,onChange:i=>{p(i.target.value),q("name")},placeholder:"Your full name",className:"enq-input",style:o.name?{borderColor:"#fca5a5"}:void 0}),o.name&&e.jsx("p",{style:{marginTop:6,fontSize:12,fontWeight:500,color:"#b91c1c"},children:o.name})]}),e.jsxs("div",{children:[e.jsxs("label",{style:{display:"block",fontSize:13,fontWeight:600,color:"#374151",marginBottom:8},children:["Email Address ",e.jsx("span",{style:{color:"#ef4444"},children:"*"})]}),e.jsx("input",{type:"email",value:f,onChange:i=>{n(i.target.value),q("email")},placeholder:"you@example.com",className:"enq-input",style:o.email?{borderColor:"#fca5a5"}:void 0}),o.email&&e.jsx("p",{style:{marginTop:6,fontSize:12,fontWeight:500,color:"#b91c1c"},children:o.email})]})]}),e.jsxs("div",{children:[e.jsxs("label",{style:{display:"block",fontSize:13,fontWeight:600,color:"#374151",marginBottom:8},children:["Phone Number ",e.jsx("span",{style:{color:"#ef4444"},children:"*"})]}),e.jsx(X,{value:s,onChange:i=>{b(i),q("phone")},className:"enq-input",style:{"--phone-input-focus-border":"#0E4E5E","--phone-input-focus-ring":"rgba(14,78,94,0.10)",...o.phone?{borderColor:"#fca5a5"}:{}}}),o.phone&&e.jsx("p",{style:{marginTop:6,fontSize:12,fontWeight:500,color:"#b91c1c"},children:o.phone})]}),e.jsxs("div",{children:[e.jsxs("label",{style:{display:"block",fontSize:13,fontWeight:600,color:"#374151",marginBottom:8},children:["Your Message ",e.jsx("span",{style:{color:"#ef4444"},children:"*"})]}),e.jsx("textarea",{value:l,onChange:i=>{j(i.target.value),q("message")},placeholder:"Tell the agency what kind of help you need — the more detail, the faster they can match you.",rows:6,className:"enq-input",style:{resize:"vertical",lineHeight:1.7,...o.message?{borderColor:"#fca5a5"}:{}}}),o.message&&e.jsx("p",{style:{marginTop:6,fontSize:12,fontWeight:500,color:"#b91c1c"},children:o.message})]}),S&&e.jsx("div",{style:{borderRadius:12,border:"1.5px solid #fca5a5",background:"#fef2f2",padding:"12px 16px",fontSize:13,fontWeight:500,color:"#b91c1c"},children:S}),e.jsxs("div",{className:"enq-submit-row",children:[e.jsxs("button",{type:"submit",disabled:y,className:"enq-submit-btn",children:[y?e.jsx($,{style:{width:16,height:16,animation:"enq-spin-slow 0.8s linear infinite"}}):e.jsx(k,{style:{width:16,height:16}}),y?"Sending…":"Send Enquiry",!y&&e.jsx("span",{className:"enq-free-badge",style:{marginLeft:4,background:"#FCD34D",color:"#0E4E5E",borderRadius:6,padding:"2px 8px",fontSize:11,fontWeight:800},children:"FREE"})]}),e.jsx("p",{style:{fontSize:12,color:"#6b7280"},children:"Goes straight to the agency admin inbox."})]})]})}const me=({embedded:m=!1})=>{const[t]=a.useState(W()),[r,d]=a.useState(null),[h,c]=a.useState(!1),p=C.find(n=>n.label===r),f=()=>{c(!1),d(null)};return e.jsxs(e.Fragment,{children:[e.jsx("style",{dangerouslySetInnerHTML:{__html:Q}}),e.jsxs("div",{className:"enq-root",style:{minHeight:"100vh",display:"flex",flexDirection:"column",background:"#f4f7f8"},children:[!m&&e.jsx(B,{}),e.jsx("main",{style:{flex:1,paddingTop:28,paddingBottom:40},children:e.jsx("div",{style:{width:"100%",maxWidth:1220,margin:"0 auto",padding:"0 16px"},children:h?e.jsx("div",{className:"enq-confirm-wrap",children:e.jsx(V,{onReset:f})}):e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"enq-fade-up enq-hero",style:{position:"relative",borderRadius:24,background:"linear-gradient(135deg, #0E4E5E 0%, #0a3845 100%)",overflow:"hidden"},children:[e.jsx("div",{style:{position:"absolute",top:-40,right:-40,width:220,height:220,borderRadius:56,background:"rgba(252,211,77,0.12)",transform:"rotate(20deg)",pointerEvents:"none"}}),e.jsx("div",{style:{position:"absolute",bottom:-60,right:160,width:160,height:160,borderRadius:40,background:"rgba(252,211,77,0.07)",transform:"rotate(-15deg)",pointerEvents:"none"}}),e.jsx("div",{style:{position:"absolute",top:"50%",right:48,transform:"translateY(-50%)",display:"flex",flexDirection:"column",gap:10,opacity:.15,pointerEvents:"none"},children:[...Array(5)].map((n,s)=>e.jsx("div",{style:{width:40+s*12,height:3,borderRadius:99,background:"#FCD34D"}},s))}),e.jsxs("div",{className:"enq-fade-up enq-delay-1",style:{display:"inline-flex",alignItems:"center",gap:8,borderRadius:999,border:"1.5px solid rgba(252,211,77,0.35)",background:"rgba(252,211,77,0.10)",padding:"7px 16px",marginBottom:22},children:[e.jsx("span",{className:"enq-pulse-dot"}),e.jsx("span",{style:{fontSize:12,fontWeight:700,color:"#FCD34D",letterSpacing:"0.04em"},children:"Direct Agency Enquiry"})]}),e.jsxs("h1",{className:"enq-fade-up enq-delay-2",style:{fontSize:"clamp(28px, 5vw, 56px)",fontWeight:900,color:"#fff",letterSpacing:"-0.035em",lineHeight:1.08,marginBottom:16,maxWidth:600},children:["Find the right help"," ",e.jsx("span",{className:"enq-shimmer-text",children:"faster."})]}),e.jsx("p",{className:"enq-fade-up enq-delay-3",style:{fontSize:"clamp(14px, 2vw, 16px)",color:"rgba(255,255,255,0.70)",maxWidth:480,lineHeight:1.75,marginBottom:0},children:"Fill out the enquiry below and it lands directly in the agency inbox — no middlemen, no delays."})]}),e.jsx("div",{className:"enq-steps-grid",children:G.map(({icon:n,label:s,num:b},l)=>e.jsxs("div",{className:`enq-step-card enq-fade-up enq-delay-${l+2}`,style:{borderRadius:16,border:"1px solid #dce7ea",borderTop:`3px solid ${l===2?"#f59e0b":"#0e7490"}`,background:"linear-gradient(180deg, #ffffff 0%, #f8fbfc 100%)",padding:"16px 16px 14px",display:"flex",flexDirection:"column",alignItems:"flex-start",gap:10,position:"relative",overflow:"hidden"},children:[e.jsx("span",{style:{position:"absolute",top:10,right:14,fontSize:36,fontWeight:900,color:"rgba(14,78,94,0.14)",letterSpacing:"-0.04em",lineHeight:1,userSelect:"none"},children:b}),e.jsx("div",{style:{width:40,height:40,borderRadius:12,background:l===0||l===1||l===3?"linear-gradient(135deg, #0E4E5E, #1a6b80)":"linear-gradient(135deg, #d97706, #f59e0b)",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 4px 12px rgba(14,78,94,0.20)"},children:e.jsx(n,{style:{width:20,height:20,color:l===2?"#fff":"#FCD34D"}})}),e.jsx("p",{style:{fontSize:13,fontWeight:700,color:"#1f2937",lineHeight:1.4},children:s})]},s))}),e.jsxs("div",{className:"enq-main-grid",children:[e.jsxs("div",{className:"enq-fade-up enq-delay-4",style:{display:"flex",flexDirection:"column",gap:16},children:[e.jsxs("div",{style:{borderRadius:18,border:"1.5px solid #e5e7eb",background:"#fff",padding:"16px",boxShadow:"0 2px 12px rgba(14,78,94,0.05)"},children:[e.jsxs("div",{style:{marginBottom:12},children:[e.jsx("p",{style:{fontSize:10,fontWeight:800,textTransform:"uppercase",letterSpacing:"0.12em",color:"#6b7280",marginBottom:4},children:"Quick Topics"}),e.jsx("p",{style:{fontSize:12,color:"#6b7280",lineHeight:1.5},children:"Pick a topic to auto-fill a message template."})]}),e.jsx("div",{style:{display:"flex",flexDirection:"column",gap:8},children:C.map(n=>e.jsx("button",{onClick:()=>d(n.label===r?null:n.label),className:`enq-topic-btn${r===n.label?" active":""}`,children:e.jsxs("div",{className:"enq-topic-inner",children:[e.jsx("span",{style:{fontSize:18,lineHeight:1,width:28,textAlign:"center",flexShrink:0},children:n.icon}),e.jsxs("div",{style:{minWidth:0,flex:1},children:[e.jsx("p",{style:{fontSize:13,fontWeight:700,color:r===n.label?"#0E4E5E":"#1f2937",lineHeight:1.3},children:n.label}),e.jsx("p",{style:{fontSize:11,marginTop:2,color:r===n.label?"#0a6075":"#6b7280",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},children:n.desc})]}),e.jsx(M,{style:{width:14,height:14,flexShrink:0,color:r===n.label?"#0E4E5E":"#d1d5db",transform:r===n.label?"rotate(90deg)":"none",transition:"transform 0.18s"}})]})},n.label))})]}),e.jsxs("div",{className:"enq-tips-card",style:{borderRadius:18,background:"linear-gradient(135deg, #0E4E5E 0%, #0a3845 100%)",padding:"16px",position:"relative",overflow:"hidden"},children:[e.jsx("div",{style:{position:"absolute",top:-20,right:-20,width:80,height:80,borderRadius:20,background:"rgba(252,211,77,0.12)",transform:"rotate(20deg)"}}),e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,marginBottom:14},children:[e.jsx("div",{style:{width:28,height:28,borderRadius:8,background:"#FCD34D",display:"flex",alignItems:"center",justifyContent:"center"},children:e.jsx(P,{style:{width:14,height:14,color:"#0E4E5E"}})}),e.jsx("p",{style:{fontSize:13,fontWeight:800,color:"#FCD34D"},children:"Tips for faster matching"})]}),e.jsx("ul",{style:{display:"flex",flexDirection:"column",gap:10,listStyle:"none",padding:0,margin:0},children:["Mention your preferred start date","Specify live-in or live-out","Include a monthly budget range","Note special requirements (languages, diet…)"].map(n=>e.jsxs("li",{style:{display:"flex",alignItems:"flex-start",gap:8},children:[e.jsx(N,{style:{width:14,height:14,color:"#FCD34D",flexShrink:0,marginTop:2}}),e.jsx("span",{style:{fontSize:13,color:"rgba(255,255,255,0.80)",lineHeight:1.5},children:n})]},n))})]}),e.jsxs("div",{style:{display:"flex",alignItems:"flex-start",gap:12,borderRadius:16,border:"1.5px solid rgba(252,211,77,0.35)",background:"rgba(252,211,77,0.06)",padding:"16px"},children:[e.jsx("div",{style:{width:36,height:36,borderRadius:10,background:"#FCD34D",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:e.jsx(z,{style:{width:16,height:16,color:"#0E4E5E"}})}),e.jsxs("div",{children:[e.jsx("p",{style:{fontSize:13,fontWeight:800,color:"#0E4E5E",marginBottom:4},children:"Add your phone number"}),e.jsx("p",{style:{fontSize:12,color:"#6b7280",lineHeight:1.6},children:"Enquiries with a phone number get faster responses — agencies often call for a quick follow-up."})]})]}),e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:12,borderRadius:14,border:"1.5px solid #e5e7eb",background:"#fff",padding:"14px 16px"},children:[e.jsx("span",{className:"enq-pulse-dot",style:{background:"#0E4E5E"}}),e.jsxs("div",{children:[e.jsx("p",{style:{fontSize:13,fontWeight:700,color:"#1f2937"},children:"Typical response"}),e.jsx("p",{style:{fontSize:12,color:"#6b7280"},children:"Agency replies within 1–2 business hours"})]})]})]}),e.jsxs("div",{className:"enq-fade-up enq-delay-5",style:{display:"flex",flexDirection:"column",gap:16},children:[r&&p&&e.jsxs("div",{className:"enq-slide-right enq-fade-in",style:{display:"flex",alignItems:"flex-start",gap:12,borderRadius:16,border:"1.5px solid #FCD34D",background:"rgba(252,211,77,0.10)",padding:"14px 18px"},children:[e.jsx("span",{style:{fontSize:22,lineHeight:1,marginTop:2},children:p.icon}),e.jsxs("div",{children:[e.jsxs("p",{style:{fontSize:14,fontWeight:800,color:"#0E4E5E"},children:["Template loaded: ",p.label]}),e.jsxs("p",{style:{fontSize:13,color:"#4b5563",marginTop:2,lineHeight:1.6},children:["Message pre-filled below. Replace the"," ",e.jsx("span",{style:{fontWeight:700,color:"#0E4E5E",background:"rgba(252,211,77,0.3)",borderRadius:4,padding:"1px 5px"},children:"[bracketed]"})," ","parts with your actual details."]})]})]}),e.jsxs("div",{className:"enq-card-form",style:{borderRadius:20,border:"1.5px solid #e5e7eb",background:"#fff",overflow:"hidden",boxShadow:"0 4px 24px rgba(14,78,94,0.08)"},children:[e.jsxs("div",{className:"enq-form-header",style:{background:"linear-gradient(135deg, #0E4E5E 0%, #0a3845 100%)",padding:"16px 22px",display:"flex",alignItems:"center",gap:14,position:"relative",overflow:"hidden"},children:[e.jsx("div",{style:{position:"absolute",top:-20,right:-20,width:100,height:100,borderRadius:24,background:"rgba(252,211,77,0.10)",transform:"rotate(15deg)"}}),e.jsx("div",{style:{width:44,height:44,borderRadius:14,background:"rgba(255,255,255,0.12)",display:"flex",alignItems:"center",justifyContent:"center",border:"1.5px solid rgba(255,255,255,0.18)",flexShrink:0},children:e.jsx(A,{style:{width:22,height:22,color:"#FCD34D"}})}),e.jsxs("div",{children:[e.jsx("h2",{style:{fontSize:18,fontWeight:900,color:"#fff",letterSpacing:"-0.02em"},children:"Submit Your Enquiry"}),e.jsx("p",{style:{fontSize:12,color:"rgba(252,211,77,0.80)",marginTop:2},children:"Sent directly to the agency admin team."})]})]}),e.jsx("div",{style:{padding:"20px 22px"},children:e.jsx(Z,{initialName:(t==null?void 0:t.name)??"",initialEmail:(t==null?void 0:t.email)??"",initialPhone:(t==null?void 0:t.phone)??"",initialMessage:(p==null?void 0:p.prefill)??"",onSuccess:()=>c(!0)})})]}),e.jsxs("div",{style:{display:"flex",alignItems:"flex-start",gap:10,borderRadius:14,border:"1.5px solid #e5e7eb",background:"#fff",padding:"12px 16px",boxShadow:"0 2px 8px rgba(14,78,94,0.04)"},children:[e.jsx(I,{style:{width:16,height:16,color:"#FCD34D",flexShrink:0,marginTop:2}}),e.jsxs("p",{style:{fontSize:13,color:"#6b7280",lineHeight:1.6},children:[e.jsx("span",{style:{fontWeight:700,color:"#374151"},children:"Submission note: "}),"This page sends a plain enquiry straight to the agency or admin enquiry inbox for follow-up."]})]})]})]})]})})}),!m&&e.jsx(L,{})]})]})};export{me as default};
