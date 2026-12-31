import{r,j as e}from"./react-vendor-GT99tIwz.js";import{b as D}from"./query-_pkXeNo7.js";import{a as M,L as H}from"./router-D5dd3fo2.js";import{i as S,b7 as O,b8 as Q,b9 as $,h as B,by as z,ap as C,t as c,g as J,v as K,bF as W}from"./index-Bkeh61Y4.js";import{I as G}from"./input-BvwXzBWj.js";import{P as V,p as X}from"./phone-input-Ym46-eOX.js";import{f as Z}from"./requests-_MibwEXH.js";import{U as _}from"./user-round-T1_hkYJ5.js";import{C as ee}from"./camera-Da2Z_31v.js";import{L as ae}from"./loader-circle-DkWsJhkK.js";import{S as te}from"./save-SRxt1Aqz.js";import"./supabase-BkBBw7Nv.js";import"./index-D1CjpAgF.js";import"./index-C07zFVBG.js";import"./chevron-down-DH0msyow.js";import"./safeJson-D8mWa9oB.js";const Se=()=>{var N;const l=M(),[u,h]=r.useState(S()),[s,p]=r.useState({name:"",company:"",phone:"",email:"",profileImageUrl:""}),[F,b]=r.useState(!0),[d,v]=r.useState(!1),[A,I]=r.useState(!1),[y,w]=r.useState(null),[L,E]=r.useState(0),[re,ie]=r.useState("track"),[m,T]=r.useState([]),[j,oe]=r.useState(""),[ne,k]=r.useState(!0),n=r.useMemo(()=>S(),[]),q=((N=D({queryKey:["client-requests-profile",n==null?void 0:n.id],enabled:typeof(n==null?void 0:n.id)=="number",queryFn:()=>Z({clientId:n==null?void 0:n.id,page:1,pageSize:20}),refetchInterval:1e4}).data)==null?void 0:N.data)??[],[P,ce]=r.useState(null);q.find(t=>t.id===P),r.useMemo(()=>{const t=j.trim().toLowerCase();return t?m.filter(a=>[a.directSale.maidName,a.directSale.maidReferenceCode,a.directSale.status,Object.values(a.directSale.requestDetails||{}).join(" ")].join(" ").toLowerCase().includes(t)):m},[m,j]),r.useEffect(()=>{(async()=>{try{if(b(!0),w(null),!await z()){l("/employer-login");return}const i=await C("/api/client-auth/me"),o=await i.json().catch(()=>({}));if(!i.ok||!o.client)throw new Error(o.error||"Failed to load profile");h(o.client),p({name:o.client.name||"",company:o.client.company||"",phone:o.client.phone||"",email:o.client.email||"",profileImageUrl:o.client.profileImageUrl||""})}catch(a){const i=a instanceof Error?a.message:"Failed to load profile";w(i),c.error(i)}finally{b(!1),setTimeout(()=>I(!0),50)}})()},[l,L]),r.useEffect(()=>{if(!J())return;(async()=>{try{k(!0);const i=await fetch("/api/client/history",{headers:{...K()}}),o=await i.json().catch(()=>({}));i.ok&&o.history&&T(o.history)}catch{}finally{k(!1)}})()},[]);const U=async()=>{if(!await z()){l("/employer-login");return}try{v(!0);const t=await C("/api/client-auth/me",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(s)}),a=await t.json().catch(()=>({}));if(!t.ok||!a.client)throw new Error(a.error||"Failed to update profile");W(null,a.client),h(a.client),c.success("Profile updated")}catch(t){c.error(t instanceof Error?t.message:"Failed to update profile")}finally{v(!1)}},R=async t=>{if(!t)return;if(!t.type.startsWith("image/")){c.error("Please select an image file");return}const a=new FileReader;a.onload=()=>{p(i=>({...i,profileImageUrl:String(a.result||"")}))},a.onerror=()=>c.error("Failed to read image"),a.readAsDataURL(t)};return F?e.jsxs(e.Fragment,{children:[e.jsx("style",{children:g}),e.jsx("div",{className:"cp-root",children:e.jsxs("div",{className:"cp-loader",children:[e.jsx("div",{className:"cp-loader-ring"}),e.jsx("span",{children:"Loading your profile…"})]})})]}):y?e.jsxs(e.Fragment,{children:[e.jsx("style",{children:g}),e.jsx("div",{className:"cp-root",children:e.jsxs("div",{className:"cp-loader",children:[e.jsx("span",{children:y||"We couldn't load your profile."}),e.jsx("button",{className:"cp-btn cp-btn--primary",onClick:()=>E(t=>t+1),children:"Retry"})]})})]}):e.jsxs(e.Fragment,{children:[e.jsx("style",{children:g}),e.jsxs("div",{className:"cp-root",children:[e.jsx("div",{className:"cp-orb cp-orb-1"}),e.jsx("div",{className:"cp-orb cp-orb-2"}),e.jsxs("div",{className:`cp-shell ${A?"cp-shell--in":""}`,children:[e.jsxs("div",{className:"cp-header",children:[e.jsx("div",{className:"cp-eyebrow",children:"Account"}),e.jsx("h1",{className:"cp-title",children:"Your Profile"}),e.jsx("p",{className:"cp-subtitle",children:"Keep your details current — they appear in requests, chats, and all agency correspondence."})]}),e.jsxs("div",{className:"cp-avatar-card",children:[e.jsxs("div",{className:"cp-avatar-wrap",children:[e.jsxs(O,{className:"cp-avatar",children:[e.jsx(Q,{src:s.profileImageUrl,alt:s.name||"Client"}),e.jsx($,{className:"cp-avatar-fallback",children:e.jsx(_,{size:28})})]}),e.jsxs("label",{className:"cp-camera-btn",title:"Change photo",children:[e.jsx(ee,{size:14}),e.jsx("input",{type:"file",accept:"image/*",className:"hidden",onChange:t=>{var a;return void R((a=t.target.files)==null?void 0:a[0])}})]}),e.jsx("div",{className:"cp-avatar-ring"})]}),e.jsxs("div",{className:"cp-avatar-meta",children:[e.jsx("p",{className:"cp-avatar-name",children:s.name||"Your Name"}),s.company&&e.jsx("p",{className:"cp-avatar-company",children:s.company}),u&&e.jsxs("p",{className:"cp-member-badge",children:["Member since ",new Date(u.createdAt).toLocaleDateString("en-US",{month:"long",year:"numeric"})]})]})]}),e.jsx("div",{className:"cp-form-card",children:e.jsx("div",{className:"cp-form-grid",children:[{label:"Full Name",key:"name",type:"text",placeholder:"Jane Doe"},{label:"Company",key:"company",type:"text",placeholder:"Optional"},{label:"Phone",key:"phone",type:"tel",placeholder:"Optional"},{label:"Email",key:"email",type:"email",placeholder:"you@company.com"}].map(({label:t,key:a,type:i,placeholder:o},Y)=>e.jsxs("div",{className:"cp-field",style:{animationDelay:`${.1+Y*.07}s`},children:[e.jsx("label",{className:"cp-label",children:t}),i==="tel"?e.jsx(V,{value:s[a],onChange:x=>p(f=>({...f,[a]:x})),className:`${X} cp-input`}):e.jsx(G,{type:i,placeholder:o,value:s[a],onChange:x=>p(f=>({...f,[a]:x.target.value})),className:"cp-input"})]},a))})}),e.jsxs("div",{className:"cp-actions",children:[e.jsxs("button",{className:"cp-btn cp-btn--primary",onClick:()=>void U(),disabled:d,children:[d?e.jsx(ae,{size:16,className:"cp-spin"}):e.jsx(te,{size:16}),d?"Saving…":"Save Changes"]}),e.jsxs(H,{to:"/client/support-chat",className:"cp-btn cp-btn--ghost",children:[e.jsx(B,{size:16})," Messages"]})]})]})]})]})},g=`
  /* Tokens */
  :root {
    --teal:        #0E4E5E;
    --teal-mid:    #1a6678;
    --teal-light:  #e8f4f7;
    --amber:       #FCD34D;
    --amber-dark:  #e6b800;
    --amber-glow:  rgba(252,211,77,0.22);
    --white:       #ffffff;
    --off:         #f5f9fa;
    --border:      rgba(14,78,94,0.12);
    --text-main:   #0d2f38;
    --text-muted:  #000000;
    --radius-lg:   22px;
    --radius-md:   14px;
  }

  /* Root */
  .cp-root {
    position: relative;
    min-height: 100vh;
    background: linear-gradient(160deg, #e8f4f7 0%, #d0eaf1 50%, #f0f8fb 100%);
    display: flex;
    align-items: flex-start;
    justify-content: center;
    padding: 48px 16px 80px;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  /* Ambient orbs */
  .cp-orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(70px);
    pointer-events: none;
    animation: cp-drift 12s ease-in-out infinite alternate;
  }
  .cp-orb-1 {
    width: 420px; height: 420px;
    background: radial-gradient(circle, rgba(14,78,94,0.18), transparent 70%);
    top: -80px; right: -100px;
    animation-delay: 0s;
  }
  .cp-orb-2 {
    width: 340px; height: 340px;
    background: radial-gradient(circle, rgba(252,211,77,0.20), transparent 70%);
    bottom: 60px; left: -80px;
    animation-delay: -5s;
  }
  @keyframes cp-drift {
    from { transform: translate(0, 0) scale(1); }
    to   { transform: translate(30px, 20px) scale(1.08); }
  }

  /* Shell */
  .cp-shell {
    position: relative;
    width: 100%;
    max-width: 720px;
    display: flex;
    flex-direction: column;
    gap: 20px;
    opacity: 0;
    transform: translateY(24px);
    transition: opacity 0.55s cubic-bezier(.22,1,.36,1), transform 0.55s cubic-bezier(.22,1,.36,1);
  }
  .cp-shell--in {
    opacity: 1;
    transform: translateY(0);
  }

  /* Loader */
  .cp-loader {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 16px;
    height: 100vh;
    color: var(--teal);
    font-size: 0.95rem;
    font-weight: 500;
  }
  .cp-loader-ring {
    width: 44px; height: 44px;
    border: 3px solid var(--teal-light);
    border-top-color: var(--teal);
    border-radius: 50%;
    animation: cp-spin 0.9s linear infinite;
  }

  /* Header */
  .cp-header {
    text-align: center;
    padding: 0 8px 4px;
  }
  .cp-eyebrow {
    display: inline-block;
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: var(--amber-dark);
    background: var(--teal);
    padding: 4px 14px;
    border-radius: 100px;
    margin-bottom: 14px;
  }
  .cp-title {
    font-size: clamp(1.9rem, 5vw, 2.6rem);
    font-weight: 800;
    color: var(--teal);
    letter-spacing: -0.02em;
    line-height: 1.1;
    margin: 0 0 10px;
  }
  .cp-subtitle {
    font-size: 0.9rem;
    color: var(--text-muted);
    line-height: 1.6;
    margin: 0;
    max-width: 380px;
    margin-inline: auto;
  }

  /* Avatar card */
  .cp-avatar-card {
    background: var(--white);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 28px 24px;
    display: flex;
    align-items: center;
    gap: 20px;
    box-shadow: 0 2px 20px rgba(14,78,94,0.07);
    transition: box-shadow 0.3s;
  }
  .cp-avatar-card:hover {
    box-shadow: 0 6px 32px rgba(14,78,94,0.12);
  }
  .cp-avatar-wrap {
    position: relative;
    flex-shrink: 0;
  }
  .cp-avatar {
    width: 72px !important;
    height: 72px !important;
    border: 3px solid var(--amber);
    box-shadow: 0 0 0 3px var(--teal);
  }
  .cp-avatar-fallback {
    background: var(--teal-light) !important;
    color: var(--teal) !important;
  }
  .cp-avatar-ring {
    position: absolute;
    inset: -6px;
    border-radius: 50%;
    border: 2px dashed var(--amber);
    opacity: 0.5;
    animation: cp-rotate 18s linear infinite;
  }
  .cp-camera-btn {
    position: absolute;
    bottom: -2px;
    right: -2px;
    width: 28px; height: 28px;
    background: var(--amber);
    border: 2px solid var(--white);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--teal);
    transition: transform 0.2s, background 0.2s;
    z-index: 2;
  }
  .cp-camera-btn:hover {
    transform: scale(1.12);
    background: var(--amber-dark);
  }
  .cp-avatar-meta {
    min-width: 0;
  }
  .cp-avatar-name {
    font-size: 1.15rem;
    font-weight: 700;
    color: var(--text-main);
    margin: 0 0 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .cp-avatar-company {
    font-size: 0.85rem;
    color: var(--teal-mid);
    font-weight: 500;
    margin: 0 0 6px;
  }
  .cp-member-badge {
    display: inline-flex;
    align-items: center;
    font-size: 0.75rem;
    color: var(--text-muted);
    background: var(--teal-light);
    padding: 3px 10px;
    border-radius: 100px;
    margin: 0;
  }

  /* Form card */
  .cp-form-card {
    background: var(--white);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 28px 24px;
    box-shadow: 0 2px 20px rgba(14,78,94,0.07);
  }
  .cp-form-grid {
    display: grid;
    gap: 18px;
  }
  .cp-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    animation: cp-rise 0.4s both;
  }
  @keyframes cp-rise {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  .cp-label {
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--teal);
  }
  .cp-input {
    border-color: var(--border) !important;
    border-radius: var(--radius-md) !important;
    background: var(--off) !important;
    color: var(--text-main) !important;
    font-size: 0.95rem !important;
    height: 46px !important;
    transition: border-color 0.2s, box-shadow 0.2s, background 0.2s !important;
  }
  .cp-input:focus-within,
  .cp-input:focus {
    border-color: var(--teal) !important;
    background: var(--white) !important;
    box-shadow: 0 0 0 3px rgba(14,78,94,0.10) !important;
    outline: none !important;
  }

  /* Actions */
  .cp-actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  @media (min-width: 480px) {
    .cp-actions {
      flex-direction: row;
      flex-wrap: wrap;
    }
  }
  .cp-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0 22px;
    height: 46px;
    border-radius: 14px;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    text-decoration: none;
    border: none;
    transition: transform 0.15s, box-shadow 0.2s, background 0.2s;
    white-space: nowrap;
  }
  .cp-btn:active { transform: scale(0.97); }
  .cp-btn--primary {
    background: var(--teal);
    color: var(--amber);
    box-shadow: 0 4px 16px rgba(14,78,94,0.30);
    flex: 1 0 auto;
  }
  .cp-btn--primary:hover:not(:disabled) {
    background: var(--teal-mid);
    box-shadow: 0 6px 22px rgba(14,78,94,0.38);
    transform: translateY(-1px);
  }
  .cp-btn--primary:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
  .cp-btn--ghost {
    background: var(--white);
    color: var(--teal);
    border: 1.5px solid var(--border);
    box-shadow: 0 1px 6px rgba(14,78,94,0.06);
  }
  .cp-btn--ghost:hover {
    background: var(--teal-light);
    border-color: var(--teal);
    transform: translateY(-1px);
    box-shadow: 0 4px 14px rgba(14,78,94,0.10);
  }

  /* Utility */
  .cp-spin {
    animation: cp-spin 0.8s linear infinite;
  }
  @keyframes cp-spin {
    to { transform: rotate(360deg); }
  }
  @keyframes cp-rotate {
    to { transform: rotate(360deg); }
  }

  /* Reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .cp-orb, .cp-avatar-ring, .cp-spin, .cp-loader-ring { animation: none !important; }
    .cp-shell { transition: none !important; }
    .cp-field { animation: none !important; }
  }

  /* ── Activity Section ── */
  .cp-activity-section {
    background: var(--white);
    border-radius: var(--radius-lg);
    border: 1px solid var(--border);
    padding: 28px 24px;
    animation: cp-slideUp 0.5s cubic-bezier(.22,1,.36,1) both;
    animation-delay: 0.45s;
  }
  .cp-activity-header { margin-bottom: 20px; }
  .cp-activity-title {
    font-size: 22px; font-weight: 800; color: var(--text-main);
    margin: 4px 0 0;
  }
  .cp-activity-subtitle {
    font-size: 13px; color: var(--text-muted); margin: 4px 0 0;
  }
  .cp-activity-tabs {
    display: flex; gap: 6px; margin-bottom: 20px;
    background: var(--off); border-radius: 14px; padding: 4px;
  }
  .cp-activity-tab {
    flex: 1; padding: 10px 16px; border-radius: 11px;
    font-size: 13px; font-weight: 700; cursor: pointer;
    border: none; background: transparent; color: var(--text-muted);
    transition: all 0.2s ease;
  }
  .cp-activity-tab--active {
    background: var(--teal); color: var(--white);
    box-shadow: 0 2px 8px rgba(14,78,94,0.25);
  }
  .cp-activity-content { min-height: 120px; }
  .cp-activity-skeleton { display: flex; flex-direction: column; gap: 10px; }
  .cp-activity-skeleton-card {
    height: 80px; border-radius: 14px; background: var(--off);
    animation: cp-pulse 1.5s ease-in-out infinite;
  }
  @keyframes cp-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.5; } }
  .cp-activity-empty {
    text-align: center; padding: 32px 16px;
    display: flex; flex-direction: column; align-items: center; gap: 8px;
  }
  .cp-activity-empty-icon { color: var(--teal); opacity: 0.5; }
  .cp-activity-empty-title {
    font-size: 16px; font-weight: 800; color: var(--text-main); margin: 0;
  }
  .cp-activity-empty-text {
    font-size: 13px; color: var(--text-muted); margin: 0; max-width: 280px;
  }
  .cp-activity-request-list { display: flex; flex-direction: column; gap: 8px; }
  .cp-activity-detail {
    margin-top: 16px; padding: 20px; border-radius: 14px;
    border: 1px solid var(--border); background: var(--off);
  }
  .cp-activity-detail-label {
    font-size: 10px; font-weight: 800; text-transform: uppercase;
    letter-spacing: 0.12em; color: var(--text-muted); margin: 0 0 4px;
  }
  .cp-activity-detail-title {
    font-size: 18px; font-weight: 800; color: var(--text-main); margin: 0 0 12px;
  }
  .cp-activity-detail-actions {
    display: flex; gap: 8px; margin-top: 16px; flex-wrap: wrap;
  }
  .cp-activity-maid-list { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
  .cp-activity-maid-card {
    display: flex; align-items: center; gap: 10px;
    padding: 10px; border-radius: 11px; border: 1px solid var(--border);
    text-decoration: none; transition: background 0.15s;
  }
  .cp-activity-maid-card:hover { background: var(--off); }
  .cp-activity-maid-avatar {
    width: 36px; height: 36px; border-radius: 10px;
    background: var(--teal-light); color: var(--teal);
    display: flex; align-items: center; justify-content: center;
    font-size: 14px; font-weight: 800; flex-shrink: 0;
  }
  .cp-activity-maid-info { min-width: 0; }
  .cp-activity-maid-name {
    font-size: 13px; font-weight: 700; color: var(--text-main); margin: 0;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .cp-activity-maid-meta { font-size: 11px; color: var(--text-muted); margin: 2px 0 0; }
  .cp-activity-search {
    position: relative; margin-bottom: 12px;
  }
  .cp-activity-search-icon {
    position: absolute; left: 12px; top: 50%; transform: translateY(-50%);
    color: var(--text-muted); pointer-events: none;
  }
  .cp-activity-search-input {
    width: 100%; padding: 10px 12px 10px 34px;
    border-radius: 11px; border: 1.5px solid var(--border);
    font-size: 13px; font-weight: 600; color: var(--text-main);
    background: var(--white); outline: none; transition: border-color 0.2s;
  }
  .cp-activity-search-input:focus { border-color: var(--teal); }
  .cp-activity-search-input::placeholder { color: var(--text-muted); font-weight: 400; }
  .cp-activity-tx-list { display: flex; flex-direction: column; gap: 10px; }
  .cp-activity-tx-card {
    padding: 16px; border-radius: 14px;
    border: 1px solid var(--border); background: var(--white);
  }
  .cp-activity-tx-header {
    display: flex; justify-content: space-between; align-items: flex-start;
    margin-bottom: 8px;
  }
  .cp-activity-tx-label {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 0.12em; color: var(--text-muted); margin: 0;
  }
  .cp-activity-tx-name {
    font-size: 16px; font-weight: 800; color: var(--text-main); margin: 2px 0 0;
  }
  .cp-activity-tx-ref { font-size: 11px; color: var(--text-muted); margin: 2px 0 0; }
  .cp-activity-tx-badge {
    display: inline-flex; align-items: center; padding: 3px 10px;
    border-radius: 99px; font-size: 11px; font-weight: 700; border: 1px solid;
    flex-shrink: 0;
  }
  .cp-activity-tx-meta {
    display: flex; gap: 16px; font-size: 12px; color: var(--text-muted);
    margin-bottom: 10px;
  }
  .cp-activity-tx-meta span { display: flex; align-items: center; gap: 4px; }
  .cp-activity-tx-actions { display: flex; gap: 8px; }
  .cp-btn--sm { padding: 8px 16px !important; font-size: 12px !important; }
`;export{Se as default};
