import{r as o,j as e}from"./react-vendor-GT99tIwz.js";import{a as Xe,e as Ke,L as Qe}from"./router-D5dd3fo2.js";import{D as de,ap as U,t as G,x as qe,G as ve,a as Ve,a1 as Ze,X as xe,al as et,by as tt,ao as st,an as Ee,i as at,F as rt,a_ as nt,aj as ot}from"./index-CJ_Zr0AE.js";import{a as it}from"./maidExport-1bjosn7J.js";import{s as ct,C as lt}from"./sse-DXPC8kov.js";import{P as dt}from"./paperclip-BDB0yHm7.js";import{T as pt}from"./tag-BuhgeTj6.js";import{C as gt}from"./chevron-down-DJXlf0Gf.js";import{D as ut}from"./download-Dx5a-Q1X.js";import{C as ht}from"./credit-card-ZvC8deYF.js";import"./query-_pkXeNo7.js";import"./supabase-BkBBw7Nv.js";import"./loader-circle-BSW6G8vP.js";const mt=600,ft=1200,xt=s=>(s??"").trim().split(/\s+/)[0]||"there",Pe=(s,a)=>s.split("{{name}}").join(a.name).split("{{agencyName}}").join(a.agencyName).split("{{message}}").join(a.message),le=s=>{const a=mt,n=Math.min(s.length*5,ft-a);return a+n},E=s=>s.trim().toLowerCase(),bt=s=>E(s).split(/[^a-z0-9]+/i).map(a=>a.trim()).filter(a=>a.length>2),Le=["hi","hello","hey","good morning","good afternoon","good evening","howdy","hiya"],_=(s,a)=>a.some(n=>n.test(s)),te=(s,a)=>s[Math.abs(a.length+a.split(/\s+/).length)%s.length]||s[0],yt=(s,a=6)=>(s??[]).slice(-a),Fe=s=>{const a=yt(s,10);for(let n=a.length-1;n>=0;n-=1)if(a[n].senderRole==="agency")return a[n];return null},vt=s=>/(reference|ref no|request id|application id|helper name|maid name|invoice number|invoice no)/i.test(s),Be=s=>{const a=E(s).replace(/[!,.?]+/g,"").trim();return Le.some(n=>a===n)},wt=(s,a,n)=>{const l=E(s),i=a.name,w=Fe(n),p=!!w&&/(welcome to|how can i help you today|how may i assist you today)/i.test(w.message),j=vt(s);return Be(s)?p?te([`Hey ${i}! 😊 What can I help you with?`,`Hi ${i}! Go ahead, I'm listening.`,`Hello ${i}! What would you like to check today?`],s):`Hi ${i}! Thanks for reaching out to ${a.agencyName}. How can I help you today? 😊`:_(l,[/(thank you|thanks|appreciate it)/])?te([`You're welcome, ${i}! Feel free to message us anytime. 😊`,`Happy to help, ${i}! Don't hesitate to reach out if you need anything else.`,`Of course, ${i}! We're always here if you need us.`],s):_(l,[/(price|pricing|cost|budget|fee|fees|salary|invoice|payment)/])?j?te([`Got it, ${i}! I've flagged your billing query with our team. They'll get back to you shortly.`,`Thanks, ${i}! I've passed that on to our team and they'll follow up with you soon.`],s):`Got it, ${i}! I've noted your billing question. Could you share the invoice number or helper name so our team can check it faster? 🙏`:_(l,[/(schedule|reschedule|appointment|interview|date|time|slot|availability)/])?j?`Sure, ${i}! I've noted your scheduling request and flagged it with the team. They'll confirm with you soon.`:`Sure, ${i}! Could you share your preferred date or timing? I'll pass it to the team right away. 📅`:_(l,[/(status|progress|update|follow up|follow-up|application|placement)/])?j?`Thanks, ${i}! I've flagged your follow-up with the team. They'll update you as soon as possible. 🙏`:`Hi ${i}! I've noted your follow-up request. Could you share the helper name or reference number so the team can locate it faster?`:_(l,[/(document|documents|paperwork|permit|requirement|checklist)/])?j?`Got it, ${i}! I've flagged your document query with the team. They'll get back to you shortly.`:`Hi ${i}! Is this for a new hire, transfer, or renewal? That'll help us point you to the right requirements quickly.`:_(l,[/(issue|problem|concern|complaint|urgent|not happy)/])?j?`I'm sorry to hear that, ${i}. I've flagged this with our team right away. Someone will follow up with you shortly. 🙏`:`Hi ${i}, I'm sorry about that. Could you briefly share what happened? I'll flag it to our team immediately.`:te([`Thanks for your message, ${i}! I've passed this to our team and they'll get back to you soon.`,`Got it, ${i}! Our team has been notified and will follow up with you shortly. 🙏`,`Hi ${i}! I've noted your message. Could you share a bit more detail so we can help you faster?`],s)},kt=s=>{const a=E(`${(s==null?void 0:s.id)??""} ${(s==null?void 0:s.label)??""} ${(s==null?void 0:s.description)??""} ${(s==null?void 0:s.suggestedMessage)??""}`);return/(placement|status|application|progress|update)/.test(a)?"placement":/(schedule|reschedule|appointment|timing|date|interview)/.test(a)?"schedule":/(billing|invoice|payment|fee|fees|price|cost)/.test(a)?"billing":/(concern|issue|complaint|problem|urgent|escalat)/.test(a)?"concern":/(renew|renewal|contract|extend|extension)/.test(a)?"renewal":/(document|paperwork|permit|requirement)/.test(a)?"documents":"general"},jt=(s,a,n)=>{const l=kt(s),i=Fe(n),p=i&&/noted|flagged|passed|happy to help|of course|certainly/i.test(i.message)?te(["Sure!","Of course!","Got it!"],a.message):`Hi ${a.name}!`;switch(l){case"placement":return`${p} I've flagged your ${s.label.toLowerCase()} enquiry with our team. Could you share the helper name or reference number so they can locate it faster?`;case"schedule":return`${p} I've noted your scheduling request. Could you share your preferred date or timing? Our team will confirm availability shortly. 📅`;case"billing":return`${p} I've passed your billing query to our team. Got an invoice number or fee detail to share? That'll help them respond faster.`;case"concern":return`${p} I'm sorry you're experiencing this. I've flagged it with our team right away. Could you briefly describe what happened? 🙏`;case"renewal":return`${p} I've noted your renewal enquiry and flagged it with the team. They'll guide you through the next steps shortly.`;case"documents":return`${p} I've passed your document query to the team. Is this for a new hire, transfer, or renewal? That'll help narrow it down quickly.`;default:return`${p} I've noted your message about ${s.label.toLowerCase()} and flagged it with the team. They'll get back to you soon. 🙏`}};function Nt(s,a,n){if(!a.enabled)return null;const l=s.trim(),i=xt(n==null?void 0:n.clientName),w=((n==null?void 0:n.agencyName)??"").trim()||"our agency",p={name:i,agencyName:w,message:l},j=E(l),z=n!=null&&n.selectedTopic?bt(`${n.selectedTopic.id} ${n.selectedTopic.label} ${n.selectedTopic.description} ${n.selectedTopic.suggestedMessage}`):[];let I=null;for(const v of a.responseRules){if(!v.enabled)continue;const C=E(v.id)==="greeting"||v.keywords.some(Y=>Le.includes(E(Y)));if(!(C&&!Be(l)))for(const Y of v.keywords){const P=E(Y);if(!P||!j.includes(P))continue;let L=C?1:P.length;z.some(J=>P.includes(J)||J.includes(P))&&(L+=12);const W=Pe(v.response,p);(!I||L>I.score)&&(I={text:W,score:L})}}if(I)return{text:I.text,delay:le(I.text)};if(n!=null&&n.selectedTopic){const v=jt(n.selectedTopic,p,n.history);return{text:v,delay:le(v)}}const N=wt(l,p,n==null?void 0:n.history);if(N)return{text:N,delay:le(N)};const q=l.length<20?a.fallbackShortResponse:a.fallbackLongResponse,T=Pe(q,p);return{text:T,delay:le(T)}}const Oe={"message-circle":qe,"calendar-days":ot,"credit-card":ht,"alert-circle":ve,"help-circle":nt},It=s=>{const a={"📋":"message-circle","📅":"calendar-days","💳":"credit-card","🚨":"alert-circle","💬":"message-circle"};return Oe[s&&s in Oe?s:a[s||""]||"message-circle"]};function we({icon:s,size:a=18}){const n=It(s);return e.jsx(n,{size:a,"aria-hidden":"true"})}const be={key:"agency:0",clientId:0,conversationType:"agency",title:"Agency chat",description:"Open a maid profile and contact its agency to start a conversation.",lastMessage:"",lastMessageAt:"",unreadCount:0},Ct=[{id:"placement",label:"Placement Status",icon:"message-circle",description:"Ask about your request status",suggestedMessage:"Hi, I'd like an update on my current placement request.",enabled:!0},{id:"schedule",label:"Schedule Change",icon:"calendar-days",description:"Request a schedule update",suggestedMessage:"Hi, I need to request a schedule change.",enabled:!0},{id:"billing",label:"Billing",icon:"credit-card",description:"Ask about invoice or fees",suggestedMessage:"Hi, I have a question about billing or invoice.",enabled:!0},{id:"concern",label:"Raise Concern",icon:"alert-circle",description:"Report an issue or concern",suggestedMessage:"Hi, I'd like to raise a concern regarding my current arrangement.",enabled:!0},{id:"other",label:"Other",icon:"help-circle",description:"Type your own message",suggestedMessage:"",enabled:!0}],ye={agencyId:1,enabled:!0,botName:"Support Bot",welcomeMessage:"Hi {{name}}, welcome to {{agencyName}}. How can I help you today?",fallbackShortResponse:"Hi {{name}}, thanks for your message. Could you share a little more detail so I can help you with the next step?",fallbackLongResponse:"Hi {{name}}, thanks for reaching out. I've noted your message. If you can share the main details here, I'll help make sure it is clear for the team to follow up.",suggestionChips:["What's my placement status?","I need to reschedule","Billing question","Raise a concern"],topicOptions:Ct,responseRules:[],updatedAt:""},Tt=s=>s.replace(/\s+/g," ").trim(),Ue=s=>{const a=/^Bio-data downloaded\r?\nMaid: ([^\r\n]+)\r?\nReference: ([^\r\n]+)\s*$/.exec(s.trim());return a?{maidName:a[1],referenceCode:a[2]}:null},St=s=>{if(Ue(s))return"You: Bio-data downloaded";const a=Tt(s);return a?/(thank you for your message|thank you for reaching out|our team will review it shortly|could you share a little more detail|how may i assist you today)/i.test(a)?"Automated support reply":/(tracked case|support team|logged with our support team)/i.test(a)?"Tracked support item created":a.length>90?`${a.slice(0,89)}...`:a:"No messages yet"},He=s=>s.conversationType==="agency"?"Agency chat":"Support",$t=`
*,*::before,*::after{box-sizing:border-box;-webkit-tap-highlight-color:transparent;}

/* ── Root variables ── */
.sc {
  --sc-green:#16a97b; --sc-green-dark:#0f8a64; --sc-green-light:#edfaf4;
  --sc-green-border:#a8e6cc; --sc-blue-light:#eff6ff;
  --sc-surface:#ffffff; --sc-bg:#f0f4f2;
  --sc-border:#e4e8e6; --sc-border-soft:#eef1ef;
  --sc-text:#000000; --sc-text2:#000000; --sc-text3:#000000;
  --sc-shadow-xs:0 1px 2px rgba(0,0,0,.05);
  --sc-shadow-sm:0 1px 4px rgba(0,0,0,.08),0 2px 8px rgba(0,0,0,.04);
  --sc-shadow-md:0 4px 16px rgba(0,0,0,.10),0 1px 4px rgba(0,0,0,.06);
  display:flex;flex-direction:column;
  height:calc(100dvh - 79px); min-height:0;
  background:var(--sc-bg);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;
  overflow:hidden;
}

/* ── Nav ── */
.sc-nav {
  height:56px; background:rgba(255,255,255,.94); backdrop-filter:blur(12px);
  border-bottom:1px solid var(--sc-border); display:flex;
  align-items:center; justify-content:space-between;
  padding:0 20px; flex-shrink:0;
  box-shadow:var(--sc-shadow-xs);
}
.sc-nav-brand { display:flex; align-items:center; gap:12px; }
.sc-nav-icon {
  width:38px; height:38px; border-radius:12px;
  background:linear-gradient(135deg,#27c48a,#16a97b);
  display:flex; align-items:center; justify-content:center;
  flex-shrink:0; box-shadow:0 2px 8px rgba(22,169,123,.30);
}
.sc-nav-title { font-size:16px; font-weight:800; color:var(--sc-text); letter-spacing:-.02em; }
.sc-nav-unread { font-size:11px; color:var(--sc-green); font-weight:600; margin-top:1px; }

/* ── Offline banner ── */
.sc-banner {
  display:flex; align-items:center; gap:10px;
  padding:10px 20px; font-size:13px; font-weight:500;
  border-bottom:1px solid #fca5a5; background:#fff5f5; color:#b91c1c;
  flex-shrink:0;
}

/* ── Body / sidebar ── */
.sc-body { display:flex; flex:1; overflow:hidden; min-height:0; position:relative; }
.sc-overlay { display:none; position:absolute; inset:0; background:rgba(0,0,0,.45); z-index:24; }
.sc-overlay.visible { display:block; }
.sc-sidebar {
  width:306px; min-width:306px; background:var(--sc-surface);
  border-right:1px solid var(--sc-border);
  display:flex; flex-direction:column; overflow:hidden;
  flex-shrink:0; z-index:25;
  transition:transform .24s cubic-bezier(.4,0,.2,1);
}
.sc-sidebar-hdr { padding:16px 14px 12px; border-bottom:1px solid var(--sc-border-soft); flex-shrink:0; background:linear-gradient(180deg,#fff 0%,#f8fcfa 100%); }
.sc-sidebar-label {
  font-size:11px; font-weight:700; color:var(--sc-text3);
  text-transform:uppercase; letter-spacing:.07em; margin-bottom:10px;
}
.sc-searchbox {
  display:flex; align-items:center; gap:8px;
  background:#f6f8f7; border-radius:10px; padding:8px 12px;
  border:1.5px solid transparent; transition:border-color .15s, background .15s;
}
.sc-searchbox:focus-within { background:#fff; border-color:var(--sc-green); }
.sc-searchbox input { border:none; outline:none; background:transparent; font-size:13.5px; color:var(--sc-text); flex:1; min-width:0; }
.sc-searchbox input::placeholder { color:var(--sc-text3); }

/* ── Conversation list ── */
.sc-conv-list { flex:1; overflow-y:auto; padding:10px 8px 6px; scrollbar-width:thin; scrollbar-color:rgba(0,0,0,.1) transparent; }
.sc-conv-list::-webkit-scrollbar { width:4px; }
.sc-conv-list::-webkit-scrollbar-thumb { background:rgba(0,0,0,.10); border-radius:8px; }
.sc-conv-item {
  display:flex; align-items:flex-start; gap:10px;
  padding:11px 10px; border-radius:12px; cursor:pointer;
  margin-bottom:2px; transition:background .13s;
  border-left:3px solid transparent;
}
.sc-conv-item:hover:not(.active) { background:#f5f8f6; }
.sc-conv-item.active { background:linear-gradient(90deg,#e6f9ef,#f3fcf7); border-left-color:var(--sc-green); box-shadow:inset 0 0 0 1px rgba(22,169,123,.08); }
.sc-conv-av {
  width:42px; height:42px; border-radius:13px;
  display:flex; align-items:center; justify-content:center;
  font-size:18px; flex-shrink:0; overflow:hidden;
  box-shadow:var(--sc-shadow-xs);
}
.sc-conv-av.support { background:#e0faf0; }
.sc-conv-av.agency  { background:#dbeafe; }
.sc-conv-av img { width:100%; height:100%; object-fit:cover; }
.sc-conv-info { flex:1; min-width:0; }
.sc-conv-name { font-size:13.5px; font-weight:700; color:var(--sc-text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.sc-conv-meta { display:flex; align-items:center; gap:5px; margin-top:3px; }
.sc-conv-badge {
  display:inline-flex; align-items:center;
  border-radius:6px; background:var(--sc-green-light);
  color:#0a5c40; border:1px solid var(--sc-green-border);
  padding:1px 7px; font-size:9.5px; font-weight:700;
  text-transform:uppercase; letter-spacing:.06em;
}
.sc-conv-preview {
  font-size:12px; color:var(--sc-text2); line-height:1.4; margin-top:4px;
  display:-webkit-box; -webkit-line-clamp:1; -webkit-box-orient:vertical; overflow:hidden;
}
.sc-unread {
  min-width:20px; height:20px; background:var(--sc-green);
  color:#fff; border-radius:99px; font-size:10.5px; font-weight:700;
  display:flex; align-items:center; justify-content:center;
  padding:0 5px; flex-shrink:0; margin-top:2px;
  box-shadow:0 1px 4px rgba(22,169,123,.30);
}

/* ── Sidebar stats ── */
.sc-stats {
  display:grid; grid-template-columns:repeat(3,1fr);
  border-top:1px solid var(--sc-border); flex-shrink:0;
  background:#fafcfa;
}
.sc-stat { padding:10px 8px; text-align:center; border-right:1px solid var(--sc-border); }
.sc-stat:last-child { border-right:none; }
.sc-stat-lbl { font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:.07em; color:var(--sc-text3); }
.sc-stat-val { font-size:15px; font-weight:800; color:var(--sc-text); margin-top:2px; }
.sc-stat-val.green { color:var(--sc-green); }

/* ── Main / header ── */
.sc-main { flex:1; display:flex; flex-direction:column; overflow:hidden; min-width:0; background:#f7faf8; }
.sc-chat-hdr {
  background:rgba(255,255,255,.96); border-bottom:1px solid var(--sc-border);
  padding:11px 18px; display:flex; align-items:center; gap:11px;
  flex-shrink:0; box-shadow:0 2px 12px rgba(15,23,42,.035);
}
.sc-back-btn {
  display:none; width:36px; height:36px; border-radius:10px;
  background:#f3f5f4; border:none; cursor:pointer;
  align-items:center; justify-content:center; color:#000; flex-shrink:0;
  transition:background .12s;
}
.sc-back-btn:hover { background:#e8ecea; }
.sc-chat-av {
  width:40px; height:40px; border-radius:13px;
  display:flex; align-items:center; justify-content:center;
  font-size:17px; flex-shrink:0; overflow:hidden;
  box-shadow:var(--sc-shadow-xs);
}
.sc-chat-av.support { background:#e0faf0; }
.sc-chat-av.agency  { background:#dbeafe; }
.sc-chat-av img { width:100%; height:100%; object-fit:cover; }
.sc-chat-info { flex:1; min-width:0; }
.sc-chat-name { font-size:15px; font-weight:800; color:var(--sc-text); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; letter-spacing:-.01em; }
.sc-chat-desc { font-size:12px; color:var(--sc-text3); margin-top:1px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }

/* ── Topic picker ── */
.sc-topics { flex-shrink:0; border-bottom:1px solid var(--sc-border); background:#fff; overflow:hidden; }
.sc-topics-hdr {
  display:flex; align-items:center; justify-content:space-between;
  padding:10px 16px; cursor:pointer; user-select:none;
  width:100%; background:none; border:none;
  font-family:inherit; text-align:left; color:inherit;
}
.sc-topics-hdr-left {
  display:flex; align-items:center; gap:7px;
  font-size:11px; font-weight:700; color:var(--sc-text2);
  text-transform:uppercase; letter-spacing:.05em; flex-wrap:wrap;
}
.sc-topics-toggle {
  width:24px; height:24px; border-radius:7px; background:#f3f5f4;
  display:flex; align-items:center; justify-content:center;
  flex-shrink:0; transition:transform .22s ease;
}
.sc-topics-toggle.open { transform:rotate(180deg); }
.sc-topics-body { padding:2px 12px 12px; }
.sc-topic-grid { display:flex; flex-wrap:wrap; gap:7px; }
.sc-topic-btn {
  display:inline-flex; align-items:center; gap:6px;
  padding:8px 13px; border-radius:10px;
  border:1.5px solid var(--sc-border);
  background:var(--sc-surface); text-align:left;
  cursor:pointer; font-size:13px; font-weight:600; color:#000;
  transition:all .15s; white-space:nowrap;
}
.sc-topic-btn:hover { border-color:var(--sc-green); background:var(--sc-green-light); color:#0a5c40; }
.sc-topic-btn.active { border-color:var(--sc-green); background:var(--sc-green-light); color:#0a5c40; }
.sc-topic-icon { font-size:15px; line-height:1; }
.sc-topic-name { font-size:13px; font-weight:600; }
.sc-topic-desc { display:none; }
.sc-topic-selected-pill {
  display:inline-flex; align-items:center; gap:5px;
  background:var(--sc-green-light); color:#0a5c40;
  border:1px solid var(--sc-green-border);
  border-radius:99px; padding:2px 9px; font-size:11px; font-weight:600;
}
.sc-chips-wrap { display:none; }
.sc-chips-lbl { font-size:11px; font-weight:700; color:var(--sc-text3); text-transform:uppercase; letter-spacing:.06em; margin-bottom:8px; }
.sc-chips { display:flex; flex-wrap:wrap; gap:7px; }
.sc-chip { display:inline-flex; align-items:center; gap:5px; padding:6px 14px; border-radius:99px; border:1.5px solid var(--sc-green-border); background:var(--sc-surface); color:#0a5c40; font-size:12.5px; font-weight:600; cursor:pointer; transition:background .13s; }
.sc-chip:hover { background:var(--sc-green-light); }

/* ── Quick replies (inline in chat) ── */
.sc-quick-replies {
  display:flex; flex-wrap:wrap; gap:8px;
  padding:4px 0 8px 42px; align-self:flex-start; max-width:92%;
}
.sc-quick-reply-btn {
  display:inline-flex; align-items:center; gap:5px;
  border:1.5px solid var(--sc-green);
  background:var(--sc-surface); color:#0a5c40;
  border-radius:10px; padding:7px 14px;
  font-size:12.5px; font-weight:600; cursor:pointer;
  transition:all .15s; white-space:nowrap;
  box-shadow:var(--sc-shadow-xs);
}
.sc-quick-reply-btn:hover { background:var(--sc-green-light); }

/* ── Messages area ── */
.sc-msgs {
  flex:1; min-height:0; overflow-y:auto; padding:20px clamp(14px,3vw,34px); display:flex;
  flex-direction:column; gap:10px;
  background:radial-gradient(circle at top right,rgba(209,250,229,.52),transparent 26rem),#f7faf8;
  scrollbar-width:thin; scrollbar-color:rgba(0,0,0,.10) transparent;
}
.sc-msgs::-webkit-scrollbar { width:4px; }
.sc-msgs::-webkit-scrollbar-thumb { background:rgba(0,0,0,.10); border-radius:8px; }
.sc-empty {
  flex:1; display:flex; flex-direction:column;
  align-items:center; justify-content:center;
  color:var(--sc-text3); text-align:center; gap:12px; padding:40px 20px;
}
.sc-empty-icon {
  width:64px; height:64px; border-radius:20px;
  background:linear-gradient(135deg,#e0faf0,#f0fdf6);
  display:flex; align-items:center; justify-content:center; font-size:28px;
  box-shadow:var(--sc-shadow-sm);
}
.sc-empty-lbl { font-size:15px; font-weight:700; color:var(--sc-text2); }
.sc-empty-sub  { font-size:13px; color:var(--sc-text3); max-width:220px; line-height:1.5; }
.sc-error-banner {
  display:flex; align-items:center; gap:8px;
  background:#fff5f5; border:1px solid #fca5a5;
  border-radius:12px; padding:13px 16px;
  font-size:13px; color:#b91c1c; font-weight:500;
}

/* ── Message bubbles ── */
.sc-msg-row { display:flex; gap:8px; align-items:flex-end; animation:scMsgIn .18s cubic-bezier(.22,1,.36,1) both; }
.sc-msg-row.own { flex-direction:row-reverse; }
@keyframes scMsgIn { from{opacity:0;transform:translateY(5px)} to{opacity:1;transform:none} }
.sc-msg-avi {
  width:34px; height:34px; border-radius:11px;
  background:#e8ece9; display:flex; align-items:center;
  justify-content:center; font-size:12px; font-weight:700;
  color:#000; flex-shrink:0; overflow:hidden;
  box-shadow:var(--sc-shadow-xs);
}
.sc-msg-avi img { width:100%; height:100%; object-fit:cover; }
.sc-msg-col { display:flex; flex-direction:column; max-width:min(76%,680px); }
.sc-msg-row.own .sc-msg-col { align-items:flex-end; }
.sc-msg-sender { font-size:11px; font-weight:600; color:var(--sc-text3); margin-bottom:3px; padding-left:3px; }
.sc-bubble {
  padding:10px 14px; border-radius:18px;
  font-size:14px; line-height:1.6; word-break:break-word;
  white-space:pre-wrap;
}
.sc-msg-row.own .sc-bubble {
  background:linear-gradient(135deg,#27c48a,#16a97b);
  color:#fff; border-bottom-right-radius:5px;
  box-shadow:0 3px 10px rgba(22,169,123,.28);
}
.sc-msg-row:not(.own) .sc-bubble {
  background:#fff; color:var(--sc-text);
  border:1px solid #e8ece9; border-bottom-left-radius:5px;
  box-shadow:0 1px 4px rgba(0,0,0,.06),0 2px 6px rgba(0,0,0,.03);
}
.sc-msg-time { font-size:10px; color:var(--sc-text3); margin-top:4px; padding:0 3px; }

/* ── Typing indicator ── */
.sc-typing-bubble {
  display:inline-flex; align-items:center; gap:5px;
  background:#fff; border:1px solid #e8ece9;
  border-radius:18px; border-bottom-left-radius:5px;
  padding:11px 15px;
  box-shadow:0 1px 4px rgba(0,0,0,.06);
}
.sc-typing-dot {
  width:7px; height:7px; border-radius:50%;
  background:#b0b7c3; animation:sc-typing 1.3s ease-in-out infinite;
}
.sc-typing-dot:nth-child(2) { animation-delay:.18s; }
.sc-typing-dot:nth-child(3) { animation-delay:.36s; }
@keyframes sc-typing { 0%,60%,100%{transform:translateY(0);opacity:.4} 30%{transform:translateY(-5px);opacity:1} }

/* ── Load earlier ── */
.sc-load-earlier {
  display:flex; align-items:center; justify-content:center; gap:6px;
  margin:0 auto 4px; padding:6px 20px; border-radius:99px;
  background:#fff; border:1.5px solid var(--sc-border);
  font-size:12px; font-weight:600; color:var(--sc-text2);
  cursor:pointer; transition:all .13s; flex-shrink:0;
  box-shadow:var(--sc-shadow-xs);
}
.sc-load-earlier:hover:not(:disabled) { border-color:var(--sc-green); color:var(--sc-green); background:var(--sc-green-light); }
.sc-load-earlier:disabled { opacity:0.55; cursor:default; }

/* ── Compose ── */
.sc-compose {
  background:rgba(255,255,255,.96);
  border-top:1px solid var(--sc-border);
  padding:12px clamp(14px,3vw,28px) 14px; flex-shrink:0;
  box-shadow:0 -5px 18px rgba(15,23,42,.035);
}
.sc-topic-tag {
  display:inline-flex; align-items:center; gap:6px;
  background:var(--sc-green-light); color:#0a5c40;
  border:1px solid var(--sc-green-border);
  border-radius:9px; padding:5px 11px;
  font-size:12px; font-weight:600; margin-bottom:8px;
}
.sc-topic-tag button {
  background:none; border:none; cursor:pointer; color:inherit;
  opacity:.6; padding:0; display:flex; align-items:center;
  min-width:20px; min-height:20px; justify-content:center;
}
.sc-compose-box {
  display:flex; align-items:center; gap:8px;
  min-height:58px;
  background:#f3f5f4; border-radius:14px;
  padding:8px 8px 8px 14px; border:1.5px solid transparent;
  transition:border-color .15s, background .15s;
}
.sc-compose-box:focus-within { border-color:var(--sc-green); background:#fff; box-shadow:0 0 0 3px rgba(22,169,123,.10); }
.sc-compose-box textarea {
  flex:1; border:none; outline:none; background:transparent;
  resize:none; font-size:14.5px; color:var(--sc-text);
  line-height:1.5; min-height:22px; max-height:130px;
  font-family:inherit; padding:0; align-self:center;
}
.sc-compose-box textarea::placeholder { color:var(--sc-text3); }
.sc-send-btn {
  width:38px; height:38px; border-radius:11px;
  background:linear-gradient(135deg,#27c48a,#16a97b);
  border:none; display:flex; align-items:center;
  justify-content:center; cursor:pointer; flex-shrink:0; color:#fff;
  box-shadow:0 2px 8px rgba(22,169,123,.30);
  transition:transform .12s, box-shadow .12s;
}
.sc-send-btn:not(:disabled):hover  { transform:scale(1.06); box-shadow:0 3px 12px rgba(22,169,123,.38); }
.sc-send-btn:not(:disabled):active { transform:scale(0.94); }
.sc-send-btn:disabled { background:#d1d5db; box-shadow:none; cursor:not-allowed; }
.sc-compose-hint { font-size:11px; color:var(--sc-text3); margin-top:5px; padding-left:2px; }
@media (max-width:768px) {
  .sc { height:calc(100dvh - 59px); }
  .sc-sidebar { position:absolute; top:0; left:0; bottom:0; width:82%; max-width:300px; transform:translateX(-100%); z-index:25; }
  .sc-sidebar.open { transform:translateX(0); box-shadow:8px 0 40px rgba(0,0,0,.20); }
  .sc-back-btn { display:flex !important; }
  .sc-nav { height:56px; padding:0 14px; }
  .sc-chat-hdr { padding:10px 12px; }
  .sc-topics-body { padding:0 10px 10px; }
  .sc-msgs { padding:12px 10px; gap:9px; }
  .sc-msg-col { max-width:85%; }
  .sc-compose { padding:9px 12px 11px; }
  .sc-compose-hint { display:none; }
}
`;function Rt({topics:s,selectedId:a,onSelect:n}){const[l,i]=o.useState(!1),w=s.find(p=>p.id===a);return e.jsxs("div",{className:"sc-topics",children:[e.jsxs("button",{type:"button",className:"sc-topics-hdr",onClick:()=>i(p=>!p),"aria-expanded":l,children:[e.jsxs("div",{className:"sc-topics-hdr-left",children:[e.jsx(pt,{size:12}),"What can we help you with?",!l&&w&&e.jsxs("span",{className:"sc-topic-selected-pill",children:[e.jsx(we,{icon:w.icon,size:16})," ",w.label]})]}),e.jsx("div",{className:`sc-topics-toggle${l?" open":""}`,children:e.jsx(gt,{size:13,color:"#000000"})})]}),l&&e.jsx("div",{className:"sc-topics-body",children:e.jsx("div",{className:"sc-topic-grid",children:s.map(p=>e.jsxs("button",{className:`sc-topic-btn${a===p.id?" active":""}`,onClick:()=>{n(p),i(!1)},children:[e.jsx("span",{className:"sc-topic-icon",children:e.jsx(we,{icon:p.icon})}),e.jsx("span",{className:"sc-topic-name",children:p.label})]},p.id))})})]})}function pe({imageUrl:s,alt:a,fallback:n,className:l}){return e.jsx("div",{className:l,children:s?e.jsx("img",{src:s,alt:a}):n})}function zt({message:s,isOwn:a}){var T;const[n,l]=o.useState(!1),i=new Date(s.createdAt).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),w=de(s.senderName)||s.senderName,p=(w||"?").slice(0,2).toUpperCase(),j=a?s.clientProfileImageUrl:s.agencyProfileImageUrl,z=a?"ME":p,I=a?"Your profile":w,N=Ue(s.message),q=async()=>{if(!(!N||n)){l(!0);try{const v=await fetch(`/api/maids/${encodeURIComponent(N.referenceCode)}`),C=await v.json().catch(()=>({}));if(!v.ok||!C.maid)throw new Error(C.error||"Could not load this maid profile");await it(C.maid)}catch(v){G.error(v instanceof Error?v.message:"Could not download the bio-data PDF")}finally{l(!1)}}};return e.jsxs("div",{className:`sc-msg-row${a?" own":""}`,children:[e.jsx(pe,{imageUrl:j,alt:I,fallback:z,className:"sc-msg-avi"}),e.jsxs("div",{className:"sc-msg-col",children:[!a&&e.jsx("div",{className:"sc-msg-sender",children:w}),e.jsxs("div",{className:"sc-bubble",children:[N?e.jsxs("div",{className:"min-w-[260px] max-w-[360px]",children:[e.jsxs("div",{className:"mb-2 flex items-center gap-2 font-semibold text-slate-900",children:[e.jsx(rt,{size:16,className:"text-sky-700"}),"You downloaded the bio-data"]}),e.jsxs("a",{href:`/maids/${encodeURIComponent(N.referenceCode)}`,className:"flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 text-inherit no-underline hover:border-sky-300",children:[e.jsx("span",{className:"flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sm font-bold text-sky-700",children:N.maidName.slice(0,1).toUpperCase()}),e.jsxs("span",{className:"min-w-0",children:[e.jsx("span",{className:"block truncate font-semibold text-sky-700",children:N.maidName}),e.jsxs("span",{className:"block text-xs text-slate-600",children:["Ref ",N.referenceCode]})]})]}),e.jsxs("button",{type:"button",onClick:()=>void q(),disabled:n,className:"mt-2 inline-flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-200 disabled:opacity-60",children:[e.jsx(ut,{size:15}),n?"Preparing PDF…":"Download bio-data (PDF)"]}),e.jsxs("div",{className:"mt-2 text-xs leading-5 text-slate-600",children:["A message was sent to ",s.agencyName||"the agency"," so they know you are interested in her."]})]}):s.message&&e.jsx("div",{children:s.message}),(T=s.attachments)==null?void 0:T.map((v,C)=>e.jsx(lt,{attachment:v,viewer:"client"},`${s.id}-${C}`))]}),e.jsx("div",{className:"sc-msg-time",children:i})]})]})}const Gt=()=>{var De;const s=Xe(),[a,n]=Ke(),l=at(),[i,w]=o.useState([]),[p,j]=o.useState([]),[z,I]=o.useState(""),[N,q]=o.useState(null),[T,v]=o.useState([]),[C,Y]=o.useState(""),[P,L]=o.useState(!0),[W,J]=o.useState(!1),[A,ke]=o.useState(!1),[O,ge]=o.useState(!1),[je,Ne]=o.useState(""),[Ie,ue]=o.useState(!1),[S,Ce]=o.useState(null),[Te,se]=o.useState(!1),[$]=o.useState(ye),X=o.useRef(null),K=o.useRef(null),ae=o.useRef(null),F=o.useRef(""),re=o.useRef(be),R=o.useRef(null),he=o.useRef(!0),ne=o.useRef(!1),oe=o.useRef(new Set),Q=o.useRef(null),Se="agency",$e=a.get("agencyId"),me=$e?Number($e):void 0,H=Number.isFinite(me)&&(me??0)>0?me:void 0,Re=(De=a.get("agencyName"))==null?void 0:De.trim();o.useEffect(()=>{const t=a.get("maidRef"),r=a.get("maidName");if(t&&r){const h=a.get("intent");q({name:r,referenceCode:t}),I(h==="interview"?`Hi, I'm interested in ${r} (ref ${t}). I'd like to arrange an interview with her. When is she available?`:`Hi, I'm interested in ${r} (${t}). I'd like to enquire about hiring this helper.`),n(c=>(c.delete("maidRef"),c.delete("maidName"),c.delete("intent"),c),{replace:!0})}},[]);const _e=H?{...be,key:`agency:${H}`,agencyId:H,agencyName:Re||"Agency",title:de(Re)||"Agency chat",description:"Send a message directly to this maid's agency."}:null,m=i.find(t=>t.conversationType===Se&&t.agencyId===H)??_e??i[0]??be;o.useEffect(()=>{re.current=m},[m]);const M=o.useMemo(()=>{const t=new URLSearchParams;return t.set("type",m.conversationType),m.conversationType==="agency"&&m.agencyId&&(t.set("agencyId",String(m.agencyId)),t.set("agencyName",m.agencyName||"Agency")),t.toString()},[m]),ze=$.enabled;$.suggestionChips.length>0?$.suggestionChips:ye.suggestionChips;const ie=o.useMemo(()=>($.topicOptions.length>0?$.topicOptions:ye.topicOptions).filter(t=>t.enabled!==!1),[$.topicOptions]),Ae=o.useMemo(()=>{const t=C.trim().toLowerCase();return t?i.filter(r=>`${r.title} ${r.description} ${r.lastMessage}`.toLowerCase().includes(t)):i},[i,C]),B=o.useCallback(async(t=!1)=>{try{const r=await U("/api/chats/client/conversations"),h=await r.json().catch(()=>({}));if(!r.ok||!h.conversations)throw new Error(h.error||"Failed to load conversations");const c=h.conversations.filter(g=>g.conversationType==="agency");w(c.map(g=>({...g,title:de(g.title)||g.title,agencyName:de(g.agencyName)||g.agencyName})));const f=c.some(g=>g.conversationType==="agency"&&g.agencyId===H);if(H===void 0&&!f&&c[0]){const g=new URLSearchParams;g.set("type","agency"),g.set("agencyId",String(c[0].agencyId)),g.set("agencyName",c[0].agencyName||c[0].title||"Agency"),n(g,{replace:!0})}}catch(r){t||G.error(r instanceof Error?r.message:"Failed to load conversations")}},[H,Se,n]),ce=50,V=o.useCallback(async(t=!1)=>{var c,f,g;if(((c=Q.current)==null?void 0:c.key)===M)return;(f=Q.current)==null||f.controller.abort(),ge(!1),ne.current=!1,he.current=!0;const r=new AbortController;Q.current={key:M,controller:r};const h=window.setTimeout(()=>r.abort(),12e3);try{t||L(!0),Ne("");const d=await U(`/api/chats/client?${M}&limit=${ce}`,{signal:r.signal}),b=await d.json().catch(()=>({}));if(!d.ok||!b.messages)throw new Error(b.error||"Failed to load chat");const y=[...b.messages].sort((x,k)=>new Date(x.createdAt).getTime()-new Date(k.createdAt).getTime());y.some(x=>x.senderRole==="agency"&&!x.readByClient)||(w(x=>x.map(k=>k.conversationType==="agency"&&k.agencyId===m.agencyId?{...k,unreadCount:0}:k)),window.dispatchEvent(new Event("client-chat-read"))),ge(y.length>=ce);const u=JSON.stringify(y.map(x=>[x.id,x.message,x.createdAt,x.senderRole]));u!==F.current&&(F.current=u,j(y))}catch(d){if(r.signal.aborted)return;const b=d.name==="AbortError"?"Server is not responding. Please try again.":d instanceof Error?d.message:"Failed to load chat";Ne(b),t||G.error(b)}finally{window.clearTimeout(h),((g=Q.current)==null?void 0:g.controller)===r&&(Q.current=null,t||L(!1))}},[m.agencyId,M]),Z=o.useCallback(async()=>{if(A||!O||p.length===0)return;const t=p.reduce((c,f)=>Math.min(c,f.id),p[0].id),r=X.current,h=(r==null?void 0:r.scrollHeight)??0;ke(!0);try{const c=await U(`/api/chats/client?${M}&before=${t}&limit=${ce}`),f=await c.json().catch(()=>({}));if(!c.ok||!f.messages||f.messages.length===0)return;ge(f.messages.length>=ce),ne.current=!0,j(g=>{const d=new Set(g.map(u=>u.id)),b=f.messages.filter(u=>!d.has(u.id));if(b.length===0)return g;const y=[...b,...g].sort((u,x)=>new Date(u.createdAt).getTime()-new Date(x.createdAt).getTime());return F.current=JSON.stringify(y.map(u=>[u.id,u.message,u.createdAt,u.senderRole])),y}),requestAnimationFrame(()=>{const g=X.current;g&&(g.scrollTop=g.scrollHeight-h)})}catch{}finally{ke(!1)}},[O,A,p,M]),Ge=o.useCallback(()=>{const t=X.current;t&&(he.current=t.scrollHeight-t.scrollTop-t.clientHeight<120,t.scrollTop<80&&O&&!A&&Z())},[O,A,Z]);o.useEffect(()=>{let t=!1;return(async()=>{if(!await tt()){t||s("/employer-login");return}st(),F.current="",t||B(!1)})(),()=>{t=!0}},[B,V,s]),o.useEffect(()=>{const t=new AbortController;let r=0;return(async()=>{try{if(!await Ee()){s("/employer-login");return}const f=await U("/api/chats/client/last-id",{signal:t.signal}),g=await f.json().catch(()=>({}));f.ok&&typeof g.lastId=="number"&&(r=g.lastId)}catch{}for(;!t.signal.aborted;)try{const c=await Ee();if(!c){s("/employer-login");return}await ct(`/api/chats/client/stream?all=1&afterId=${r}`,{headers:{Authorization:`Bearer ${c}`},signal:t.signal,onEvent:f=>{if(f.event!=="message"||!f.data)return;const d=JSON.parse(f.data).message;if(!d)return;r=Math.max(r,d.id);const b=re.current,y=b.conversationType===d.conversationType&&b.conversationType==="agency"&&b.agencyId===d.agencyId;y&&(oe.current.has(d.id)?oe.current.delete(d.id):j(u=>{const x=u.find(k=>k._optimistic&&k.senderRole===d.senderRole&&k.message===d.message);return x?u.map(k=>k.id===x.id?d:k):u.some(k=>k.id===d.id)?u:[...u,d]}),d.senderRole==="agency"&&(w(u=>u.map(x=>x.key===b.key?{...x,unreadCount:0}:x)),V(!0),se(!1),R.current!==null&&(window.clearTimeout(R.current),R.current=null))),y&&d.senderRole==="agency"||B(!0)}})}catch{if(t.signal.aborted)return;await new Promise(c=>window.setTimeout(c,1200))}})(),()=>t.abort()},[B,V,s]),o.useEffect(()=>{F.current="",V(!1)},[V]),o.useEffect(()=>{const t=X.current;if(t){if(ne.current){ne.current=!1;return}he.current&&(t.scrollTop=t.scrollHeight),t.scrollHeight<=t.clientHeight&&O&&!A&&Z()}},[p,Te,O,A,Z]),o.useEffect(()=>()=>{R.current!==null&&window.clearTimeout(R.current)},[]);const Ye=()=>{const t=K.current;t&&(t.style.height="auto",t.style.height=`${Math.min(t.scrollHeight,130)}px`)},fe=async t=>{const r=(t??z).trim(),h=t===void 0?[...T]:[];if(!r&&h.length===0||W)return;if(h.length>5||h.some(d=>d.size>20*1024*1024)||h.reduce((d,b)=>d+b.size,0)>50*1024*1024){G.error("Attach up to 5 files, 20MB each and 50MB total.");return}const c=m,f=-Date.now(),g={id:f,clientId:(l==null?void 0:l.id)??0,conversationType:c.conversationType,agencyId:c.agencyId,agencyName:c.agencyName,senderRole:"client",senderName:(l==null?void 0:l.name)||"You",message:r||(h.length===1?"Shared an attachment":`Shared ${h.length} attachments`),createdAt:new Date().toISOString(),_optimistic:!0};j(d=>[...d,g]),w(d=>d.map(b=>b.key===c.key?{...b,lastMessage:r,lastMessageAt:g.createdAt}:b)),(t===void 0||z.trim()===r)&&I(""),t===void 0&&(v([]),ae.current&&(ae.current.value="")),K.current&&(K.current.style.height="auto");try{J(!0);const d=new FormData;d.set("message",r),h.forEach(u=>d.append("files",u,u.name));const b=await U(`/api/chats/client?${M}`,{method:"POST",headers:h.length?void 0:{"Content-Type":"application/json"},body:h.length?d:JSON.stringify({message:r})}),y=await b.json().catch(()=>({}));if(!b.ok||!y.message)throw new Error(y.error||"Failed to send");if(re.current.key===c.key&&j(u=>{const x=u.filter(D=>D.id!==f);if(x.some(D=>D.id===y.message.id))return oe.current.delete(y.message.id),x;oe.current.add(y.message.id);const k=[...x,y.message];return F.current=JSON.stringify(k.map(D=>[D.id,D.message,D.createdAt,D.senderRole])),k}),w(u=>u.map(x=>x.key===m.key?{...x,lastMessage:y.message.message,lastMessageAt:y.message.createdAt}:x)),B(!0),r&&ze&&m.conversationType==="support"){R.current!==null&&window.clearTimeout(R.current),se(!0);const u=Nt(r,$,{clientName:l==null?void 0:l.name,agencyName:m.agencyName||m.title,history:[...p,y.message],selectedTopic:S});u?R.current=window.setTimeout(async()=>{se(!1);try{await U(`/api/chats/client/bot-reply?${M}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:u.text,senderName:$.botName})})}catch{}},u.delay):R.current=window.setTimeout(()=>se(!1),3e4)}}catch(d){re.current.key===c.key&&(j(b=>b.filter(y=>y.id!==f)),I(b=>b||r),h.length&&v(h)),B(!0),G.error(d instanceof Error?d.message:"Failed to send")}finally{J(!1)}},We=t=>{const r=Array.from(t.target.files??[]);t.target.value="",v(h=>{const c=[...h,...r];return c.length>5||c.some(f=>f.size>20*1024*1024)||c.reduce((f,g)=>f+g.size,0)>50*1024*1024?(G.error("Attach up to 5 files, 20MB each and 50MB total."),h):c})},Je=t=>{const r=new URLSearchParams;r.set("type",t.conversationType),t.conversationType==="agency"&&t.agencyId&&(r.set("agencyId",String(t.agencyId)),r.set("agencyName",t.agencyName||"Agency")),n(r),ue(!1)},ee=i.reduce((t,r)=>t+r.unreadCount,0),Me=m.conversationType;return e.jsxs("div",{className:"sc",children:[e.jsx("style",{children:$t}),e.jsx("nav",{className:"sc-nav",children:e.jsxs("div",{className:"sc-nav-brand",children:[e.jsx("div",{className:"sc-nav-icon",children:e.jsx(qe,{size:17,color:"#fff"})}),e.jsxs("div",{children:[e.jsx("div",{className:"sc-nav-title",children:"Agency Messages"}),ee>0&&e.jsxs("div",{className:"sc-nav-unread",children:[ee," unread message",ee!==1?"s":""]})]})]})}),!ze&&e.jsxs("div",{className:"sc-banner",children:[e.jsx(ve,{size:15,style:{flexShrink:0}}),e.jsx("span",{children:"Automatic chatbot replies are turned off. You can still message the agency team directly."})]}),e.jsxs("div",{className:"sc-body",children:[e.jsx("div",{className:`sc-overlay${Ie?" visible":""}`,onClick:()=>ue(!1)}),e.jsxs("aside",{className:`sc-sidebar${Ie?" open":""}`,children:[e.jsxs("div",{className:"sc-sidebar-hdr",children:[e.jsx("div",{className:"sc-sidebar-label",children:"Conversations"}),e.jsxs("div",{className:"sc-searchbox",children:[e.jsx(Ve,{size:13,color:"var(--sc-text3)"}),e.jsx("input",{type:"text",placeholder:"Search chats...",value:C,onChange:t=>Y(t.target.value)})]})]}),e.jsxs("div",{className:"sc-conv-list",children:[Ae.length===0&&e.jsx("div",{style:{padding:"24px 12px",textAlign:"center",fontSize:13,color:"var(--sc-text3)"},children:"No conversations yet."}),Ae.map(t=>{const r=t.conversationType===m.conversationType&&t.conversationType==="agency"&&t.agencyId===m.agencyId;return e.jsxs("div",{className:`sc-conv-item${r?" active":""}`,onClick:()=>Je(t),children:[e.jsx(pe,{imageUrl:t.agencyProfileImageUrl,alt:t.title,fallback:t.conversationType==="agency"?"🏢":"💬",className:`sc-conv-av ${t.conversationType}`}),e.jsxs("div",{className:"sc-conv-info",children:[e.jsx("div",{className:"sc-conv-name",children:t.title}),e.jsx("div",{className:"sc-conv-meta",children:e.jsx("span",{className:"sc-conv-badge",children:He(t)})}),e.jsx("div",{className:"sc-conv-preview",children:St(t.lastMessage||t.description)})]}),t.unreadCount>0&&e.jsx("div",{className:"sc-unread",children:t.unreadCount})]},t.key)})]}),e.jsxs("div",{className:"sc-stats",children:[e.jsxs("div",{className:"sc-stat",children:[e.jsx("div",{className:"sc-stat-lbl",children:"Chats"}),e.jsx("div",{className:"sc-stat-val",children:i.length})]}),e.jsxs("div",{className:"sc-stat",children:[e.jsx("div",{className:"sc-stat-lbl",children:"Unread"}),e.jsx("div",{className:`sc-stat-val${ee>0?" green":""}`,children:ee})]}),e.jsxs("div",{className:"sc-stat",children:[e.jsx("div",{className:"sc-stat-lbl",children:"You"}),e.jsx("div",{className:"sc-stat-val",style:{fontSize:12},children:((l==null?void 0:l.name)||"Client").split(" ")[0]})]})]})]}),e.jsxs("main",{className:"sc-main",children:[e.jsxs("div",{className:"sc-chat-hdr",children:[e.jsx("button",{className:"sc-back-btn",onClick:()=>ue(!0),"aria-label":"Open conversations",children:e.jsx(Ze,{size:18})}),e.jsx(pe,{imageUrl:m.agencyProfileImageUrl,alt:m.title,fallback:Me==="agency"?"🏢":"💬",className:`sc-chat-av ${Me}`}),e.jsxs("div",{className:"sc-chat-info",children:[e.jsx("div",{className:"sc-chat-name",children:m.title}),e.jsx("div",{className:"sc-chat-desc",children:`${He(m)} · ${m.description}`})]})]}),ie.length>0&&m.agencyId&&e.jsx(Rt,{topics:ie,selectedId:(S==null?void 0:S.id)??null,onSelect:t=>{var r;if(Ce(t),(r=t.suggestedMessage)!=null&&r.trim()){fe(t.suggestedMessage);return}I(""),window.setTimeout(()=>{var h;return(h=K.current)==null?void 0:h.focus()},60)}}),e.jsxs("div",{className:"sc-msgs",ref:X,onScroll:Ge,children:[P?e.jsxs(e.Fragment,{children:[e.jsx("div",{style:{height:46,width:"52%",borderRadius:14,background:"#f0f1f3"}}),e.jsx("div",{style:{height:46,width:"65%",alignSelf:"flex-end",borderRadius:14,background:"#f0f1f3"}})]}):je?e.jsxs("div",{className:"sc-error-banner",children:[e.jsx(ve,{size:15,style:{flexShrink:0}}),je]}):p.length===0?e.jsxs("div",{className:"sc-empty",children:[e.jsx("div",{className:"sc-empty-icon",children:ie.length>0?"📋":"💬"}),e.jsx("div",{className:"sc-empty-lbl",children:m.agencyId?ie.length>0?"Select a topic above or type your message below.":"Start the conversation below.":"Open a maid profile and choose Contact Agency to start an official agency chat."}),e.jsx("div",{className:"sc-empty-sub",children:"Messages appear in real time."})]}):e.jsxs(e.Fragment,{children:[O&&e.jsx("button",{className:"sc-load-earlier",onClick:()=>void Z(),disabled:A,children:A?"Loading…":"⬆ Load earlier messages"}),p.map(t=>e.jsx(zt,{message:t,isOwn:t.senderRole==="client"},t.id))]}),Te&&e.jsxs("div",{className:"sc-msg-row",children:[e.jsx(pe,{imageUrl:m.agencyProfileImageUrl,alt:$.botName||"Support Bot",fallback:"🤖",className:"sc-msg-avi"}),e.jsxs("div",{className:"sc-msg-col",children:[e.jsx("div",{className:"sc-msg-sender",children:"AI Support"}),e.jsxs("div",{className:"sc-typing-bubble",children:[e.jsx("div",{className:"sc-typing-dot"}),e.jsx("div",{className:"sc-typing-dot"}),e.jsx("div",{className:"sc-typing-dot"})]})]})]})]}),e.jsxs("div",{className:"sc-compose",children:[N&&e.jsxs("div",{className:"mb-2 text-sm font-medium text-slate-700",children:["About: ",e.jsxs(Qe,{to:`/maids/${encodeURIComponent(N.referenceCode)}`,className:"font-semibold text-sky-700 underline",children:[N.name," (ref ",N.referenceCode,")"]}),e.jsx("button",{type:"button",onClick:()=>q(null),className:"ml-2 text-slate-500 hover:text-slate-800","aria-label":"Remove maid context",children:e.jsx(xe,{size:14})})]}),S&&e.jsxs("div",{className:"sc-topic-tag",children:[e.jsx(we,{icon:S.icon,size:16})," ",S.label,e.jsx("button",{onClick:()=>Ce(null),"aria-label":"Remove topic",children:e.jsx(xe,{size:13})})]}),e.jsx("input",{ref:ae,type:"file",multiple:!0,className:"hidden",accept:".jpg,.jpeg,.png,.gif,.webp,.mp4,.webm,.mov,.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt",onChange:We}),T.length>0&&e.jsx("div",{className:"mb-2 flex flex-wrap gap-1.5",children:T.map((t,r)=>e.jsxs("span",{className:"inline-flex max-w-full items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] text-emerald-800",children:[e.jsx("span",{className:"max-w-48 truncate",children:t.name}),e.jsx("button",{type:"button",onClick:()=>v(h=>h.filter((c,f)=>f!==r)),"aria-label":`Remove ${t.name}`,children:e.jsx(xe,{size:13})})]},`${t.name}-${r}`))}),e.jsxs("div",{className:"sc-compose-box",children:[e.jsx("button",{type:"button",onClick:()=>{var t;return(t=ae.current)==null?void 0:t.click()},disabled:W||!m.agencyId,className:"flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50 disabled:opacity-50","aria-label":"Attach images, videos or documents",title:"Attach images, videos or documents",children:e.jsx(dt,{size:17})}),e.jsx("textarea",{ref:K,rows:1,placeholder:S?`Message about: ${S.label}...`:`Message ${m.title}...`,disabled:!m.agencyId,value:z,onChange:t=>{I(t.target.value),Ye()},onKeyDown:t=>{t.key==="Enter"&&!t.shiftKey&&(t.preventDefault(),fe())}}),e.jsx("button",{className:"sc-send-btn",disabled:!m.agencyId||!z.trim()&&T.length===0||W,onClick:()=>void fe(),"aria-label":"Send message",children:e.jsx(et,{size:16})})]}),e.jsx("div",{className:"sc-compose-hint",children:"Enter to send · Shift+Enter for new line"})]})]})]})]})};export{Gt as default};
