import{r as l,j as e}from"./react-vendor-GT99tIwz.js";import{c as O,X as $,E as h,I as w,F as U,x as _,U as N,S as f,H as A,t as Y,o as L,J as V,K as X,M as T,L as R}from"./index-C2WPZVc9.js";import{L as k}from"./router-D5dd3fo2.js";import{E as J}from"./eye-oO94LKzW.js";import{E as K}from"./eye-off-Tun3viwS.js";import{C as g}from"./camera-Cewa7pBf.js";import{S as m}from"./shield-dix8HWNt.js";import{I as z}from"./image-BZQnwQ63.js";import{P as Q}from"./printer-bSUB9Wto.js";import{G as Z}from"./globe-XW-uCL_I.js";import"./query-_pkXeNo7.js";import"./supabase-BkBBw7Nv.js";/**
 * @license lucide-react v0.462.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ee=O("SquarePen",[["path",{d:"M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7",key:"1m0v6g"}],["path",{d:"M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z",key:"ohrbg2"}]]),ae=()=>{const[a,i]=l.useState(typeof window<"u"?window.innerWidth:1280);return l.useEffect(()=>{const s=()=>i(window.innerWidth);return window.addEventListener("resize",s),()=>window.removeEventListener("resize",s)},[]),a},S=`
  :root {
    --teal:        #0E4E5E;
    --teal-dark:   #093845;
    --teal-deeper: #061d26;
    --teal-mid:    #155f72;
    --teal-light:  #1a7a91;
    --teal-mist:   #dff0f4;
    --teal-pale:   #eef8fb;
    --gold:        #FCD34D;
    --gold-deep:   #e8b800;
    --gold-warm:   #fde68a;
    --gold-pale:   #fffbeb;
    --ink:         #0b1c22;
    --mid:         #3d5c66;
    --soft:        #7a9daa;
    --border:      #cbe6ed;
    --surface:     #ffffff;
    --bg:          #f4fafc;
    --font-serif:  Georgia, 'Times New Roman', serif;
    --font-mono:   'SF Mono', 'Fira Mono', 'Consolas', monospace;
    --font-sans:   system-ui, -apple-system, sans-serif;
    --radius:      12px;
    --radius-lg:   18px;
    --shadow-sm:   0 1px 4px rgba(14,78,94,.06);
    --shadow:      0 3px 14px rgba(14,78,94,.09);
    --shadow-lg:   0 10px 36px rgba(14,78,94,.14);
  }

  .ap2 * { box-sizing: border-box; }

  @keyframes ap2-fadeup {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: none; }
  }
  @keyframes ap2-spin { to { transform: rotate(360deg); } }
  @keyframes ap2-pulse {
    0%,100% { opacity: 1; transform: scale(1); }
    50%      { opacity: .5; transform: scale(.65); }
  }

  .ap2-fadein { animation: ap2-fadeup .38s ease both; }

  /* ── Card ── */
  .ap2-card {
    background: var(--surface);
    border-radius: var(--radius-lg);
    border: 1.5px solid var(--border);
    box-shadow: var(--shadow-sm);
    overflow: hidden;
  }

  /* ── Section header ── */
  .ap2-section-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 13px 20px;
    border-bottom: 1.5px solid var(--border);
    background: linear-gradient(135deg, #fafeff 0%, #f0f8fb 100%);
  }
  .ap2-section-head-left {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .ap2-section-icon {
    width: 32px; height: 32px;
    border-radius: 9px;
    background: var(--teal-pale);
    border: 1.5px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }
  .ap2-section-title {
    font-family: var(--font-serif);
    font-size: 15px;
    font-weight: 700;
    color: var(--ink);
    letter-spacing: -.015em;
  }
  .ap2-count-badge {
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 700;
    padding: 2px 9px;
    border-radius: 100px;
    background: var(--teal-mist);
    color: var(--teal);
    border: 1px solid var(--border);
  }

  /* ── Contact rows ── */
  .ap2-info-row {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--teal-pale);
  }
  .ap2-info-row:last-child { border-bottom: none; }
  .ap2-info-icon {
    width: 30px; height: 30px;
    border-radius: 8px;
    background: var(--teal-pale);
    border: 1px solid var(--border);
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    margin-top: 1px;
  }
  .ap2-info-label {
    font-family: var(--font-mono);
    font-size: 9px;
    font-weight: 700;
    letter-spacing: .12em;
    text-transform: uppercase;
    color: var(--soft);
    margin: 0 0 2px;
    line-height: 1;
  }
  .ap2-info-value {
    font-family: var(--font-sans);
    font-size: 13px;
    color: var(--mid);
    font-weight: 600;
    margin: 0;
    line-height: 1.55;
    word-break: break-word;
  }
  .ap2-info-link {
    font-family: var(--font-sans);
    font-size: 13px;
    color: var(--teal);
    font-weight: 600;
    text-decoration: none;
    line-height: 1.55;
    word-break: break-word;
    transition: color .15s;
  }
  .ap2-info-link:hover { color: var(--teal-mid); text-decoration: underline; }

  /* ── Action buttons ── */
  .ap2-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 700;
    padding: 9px 17px;
    border-radius: 10px;
    text-decoration: none;
    cursor: pointer;
    border: none;
    transition: transform .14s ease, box-shadow .14s ease, background .14s ease;
    line-height: 1;
    white-space: nowrap;
  }
  .ap2-btn:hover { transform: translateY(-1px); box-shadow: 0 4px 16px rgba(14,78,94,.18); }

  .ap2-btn--ghost {
    background: rgba(255,255,255,.12);
    color: #fff;
    border: 1.5px solid rgba(255,255,255,.25);
  }
  .ap2-btn--ghost:hover { background: rgba(255,255,255,.2); box-shadow: none; }

  .ap2-btn--gold {
    background: var(--gold);
    color: var(--teal-deeper);
  }
  .ap2-btn--gold:hover { background: var(--gold-warm); box-shadow: 0 6px 20px rgba(252,211,77,.3); }

  .ap2-btn--teal {
    background: var(--teal);
    color: #fff;
  }
  .ap2-btn--teal:hover { background: var(--teal-dark); }

  .ap2-btn--outline {
    background: var(--teal-pale);
    color: var(--teal);
    border: 1.5px solid var(--border);
  }
  .ap2-btn--outline:hover { background: var(--teal-mist); box-shadow: var(--shadow-sm); }

  /* ── Gallery ── */
  .ap2-gallery-thumb {
    aspect-ratio: 1;
    overflow: hidden;
    border-radius: 10px;
    border: 1.5px solid var(--border);
    background: var(--bg);
    cursor: pointer;
    padding: 0;
    transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
  }
  .ap2-gallery-thumb:hover {
    transform: scale(1.05);
    box-shadow: 0 8px 28px rgba(14,78,94,.2);
    border-color: var(--teal-light);
  }

  /* ── Table ── */
  .ap2-table-row:hover { background: var(--teal-pale) !important; }

  /* ── Testimonials ── */
  .ap2-testimonial:nth-child(even) { background: var(--bg); }
  .ap2-testimonial:nth-child(odd)  { background: var(--surface); }

  /* ── Empty state ── */
  .ap2-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 40px 20px;
    gap: 10px;
    text-align: center;
  }
  .ap2-empty-icon {
    width: 48px; height: 48px;
    border-radius: 13px;
    background: var(--teal-pale);
    border: 1.5px solid var(--border);
    display: flex; align-items: center; justify-content: center;
  }
  .ap2-empty-text {
    font-family: var(--font-sans);
    font-size: 13px;
    color: var(--soft);
    font-weight: 600;
    margin: 0;
  }

  /* ── Lightbox ── */
  .ap2-lightbox {
    position: fixed; inset: 0; z-index: 9999;
    display: flex; align-items: center; justify-content: center;
    background: rgba(6,29,38,.93);
    animation: ap2-fadeup .2s ease both;
  }

  /* ── Ledger stat strip ── */
  .ap2-ledger {
    display: flex;
    align-items: stretch;
    background: var(--surface);
    border: 1.5px solid var(--border);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-sm);
    overflow: hidden;
  }
  .ap2-ledger-cell {
    flex: 1;
    padding: 18px 14px 16px;
    border-right: 1px solid var(--border);
    display: flex;
    flex-direction: column;
    gap: 6px;
    transition: background .15s;
    min-width: 0;
  }
  .ap2-ledger-cell:last-child { border-right: none; }
  .ap2-ledger-cell:hover { background: var(--teal-pale); }
  .ap2-ledger-label {
    font-family: var(--font-mono);
    font-size: 9px;
    font-weight: 700;
    letter-spacing: .12em;
    text-transform: uppercase;
    color: var(--soft);
    line-height: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ap2-ledger-value {
    font-family: var(--font-serif);
    font-size: 28px;
    font-weight: 800;
    line-height: 1;
    letter-spacing: -.03em;
    color: var(--teal);
  }
  .ap2-ledger-icon {
    width: 20px; height: 20px;
    color: var(--soft);
    flex-shrink: 0;
  }
  .ap2-ledger-icon-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  /* ── Gold dot indicator ── */
  .ap2-live-dot {
    width: 7px; height: 7px;
    border-radius: 50%;
    background: var(--gold);
    animation: ap2-pulse 2.2s ease-in-out infinite;
    flex-shrink: 0;
  }

  /* ── Star rating ── */
  .ap2-stars { display: flex; gap: 2px; }

  @media (prefers-reduced-motion: reduce) {
    .ap2-fadein { animation: none; }
    .ap2-live-dot { animation: none; }
  }
`,d=({children:a,style:i})=>e.jsx("div",{className:"ap2-card",style:i,children:a}),c=({icon:a,title:i,count:s})=>e.jsxs("div",{className:"ap2-section-head",children:[e.jsxs("div",{className:"ap2-section-head-left",children:[e.jsx("div",{className:"ap2-section-icon",children:e.jsx(a,{size:15,color:"var(--teal)"})}),e.jsx("span",{className:"ap2-section-title",children:i})]}),s!==void 0&&e.jsx("span",{className:"ap2-count-badge",children:s})]}),n=({icon:a,label:i,value:s,href:p})=>s?e.jsxs("div",{className:"ap2-info-row",children:[e.jsx("div",{className:"ap2-info-icon",children:e.jsx(a,{size:14,color:"var(--teal)"})}),e.jsxs("div",{style:{minWidth:0,flex:1},children:[e.jsx("p",{className:"ap2-info-label",children:i}),p?e.jsx("a",{href:p,target:"_blank",rel:"noreferrer",className:"ap2-info-link",children:s}):e.jsx("p",{className:"ap2-info-value",children:s})]})]}):null,x=({icon:a,message:i})=>e.jsxs("div",{className:"ap2-empty",children:[e.jsx("div",{className:"ap2-empty-icon",children:e.jsx(a,{size:20,color:"var(--teal)"})}),e.jsx("p",{className:"ap2-empty-text",children:i})]}),H=({company:a})=>{var i;return e.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:14},children:[e.jsxs(d,{children:[e.jsx(c,{icon:L,title:"Contact Details"}),e.jsxs("div",{style:{padding:"6px 18px 12px"},children:[e.jsx(n,{icon:h,label:"Company",value:a.company_name}),e.jsx(n,{icon:N,label:"Contact Person",value:a.contact_person}),e.jsx(n,{icon:L,label:"Phone",value:a.contact_phone,href:`tel:${a.contact_phone}`}),e.jsx(n,{icon:V,label:"Email",value:a.contact_email,href:`mailto:${a.contact_email}`}),e.jsx(n,{icon:Q,label:"Fax",value:a.contact_fax}),e.jsx(n,{icon:Z,label:"Website",value:a.contact_website,href:a.contact_website}),e.jsx(n,{icon:X,label:"Facebook",value:a.social_facebook,href:a.social_facebook}),e.jsx(n,{icon:_,label:"WhatsApp",value:a.social_whatsapp_number,href:`https://wa.me/${(i=a.social_whatsapp_number)==null?void 0:i.replace(/\D/g,"")}`})]})]}),e.jsxs(d,{children:[e.jsx(c,{icon:T,title:"Location"}),e.jsxs("div",{style:{padding:"6px 18px 12px"},children:[e.jsx(n,{icon:T,label:"Address",value:[a.address_line1,a.address_line2,a.postal_code,a.country].filter(Boolean).join(", ")||void 0}),e.jsx(n,{icon:R,label:"Office Hours",value:a.office_hours_regular}),e.jsx(n,{icon:R,label:"Other Hours",value:a.office_hours_other})]})]}),e.jsxs(d,{children:[e.jsx(c,{icon:m,title:"Registration"}),e.jsxs("div",{style:{padding:"6px 18px 12px"},children:[e.jsx(n,{icon:m,label:"License No.",value:a.license_no}),e.jsx(n,{icon:h,label:"Short Name",value:a.short_name})]})]})]})},te=[{key:"totalMaids",label:"Total Maids",icon:N},{key:"publicMaids",label:"Public",icon:J},{key:"hiddenMaids",label:"Hidden",icon:K},{key:"maidsWithPhotos",label:"With Photos",icon:g},{key:"totalEnquiries",label:"Enquiries",icon:_},{key:"momPersonnel",label:"MOM Staff",icon:m},{key:"testimonials",label:"Reviews",icon:f},{key:"galleryImages",label:"Gallery",icon:z}],he=()=>{const[a,i]=l.useState(null),[s,p]=l.useState([]),[b,q]=l.useState([]),[I,D]=l.useState(null),[G,C]=l.useState(!0),[E,W]=l.useState(null),[F,u]=l.useState(null),M=ae(),r=M<768,v=M<1100,B=async()=>{try{const t=await fetch("/api/company/profile-summary",{headers:A(),signal:AbortSignal.timeout(1e4)});if(!t.ok)return;const o=await t.json().catch(()=>({}));D({publicMaids:o.publicMaids??0,hiddenMaids:o.hiddenMaids??0,totalMaids:o.totalMaids??0,maidsWithPhotos:o.maidsWithPhotos??0,enquiries:o.enquiries??0,unreadEnquiries:o.unreadEnquiries??o.enquiries??0,totalEnquiries:o.totalEnquiries??0,momPersonnel:o.momPersonnel??0,testimonials:o.testimonials??0,galleryImages:o.galleryImages??0})}catch{}},P=async()=>{try{C(!0),W(null),B();const t=await fetch("/api/company",{headers:A(),signal:AbortSignal.timeout(2e4)}),o=await t.json().catch(()=>({}));if(!t.ok||!o.companyProfile)throw new Error(o.error||"Failed to load profile");i(o.companyProfile),p(o.momPersonnel??[]),q(o.testimonials??[])}catch(t){const o=t instanceof Error?t.message:"Failed to load";W(o),Y.error(o)}finally{C(!1)}};if(l.useEffect(()=>{P()},[]),G)return e.jsxs("div",{style:{display:"flex",height:"20rem",alignItems:"center",justifyContent:"center"},children:[e.jsx("style",{children:S}),e.jsxs("div",{style:{display:"flex",flexDirection:"column",alignItems:"center",gap:14},children:[e.jsx("div",{style:{width:40,height:40,borderRadius:"50%",border:"3.5px solid var(--teal-mist)",borderTopColor:"var(--teal)",animation:"ap2-spin .75s linear infinite"}}),e.jsx("span",{style:{fontFamily:"var(--font-sans)",fontSize:14,color:"var(--mid)",fontWeight:600},children:"Loading profile…"})]})]});if(E||!a)return e.jsxs("div",{style:{display:"flex",height:"20rem",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14},children:[e.jsx("style",{children:S}),e.jsx("p",{style:{fontFamily:"var(--font-sans)",fontSize:14,color:"#dc2626",fontWeight:700,margin:0},children:E||"Failed to load profile"}),e.jsx("button",{onClick:()=>void P(),className:"ap2-btn ap2-btn--outline",style:{fontSize:13},children:"Retry"})]});const y=a.gallery_image_data_urls??[];return e.jsxs("div",{className:"ap2 ap2-fadein",style:{display:"flex",flexDirection:"column",gap:14,color:"var(--ink)",lineHeight:1.7,fontFamily:"var(--font-sans)",background:"var(--bg)"},children:[e.jsx("style",{children:S}),F&&e.jsx("div",{className:"ap2-lightbox",onClick:()=>u(null),children:e.jsxs("div",{style:{position:"relative"},onClick:t=>t.stopPropagation(),children:[e.jsx("img",{src:F,alt:"Gallery preview",style:{maxHeight:"90vh",maxWidth:"92vw",borderRadius:14,objectFit:"contain",display:"block"}}),e.jsx("button",{onClick:()=>u(null),style:{position:"absolute",top:-14,right:-14,width:34,height:34,borderRadius:"50%",background:"#fff",border:"none",cursor:"pointer",display:"flex",alignItems:"center",justifyContent:"center",boxShadow:"0 2px 10px rgba(0,0,0,.3)"},children:e.jsx($,{size:15,color:"#111"})})]})}),e.jsxs("div",{style:{background:"var(--teal-deeper)",borderRadius:"var(--radius-lg)",overflow:"hidden",position:"relative",boxShadow:"var(--shadow-lg)"},children:[e.jsx("div",{style:{position:"absolute",inset:0,backgroundImage:"radial-gradient(circle, rgba(255,255,255,.055) 1px, transparent 1px)",backgroundSize:"28px 28px",pointerEvents:"none",zIndex:0}}),e.jsx("div",{style:{position:"absolute",top:0,left:0,right:0,height:"3px",background:"linear-gradient(90deg, transparent 0%, var(--gold) 30%, #fde68a 60%, transparent 100%)",zIndex:2}}),e.jsx("div",{style:{position:"absolute",inset:0,background:"linear-gradient(155deg, transparent 50%, rgba(14,78,94,.35) 100%)",zIndex:0,pointerEvents:"none"}}),e.jsx("div",{style:{position:"absolute",right:"-1%",bottom:"-18%",fontSize:"clamp(120px, 14vw, 200px)",fontFamily:"var(--font-serif)",fontWeight:900,color:"transparent",WebkitTextStroke:"1.5px rgba(255,255,255,.05)",lineHeight:1,userSelect:"none",pointerEvents:"none",zIndex:0,letterSpacing:"-.04em"},"aria-hidden":"true",children:a.short_name||"AG"}),e.jsxs("div",{style:{position:"relative",zIndex:1,padding:r?"22px 18px 24px":"28px 32px 30px",display:"flex",flexDirection:r?"column":"row",alignItems:r?"flex-start":"center",justifyContent:"space-between",gap:20},children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:r?14:20},children:[e.jsx("div",{style:{width:r?64:80,height:r?64:80,borderRadius:16,border:"2px solid rgba(252,211,77,.35)",background:"rgba(255,255,255,.1)",display:"flex",alignItems:"center",justifyContent:"center",overflow:"hidden",flexShrink:0,boxShadow:"0 4px 20px rgba(0,0,0,.25)"},children:a.logo_data_url?e.jsx("img",{src:a.logo_data_url,alt:"Agency logo",style:{width:"100%",height:"100%",objectFit:"contain"}}):e.jsx(h,{size:r?26:34,color:"rgba(255,255,255,.4)"})}),e.jsxs("div",{children:[e.jsxs("div",{style:{fontFamily:"var(--font-mono)",fontSize:9,fontWeight:700,letterSpacing:".14em",textTransform:"uppercase",color:"var(--gold)",marginBottom:6,display:"flex",alignItems:"center",gap:8},children:[e.jsx("span",{className:"ap2-live-dot"}),"MOM Licensed Agency"]}),e.jsx("h1",{style:{fontFamily:"var(--font-serif)",fontSize:r?20:26,fontWeight:800,color:"#fff",margin:"0 0 10px",lineHeight:1.12,letterSpacing:"-.025em"},children:a.company_name||"Agency Profile"}),e.jsxs("div",{style:{display:"flex",flexWrap:"wrap",gap:8,alignItems:"center"},children:[e.jsxs("span",{style:{fontFamily:"var(--font-mono)",fontSize:11,fontWeight:700,padding:"4px 12px",borderRadius:6,background:"rgba(252,211,77,.15)",color:"var(--gold-warm)",border:"1px solid rgba(252,211,77,.3)",letterSpacing:".06em",textTransform:"uppercase"},children:["Lic. ",a.license_no||"N/A"]}),a.short_name&&e.jsx("span",{style:{fontFamily:"var(--font-sans)",fontSize:13,color:"rgba(255,255,255,.55)",fontWeight:600},children:a.short_name})]})]})]}),e.jsxs("div",{style:{display:"flex",flexWrap:"wrap",gap:8},children:[e.jsxs(k,{to:w("/agency-profile/edit"),className:"ap2-btn ap2-btn--ghost",children:[e.jsx(ee,{size:13})," Edit Profile"]}),e.jsxs(k,{to:w("/employment-contracts"),className:"ap2-btn ap2-btn--ghost",children:[e.jsx(U,{size:13})," Contracts"]}),e.jsxs(k,{to:w("/chat-support"),className:"ap2-btn ap2-btn--gold",children:[e.jsx(_,{size:13})," Chat"]})]})]})]}),I&&e.jsx("div",{className:"ap2-ledger",style:{display:"grid",gridTemplateColumns:r?"repeat(4, 1fr)":"repeat(8, 1fr)",gap:0},children:te.map(({key:t,label:o,icon:j})=>e.jsxs("div",{className:"ap2-ledger-cell",children:[e.jsxs("div",{className:"ap2-ledger-icon-row",children:[e.jsx("span",{className:"ap2-ledger-label",children:o}),e.jsx(j,{className:"ap2-ledger-icon",size:14})]}),e.jsx("span",{className:"ap2-ledger-value",children:I[t]})]},t))}),e.jsxs("div",{style:{display:"grid",gridTemplateColumns:r||v?"1fr":"1fr 290px",gap:14,alignItems:"start"},children:[e.jsxs("div",{style:{display:"flex",flexDirection:"column",gap:14},children:[e.jsxs(d,{children:[e.jsx(c,{icon:g,title:"Introduction Video"}),e.jsx("div",{style:{padding:16},children:a.intro_video_data_url?e.jsxs("div",{style:{borderRadius:12,overflow:"hidden",border:"1.5px solid var(--border)"},children:[e.jsxs("div",{style:{padding:"10px 16px",background:"var(--teal-deeper)",display:"flex",alignItems:"center",justifyContent:"space-between"},children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8},children:[e.jsx(g,{size:14,color:"var(--gold)"}),e.jsx("span",{style:{fontFamily:"var(--font-sans)",fontSize:13,fontWeight:700,color:"#fff"},children:"Agency Introduction"})]}),e.jsx("span",{style:{fontFamily:"var(--font-mono)",fontSize:9,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",background:"rgba(252,211,77,.15)",color:"var(--gold)",border:"1px solid rgba(252,211,77,.28)",padding:"3px 9px",borderRadius:4},children:"PREVIEW"})]}),e.jsx("video",{controls:!0,style:{display:"block",width:"100%",maxHeight:300,background:"#000"},src:a.intro_video_data_url})]}):e.jsx(x,{icon:g,message:"No introduction video uploaded yet"})})]}),e.jsxs(d,{children:[e.jsx(c,{icon:h,title:"About Us"}),e.jsx("div",{style:{padding:"18px 22px"},children:a.about_us?e.jsx("p",{style:{margin:0,fontFamily:"var(--font-sans)",fontSize:14,lineHeight:1.85,color:"var(--mid)",whiteSpace:"pre-wrap",fontWeight:500},children:a.about_us}):e.jsx("p",{style:{margin:0,fontSize:14,color:"var(--soft)",fontStyle:"italic",fontFamily:"var(--font-sans)"},children:"No about us content has been added yet."})})]}),e.jsxs(d,{children:[e.jsx(c,{icon:z,title:"Gallery",count:y.length}),y.length===0?e.jsx(x,{icon:z,message:"No gallery images uploaded yet"}):e.jsx("div",{style:{display:"grid",gridTemplateColumns:`repeat(auto-fill, minmax(${r?80:100}px, 1fr))`,gap:8,padding:14},children:y.map((t,o)=>e.jsx("button",{type:"button",className:"ap2-gallery-thumb",onClick:()=>u(t),children:e.jsx("img",{src:t,alt:`Gallery ${o+1}`,style:{width:"100%",height:"100%",objectFit:"cover",display:"block"}})},`${t.slice(-10)}-${o}`))})]}),e.jsxs("div",{style:{display:"grid",gridTemplateColumns:r?"1fr":"1fr 1fr",gap:14,alignItems:"start"},children:[e.jsxs(d,{children:[e.jsx(c,{icon:m,title:"MOM Personnel",count:s.length}),s.length===0?e.jsx(x,{icon:N,message:"No MOM personnel added yet"}):e.jsx("div",{style:{overflowX:"auto"},children:e.jsxs("table",{style:{width:"100%",borderCollapse:"collapse"},children:[e.jsx("thead",{children:e.jsx("tr",{style:{background:"var(--teal-pale)",borderBottom:"1.5px solid var(--border)"},children:["#","Name","Reg. No."].map(t=>e.jsx("th",{style:{padding:"9px 14px",textAlign:"left",fontFamily:"var(--font-mono)",fontSize:9,fontWeight:700,letterSpacing:".1em",textTransform:"uppercase",color:"var(--soft)",whiteSpace:"nowrap"},children:t},t))})}),e.jsx("tbody",{children:s.map((t,o)=>e.jsxs("tr",{className:"ap2-table-row",style:{borderBottom:"1px solid var(--teal-pale)"},children:[e.jsx("td",{style:{padding:"11px 14px",fontFamily:"var(--font-mono)",fontSize:11,color:"var(--soft)",fontWeight:700},children:String(o+1).padStart(2,"0")}),e.jsx("td",{style:{padding:"11px 14px",fontSize:13,fontWeight:700,color:"var(--ink)",fontFamily:"var(--font-sans)"},children:t.name}),e.jsx("td",{style:{padding:"11px 14px",fontFamily:"var(--font-mono)",fontSize:12,color:"var(--mid)",fontWeight:600},children:t.registration_number})]},t.id))})]})})]}),e.jsxs(d,{children:[e.jsx(c,{icon:f,title:"Testimonials",count:b.length}),b.length===0?e.jsx(x,{icon:f,message:"No testimonials added yet"}):e.jsx("div",{style:{maxHeight:340,overflowY:"auto"},children:b.map(t=>e.jsxs("div",{className:"ap2-testimonial",style:{padding:"14px 18px",borderBottom:"1px solid var(--teal-pale)"},children:[e.jsxs("div",{style:{display:"flex",alignItems:"center",gap:8,marginBottom:6},children:[e.jsx("div",{className:"ap2-stars",children:[...Array(5)].map((o,j)=>e.jsx(f,{size:11,fill:"var(--gold-deep)",color:"var(--gold-deep)"},j))}),e.jsx("span",{style:{fontFamily:"var(--font-sans)",fontSize:13,fontWeight:800,color:"var(--ink)"},children:t.author})]}),e.jsx("p",{style:{margin:0,fontFamily:"var(--font-sans)",fontSize:13,color:"var(--mid)",lineHeight:1.75,fontWeight:500},children:t.message})]},t.id))})]})]}),(r||v)&&e.jsx(H,{company:a})]}),!r&&!v&&e.jsx(H,{company:a})]})]})};export{he as default};
