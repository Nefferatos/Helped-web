import{r as l,j as e}from"./react-vendor-GT99tIwz.js";import{a as _,u as R,L as S}from"./router-D5dd3fo2.js";import{bd as V,I as z,ai as L,E as x,F as E,aX as C,O as U,C as Y,Q as q,be as A,bk as F,t as n}from"./index-CLORkzkV.js";import{K as I}from"./key-round-BIY4GU_k.js";import{U as P}from"./user-DUiZyetF.js";import{Z as X}from"./zap-BeH7ap_2.js";import{E as J}from"./eye-off-BTfLzhGv.js";import{E as G}from"./eye-qPpKVVAl.js";import{S as K}from"./shield-DsLSbx-C.js";import"./query-_pkXeNo7.js";import"./supabase-BkBBw7Nv.js";const M=({length:g=6,value:p,onChange:u,disabled:v})=>{const h=l.useMemo(()=>{const d=(p||"").replace(/\D+/g,"").slice(0,g);return Array.from({length:g},(c,o)=>d[o]??"")},[g,p]),y=(d,c)=>{const o=[...h];o[d]=c.replace(/\D+/g,"").slice(-1),u(o.join(""))};return e.jsx("div",{className:"flex items-center justify-between gap-2",children:h.map((d,c)=>e.jsx("input",{inputMode:"numeric",autoComplete:c===0?"one-time-code":"off",value:d,disabled:v,onChange:o=>y(c,o.target.value),className:"h-11 w-11 rounded-lg border bg-background text-center text-lg font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"},`otp-${c}`))})},Z="/assets/maid_agency_logo_81-l0rGGpr_.jpg",$=[{text:"Browse maid profiles",icon:"01"},{text:"Filter by experience, skills and nationality",icon:"02"},{text:"Save and compare shortlisted profiles",icon:"03"},{text:"Submit a maid request to the agency",icon:"04"},{text:"Get ongoing support throughout the process",icon:"05"}],H=[{icon:x,label:"Rigorously vetted",desc:"Multi-stage screening for trustworthy candidates"},{icon:P,label:"Smart matching",desc:"Find helpers suited to your household needs"},{icon:E,label:"Ongoing support",desc:"Continued guidance and after-placement care"}],Q=[{icon:E,label:"A straightforward process",desc:"Browse, shortlist and send a maid request"}];function pe({embedded:g=!1}){const p=_(),u=R(),v=g||u.pathname.startsWith("/client/"),[h,y]=l.useState(""),[d,c]=l.useState(""),[o,f]=l.useState(null),[s,m]=l.useState(!1),[k,W]=l.useState(!1),b="agency_pending_verification",[i,D]=l.useState(()=>{try{const a=sessionStorage.getItem(b);return a?JSON.parse(a):null}catch{return null}}),[j,w]=l.useState(""),N=a=>{a?sessionStorage.setItem(b,JSON.stringify(a)):sessionStorage.removeItem(b),D(a)};l.useEffect(()=>{V()&&(sessionStorage.removeItem(b),p(z("/dashboard")))},[p]);const T=async a=>{a.preventDefault();try{m(!0);const r=await fetch("/api/agency-auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:h,password:d})}),t=await r.json().catch(()=>({}));if(r.status===403&&t.requiresConfirmation&&t.email){A(),N({email:t.email,delivery:t.delivery,devCode:t.devConfirmationCode});return}if(!r.ok||!t.token||!t.admin)throw new Error(t.error||"Agency admin authentication failed");F(t.token,t.admin),n.success("Agency admin logged in"),p(z("/dashboard"))}catch(r){A(),n.error(r instanceof Error?r.message:"Unable to continue")}finally{m(!1)}},B=async a=>{if(a.preventDefault(),!!i){if(j.length<6){n.error("Please enter the full 6-digit code");return}try{m(!0);const r=await fetch("/api/agency-auth/confirm",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:i.email,code:j.trim()})}),t=await r.json().catch(()=>({}));if(!r.ok||!t.token||!t.admin)throw new Error(t.error||"Invalid or expired verification code");F(t.token,t.admin),n.success("Email verified — welcome to your dashboard!"),p(z("/dashboard"))}catch(r){n.error(r instanceof Error?r.message:"Verification failed")}finally{m(!1)}}},O=async()=>{if(i)try{m(!0);const a=await fetch("/api/agency-auth/resend",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:i.email})}),r=await a.json().catch(()=>({}));a.ok?(w(""),N({...i,delivery:r.delivery,devCode:r.devConfirmationCode}),r.delivery==="not_configured"?n.info("Email delivery is not configured. Please contact support to verify your account."):n.success("Verification code resent — check your inbox")):r.delivery==="not_configured"?n.info("Email delivery is not configured. Please contact support to verify your account."):n.error(r.error||"Failed to resend code")}catch{n.error("Failed to resend code")}finally{m(!1)}};return e.jsxs(e.Fragment,{children:[!v&&e.jsx(L,{}),e.jsxs("div",{className:"ap-root",children:[e.jsx("style",{children:`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

        :root {
          --teal:        #0E4E5E;
          --teal-2:      #156478;
          --teal-3:      #1c7a93;
          --teal-4:      #2896b0;
          --teal-pale:   #eaf4f7;
          --teal-glass:  rgba(14,78,94,0.07);
          --amber:       #FCD34D;
          --amber-dim:   rgba(252,211,77,0.18);
          --amber-ring:  rgba(252,211,77,0.28);
          --surface:     #f0f7f9;
          --surface-2:   #e3edf1;
          --white:       #ffffff;
          --ink:         #091c22;
          --ink-2:       #091c22;
          --ink-3:       #19353d;
          --ink-4:       #294952;
          --rule:        #cde0e6;
          --rule-2:      #ddeef2;
          --r-sm: 8px;
          --r-md: 12px;
          --r-lg: 18px;
          --r-xl: 24px;
        }

        /* ── Root + background ── */
        .ap-root {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          font-family: 'Inter', system-ui, sans-serif;
          background: var(--surface);
          position: relative;
          overflow-x: hidden;
        }

        /* Floating mesh orbs */
        .ap-orb {
          position: fixed;
          border-radius: 50%;
          pointer-events: none;
          z-index: 0;
          filter: blur(1px);
        }
        .ap-orb-1 {
          width: 520px; height: 520px;
          top: -160px; left: -160px;
          background: radial-gradient(circle, rgba(14,78,94,0.10) 0%, transparent 68%);
          animation: orbA 20s ease-in-out infinite alternate;
        }
        .ap-orb-2 {
          width: 420px; height: 420px;
          bottom: -120px; right: -100px;
          background: radial-gradient(circle, rgba(252,211,77,0.14) 0%, transparent 65%);
          animation: orbB 26s ease-in-out infinite alternate;
        }
        .ap-orb-3 {
          width: 260px; height: 260px;
          top: 40%; left: 50%;
          background: radial-gradient(circle, rgba(14,78,94,0.05) 0%, transparent 65%);
          animation: orbC 32s ease-in-out infinite alternate;
        }
        @keyframes orbA {
          from { transform: translate(0,0); }
          to   { transform: translate(70px, 90px); }
        }
        @keyframes orbB {
          from { transform: translate(0,0); }
          to   { transform: translate(-60px, -70px); }
        }
        @keyframes orbC {
          from { transform: translate(-50%, -50%) scale(1); }
          to   { transform: translate(-50%, -50%) scale(1.3); }
        }

        /* ── Page wrapper ── */
        .ap-outer {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 2.5rem 1.25rem 4rem;
          position: relative;
          z-index: 1;
        }

        /* ── Card ── */
        .ap-card {
          width: 100%;
          max-width: 1080px;
          background: var(--white);
          border-radius: var(--r-xl);
          border: 1px solid var(--rule);
          box-shadow:
            0 0 0 1px rgba(14,78,94,0.03),
            0 8px 32px rgba(14,78,94,0.09),
            0 40px 90px rgba(14,78,94,0.06);
          overflow: hidden;
          animation: cardIn 0.65s cubic-bezier(0.22,1,0.36,1) both;
          position: relative;
        }

        /* Animated top-edge bar */
        .ap-card::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0;
          height: 3px;
          background: linear-gradient(
            90deg,
            var(--teal) 0%,
            var(--teal-3) 25%,
            var(--amber) 50%,
            var(--teal-3) 75%,
            var(--teal) 100%
          );
          background-size: 250% 100%;
          animation: barFlow 5s linear infinite;
          z-index: 10;
        }
        @keyframes barFlow {
          0%   { background-position: 0% 0%; }
          100% { background-position: 250% 0%; }
        }

        @keyframes cardIn {
          from { opacity: 0; transform: translateY(28px) scale(0.982); }
          to   { opacity: 1; transform: none; }
        }

        /* ── Card header ── */
        .ap-header {
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 0 2rem;
          height: 64px;
          background: linear-gradient(120deg, var(--teal) 0%, #0d3d4e 55%, #0a2e3a 100%);
          position: relative;
          overflow: hidden;
        }
        .ap-header-texture {
          position: absolute; inset: 0;
          background: repeating-linear-gradient(
            -55deg,
            transparent 0px, transparent 22px,
            rgba(255,255,255,0.018) 22px, rgba(255,255,255,0.018) 23px
          );
          pointer-events: none;
        }
        .ap-header-glow {
          position: absolute;
          right: 100px; top: -50px;
          width: 200px; height: 200px;
          background: radial-gradient(circle, rgba(252,211,77,0.15) 0%, transparent 70%);
          pointer-events: none;
          animation: glowPulse 4s ease-in-out infinite alternate;
        }
        @keyframes glowPulse {
          from { opacity: 0.7; transform: scale(1); }
          to   { opacity: 1; transform: scale(1.12); }
        }

        .ap-logo-mark {
          position: relative; z-index: 1;
          width: 38px; height: 38px;
          border-radius: 11px;
          background: var(--amber-dim);
          border: 1px solid var(--amber-ring);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          animation: popIn 0.7s cubic-bezier(0.34,1.56,0.64,1) 0.2s both;
        }
        @keyframes popIn {
          from { opacity: 0; transform: scale(0.55) rotate(-12deg); }
          to   { opacity: 1; transform: none; }
        }

        .ap-header-text { flex: 1; position: relative; z-index: 1; }
        .ap-header-title {
          font-family: 'Syne', sans-serif;
          font-size: 1.05rem;
          font-weight: 800;
          color: #ffffff;
          margin: 0;
          line-height: 1;
          letter-spacing: -0.01em;
        }
        .ap-header-sub {
          font-size: 0.64rem;
          font-weight: 500;
          color: rgba(255,255,255,0.42);
          margin: 0.22rem 0 0;
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }

        .ap-header-badge {
          position: relative; z-index: 1;
          display: flex; align-items: center; gap: 0.3rem;
          padding: 0.28rem 0.7rem;
          background: var(--amber-dim);
          border: 1px solid var(--amber-ring);
          border-radius: 100px;
          font-size: 0.62rem;
          font-weight: 700;
          color: var(--amber);
          letter-spacing: 0.08em;
          text-transform: uppercase;
          animation: fadeSlideLeft 0.5s ease 0.35s both;
        }
        @keyframes fadeSlideLeft {
          from { opacity: 0; transform: translateX(10px); }
          to   { opacity: 1; transform: none; }
        }

        /* ── Alert banner ── */
        .ap-alert {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          padding: 0.65rem 2rem;
          background: linear-gradient(90deg, rgba(14,78,94,0.03) 0%, rgba(252,211,77,0.05) 100%);
          border-bottom: 1px solid var(--rule-2);
          animation: alertSlide 0.45s ease 0.25s both;
        }
        @keyframes alertSlide {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: none; }
        }
        .ap-alert-pill {
          padding: 0.18rem 0.65rem;
          background: var(--amber);
          border-radius: 100px;
          font-size: 0.6rem;
          font-weight: 800;
          color: var(--teal);
          letter-spacing: 0.1em;
          text-transform: uppercase;
          flex-shrink: 0;
          box-shadow: 0 1px 8px rgba(252,211,77,0.45);
        }
        .ap-alert p {
          margin: 0;
          font-size: 0.825rem;
          color: var(--ink-3);
          line-height: 1.5;
        }
        .ap-alert strong { color: var(--teal); font-weight: 600; }

        /* ── Three-column body ── */
        .ap-body {
          display: grid;
          grid-template-columns: 1fr 1px 1.1fr 1px 1fr;
        }
        @media (max-width: 840px) {
          .ap-body { grid-template-columns: 1fr; }
          .ap-divider { display: none; }
        }

        .ap-divider { background: var(--rule-2); align-self: stretch; }

        /* ── Columns ── */
        .ap-col {
          padding: 1.875rem 1.625rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .ap-col-1 { animation: colUp 0.55s ease 0.15s both; }
        .ap-col-2 { animation: colUp 0.55s ease 0.22s both; }
        .ap-col-3 { animation: colUp 0.55s ease 0.29s both; }
        @keyframes colUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: none; }
        }

        /* ── Section label ── */
        .ap-section-label {
          display: flex;
          align-items: center;
          gap: 0.45rem;
          font-size: 0.61rem;
          font-weight: 700;
          letter-spacing: 0.15em;
          text-transform: uppercase;
          color: var(--teal-3);
          margin-bottom: 0.1rem;
        }
        .ap-section-label::after {
          content: '';
          flex: 1;
          height: 1px;
          background: linear-gradient(90deg, var(--rule), transparent);
        }

        /* ── Image ── */
        .ap-img-wrap {
          width: 100%;
          border-radius: var(--r-md);
          overflow: hidden;
          border: 1px solid var(--rule);
          position: relative;
        }
        .ap-img-wrap::after {
          content: '';
          position: absolute; inset: 0;
          background: linear-gradient(180deg, transparent 55%, rgba(14,78,94,0.07) 100%);
          pointer-events: none;
        }
        .ap-img-wrap img {
          width: 100%; height: auto; display: block;
          transition: transform 0.45s ease;
        }
        .ap-img-wrap:hover img { transform: scale(1.025); }

        /* ── Form ── */
        .ap-form { display: flex; flex-direction: column; gap: 0.9rem; }

        .ap-label {
          display: block;
          font-size: 0.68rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--ink-2);
          margin-bottom: 0.38rem;
        }

        .ap-field { position: relative; }

        .ap-field-icon {
          position: absolute;
          left: 0.85rem; top: 50%;
          transform: translateY(-50%);
          pointer-events: none;
          display: flex;
          transition: color 0.15s;
        }

        .ap-input {
          width: 100%;
          border: 1.5px solid var(--rule);
          border-radius: var(--r-sm);
          background: var(--surface);
          padding: 0.72rem 0.9rem 0.72rem 2.2rem;
          font-size: 0.875rem;
          font-family: 'Inter', sans-serif;
          color: var(--ink);
          outline: none;
          transition: border-color 0.2s, box-shadow 0.2s, background 0.2s;
          box-sizing: border-box;
        }
        .ap-input::placeholder { color: var(--ink-4); font-weight: 300; }
        .ap-input:focus {
          border-color: var(--teal-3);
          background: var(--white);
          box-shadow: 0 0 0 3.5px rgba(14,78,94,0.1), 0 1px 4px rgba(14,78,94,0.06);
        }
        .ap-input:disabled { opacity: 0.5; }
        .ap-input-pr { padding-right: 2.5rem; }

        .ap-eye-btn {
          position: absolute;
          right: 0.7rem; top: 50%;
          transform: translateY(-50%);
          background: none; border: none;
          padding: 0.2rem; cursor: pointer;
          color: var(--ink-4);
          display: flex; align-items: center;
          border-radius: 4px;
          transition: color 0.15s;
        }
        .ap-eye-btn:hover { color: var(--teal-2); }

        /* ── Submit ── */
        .ap-btn {
          width: 100%;
          border: none;
          border-radius: var(--r-sm);
          padding: 0.82rem 1.25rem;
          font-size: 0.875rem;
          font-family: 'Inter', sans-serif;
          font-weight: 600;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          gap: 0.5rem;
          background: linear-gradient(130deg, var(--teal) 0%, var(--teal-2) 100%);
          color: var(--white);
          box-shadow:
            0 2px 10px rgba(14,78,94,0.24),
            inset 0 1px 0 rgba(255,255,255,0.07);
          transition: transform 0.18s, box-shadow 0.18s, background 0.18s;
          position: relative;
          overflow: hidden;
          margin-top: 0.2rem;
        }
        .ap-btn::before {
          content: '';
          position: absolute; inset: 0;
          background: linear-gradient(
            105deg,
            transparent 20%,
            rgba(252,211,77,0.16) 50%,
            transparent 80%
          );
          transform: translateX(-140%);
          transition: transform 0.58s ease;
        }
        .ap-btn:hover:not(:disabled)::before { transform: translateX(140%); }
        .ap-btn:hover:not(:disabled) {
          background: linear-gradient(130deg, var(--teal-2) 0%, var(--teal-3) 100%);
          box-shadow: 0 6px 26px rgba(14,78,94,0.28), inset 0 1px 0 rgba(255,255,255,0.1);
          transform: translateY(-1px);
        }
        .ap-btn:active:not(:disabled) {
          transform: none;
          box-shadow: 0 1px 4px rgba(14,78,94,0.2);
        }
        .ap-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .ap-spinner {
          width: 14px; height: 14px;
          border: 2px solid rgba(255,255,255,0.22);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.65s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        .ap-ssl {
          display: flex; align-items: center; justify-content: center;
          gap: 0.4rem;
          font-size: 0.73rem;
          color: var(--ink-4);
        }

        /* ── AI feature cards ── */
        .ap-ai-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0.5rem;
        }

        .ap-ai-card {
          display: flex;
          flex-direction: column;
          gap: 0.42rem;
          padding: 0.8rem 0.85rem;
          border-radius: var(--r-md);
          border: 1px solid var(--rule-2);
          background: var(--white);
          transition: background 0.18s, border-color 0.18s, transform 0.18s, box-shadow 0.18s;
          cursor: default;
        }
        .ap-ai-card:hover {
          background: var(--teal-pale);
          border-color: rgba(14,78,94,0.18);
          transform: translateY(-2px);
          box-shadow: 0 4px 16px rgba(14,78,94,0.08);
        }
        .ap-ai-card-icon {
          width: 28px; height: 28px;
          border-radius: var(--r-sm);
          background: linear-gradient(135deg, var(--teal), var(--teal-2));
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 2px 6px rgba(14,78,94,0.22);
        }
        .ap-ai-card-label {
          font-size: 0.76rem;
          font-weight: 700;
          color: var(--ink-2);
          line-height: 1.2;
        }
        .ap-ai-card-desc {
          font-size: 0.70rem;
          color: var(--ink-4);
          line-height: 1.4;
        }

        /* ── "Why join" highlight cards ── */
        .ap-highlights { display: flex; flex-direction: column; gap: 0.45rem; }

        .ap-highlight {
          display: flex;
          align-items: flex-start;
          gap: 0.7rem;
          padding: 0.75rem 0.8rem;
          border-radius: var(--r-md);
          border: 1px solid var(--rule-2);
          background: var(--white);
          transition: background 0.18s, border-color 0.18s, transform 0.18s;
        }
        .ap-highlight:hover {
          background: var(--teal-pale);
          border-color: rgba(14,78,94,0.16);
          transform: translateX(3px);
        }
        .ap-highlight-icon {
          width: 30px; height: 30px;
          border-radius: var(--r-sm);
          background: linear-gradient(135deg, var(--teal), var(--teal-2));
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 2px 8px rgba(14,78,94,0.2);
        }
        .ap-highlight-label {
          font-size: 0.8rem;
          font-weight: 600;
          color: var(--ink-2);
          margin-bottom: 0.1rem;
        }
        .ap-highlight-desc {
          font-size: 0.76rem;
          color: var(--ink-4);
          line-height: 1.45;
        }

        /* ── Benefits header ── */
        .ap-bheader {
          border-radius: var(--r-md);
          padding: 0.95rem 1.1rem;
          background: linear-gradient(130deg, var(--teal) 0%, var(--teal-2) 65%, #0a2e3a 100%);
          display: flex; align-items: center; gap: 0.8rem;
          position: relative; overflow: hidden;
        }
        .ap-bheader::before {
          content: '';
          position: absolute; inset: 0;
          background: repeating-linear-gradient(
            -45deg, transparent 0px, transparent 18px,
            rgba(255,255,255,0.02) 18px, rgba(255,255,255,0.02) 19px
          );
          pointer-events: none;
        }
        .ap-bheader::after {
          content: '';
          position: absolute;
          top: -18px; right: -12px;
          width: 80px; height: 80px;
          background: radial-gradient(circle, rgba(252,211,77,0.22) 0%, transparent 70%);
          pointer-events: none;
          animation: glowPulse 4s ease-in-out infinite alternate;
        }
        .ap-bheader-icon {
          position: relative; z-index: 1;
          width: 34px; height: 34px;
          border-radius: var(--r-sm);
          background: var(--amber-dim);
          border: 1px solid var(--amber-ring);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
        .ap-bheader-title {
          position: relative; z-index: 1;
          font-family: 'Syne', sans-serif;
          font-size: 0.95rem; font-weight: 800;
          color: #ffffff; margin: 0;
          line-height: 1.2; letter-spacing: -0.01em;
        }
        .ap-bheader-sub {
          position: relative; z-index: 1;
          font-size: 0.7rem;
          color: rgba(255,255,255,0.48);
          margin: 0.12rem 0 0;
        }

        .ap-benefits { display: flex; flex-direction: column; gap: 0.22rem; }

        .ap-benefit {
          display: flex; align-items: center; gap: 0.55rem;
          padding: 0.52rem 0.7rem;
          border-radius: var(--r-sm);
          border: 1px solid transparent;
          font-size: 0.83rem; color: var(--ink-2);
          line-height: 1.4;
          transition: background 0.18s, border-color 0.18s, transform 0.15s;
          cursor: default;
        }
        .ap-benefit:hover {
          background: var(--teal-pale);
          border-color: rgba(14,78,94,0.1);
          transform: translateX(3px);
        }
        .ap-benefit-emoji { font-size: 0.65rem; font-variant-numeric: tabular-nums; font-weight: 700; color: var(--teal); width: 1.7rem; text-align: center; flex-shrink: 0; }
        .ap-benefit-check {
          width: 16px; height: 16px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--amber), rgba(252,211,77,0.55));
          box-shadow: 0 1px 5px rgba(252,211,77,0.42);
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0; margin-left: auto;
        }

        .ap-note {
          font-size: 0.78rem; color: var(--ink-4);
          line-height: 1.65; margin: 0;
        }
        .ap-note a {
          color: var(--teal-2); font-weight: 600;
          text-decoration: none;
          border-bottom: 1px solid rgba(252,211,77,0.5);
          padding-bottom: 1px;
          transition: color 0.15s, border-color 0.15s;
        }
        .ap-note a:hover { color: var(--teal); border-color: var(--amber); }

        /* ── Card footer ── */
        .ap-footer {
          display: flex; align-items: center; justify-content: center;
          gap: 0.5rem;
          padding: 0.85rem 2rem;
          background: linear-gradient(90deg, var(--surface), var(--teal-pale), var(--surface));
          border-top: 1px solid var(--rule-2);
          font-size: 0.82rem; color: var(--ink-4);
          flex-wrap: wrap;
        }
        .ap-footer a {
          display: inline-flex; align-items: center; gap: 0.18rem;
          color: var(--teal-2); font-weight: 600;
          text-decoration: none;
          transition: color 0.15s, gap 0.18s;
        }
        .ap-footer a:hover { color: var(--teal); gap: 0.32rem; }
        .ap-footer-sep { width: 3px; height: 3px; border-radius: 50%; background: var(--rule); }

        /* Calm, document-led agency portal styling */
        .ap-root { background: #f3f6f6; }
        .ap-outer { align-items: flex-start; padding-top: 1rem; padding-bottom: 2rem; }
        .ap-card {
          max-width: 1180px;
          border-radius: 12px;
          box-shadow: 0 8px 28px rgba(7,43,53,0.08);
          animation: none;
        }
        .ap-card::before {
          height: 3px;
          background: var(--teal);
          animation: none;
        }
        .ap-header {
          min-height: 72px;
          height: auto;
          background: #fff;
          border-bottom: 1px solid var(--rule-2);
        }
        .ap-header-title { color: var(--ink); font: 700 1rem 'Inter', sans-serif; }
        .ap-header-sub { color: var(--ink-4); letter-spacing: 0.02em; text-transform: none; }
        .ap-logo-mark { background: var(--teal-pale); border: 1px solid var(--rule); animation: none; }
        .ap-header-badge {
          background: var(--teal-pale);
          border: 1px solid var(--rule);
          color: var(--teal);
          box-shadow: none;
          letter-spacing: 0.01em;
          text-transform: none;
        }
        .ap-alert { background: #f8faf9; }
        .ap-col { padding: 1.75rem 1.5rem; }
        .ap-col-1, .ap-col-2, .ap-col-3 { animation: none; }
        .ap-section-label { letter-spacing: 0.09em; }
        .ap-ai-card, .ap-highlight, .ap-benefit { transition: border-color 0.15s, background 0.15s; }
        .ap-ai-card:hover, .ap-highlight:hover, .ap-benefit:hover { transform: none; box-shadow: none; }
        .ap-ai-card-icon, .ap-highlight-icon { box-shadow: none; }
        .ap-bheader { background: var(--teal); }
        .ap-bheader-title { font-family: 'Inter', sans-serif; }
        .ap-bheader::before, .ap-bheader::after { display: none; animation: none; }
        .ap-img-wrap::after { display: none; }
        .ap-img-wrap img { transition: none; }
        .ap-img-wrap:hover img { transform: none; }
        .ap-btn { background: var(--teal); box-shadow: none; }
        .ap-btn::before { display: none; }
        .ap-btn:hover:not(:disabled) { background: var(--teal-2); box-shadow: none; transform: none; }
        .ap-footer { background: #f8faf9; }
        @media (prefers-reduced-motion: reduce) {
          .ap-root *, .ap-root *::before, .ap-root *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
        }
      `}),e.jsx("main",{className:"ap-outer",children:e.jsxs("div",{className:"ap-card",children:[e.jsxs("div",{className:"ap-header",children:[e.jsx("div",{className:"ap-logo-mark",children:e.jsx(I,{size:16,color:"#FCD34D",strokeWidth:1.75})}),e.jsxs("div",{className:"ap-header-text",children:[e.jsx("p",{className:"ap-header-title",children:"At The Agency"}),e.jsx("p",{className:"ap-header-sub",children:"(formerly Rinzin Agency Pte. Ltd.)"})]}),e.jsx("div",{className:"ap-header-badge",children:"Agency workspace"})]}),e.jsxs("div",{className:"ap-alert",children:[e.jsx("span",{className:"ap-alert-pill",children:"Info"}),e.jsx("p",{children:"Sign in with your agency account to manage maid profiles, contracts, enquiries and operations."})]}),e.jsxs("div",{className:"ap-body",children:[e.jsxs("div",{className:"ap-col ap-col-1",children:[e.jsxs("div",{className:"ap-section-label",children:[e.jsx(x,{size:8,strokeWidth:2.5}),"What you can expect"]}),e.jsx("div",{className:"ap-ai-grid",children:H.map(a=>e.jsxs("div",{className:"ap-ai-card",children:[e.jsx("div",{className:"ap-ai-card-icon",children:e.jsx(a.icon,{size:13,color:"#FCD34D",strokeWidth:1.75})}),e.jsx("div",{className:"ap-ai-card-label",children:a.label}),e.jsx("div",{className:"ap-ai-card-desc",children:a.desc})]},a.label))}),e.jsxs("div",{className:"ap-section-label",style:{marginTop:"0.25rem"},children:[e.jsx(X,{size:8,strokeWidth:2.5}),"Find the right helper"]}),e.jsx("div",{className:"ap-highlights",children:Q.map(a=>e.jsxs("div",{className:"ap-highlight",children:[e.jsx("div",{className:"ap-highlight-icon",children:e.jsx(a.icon,{size:14,color:"#FCD34D",strokeWidth:1.75})}),e.jsxs("div",{children:[e.jsx("div",{className:"ap-highlight-label",children:a.label}),e.jsx("div",{className:"ap-highlight-desc",children:a.desc})]})]},a.label))})]}),e.jsx("div",{className:"ap-divider"}),e.jsxs("div",{className:"ap-col ap-col-2",children:[e.jsxs("div",{className:"ap-section-label",children:[e.jsx(I,{size:8,strokeWidth:2.5}),"Sign in"]}),e.jsx("div",{className:"ap-img-wrap",children:e.jsx("img",{src:Z,alt:"At The Agency"})}),i?e.jsxs("form",{onSubmit:a=>void B(a),className:"ap-form",children:[e.jsxs("p",{className:"ap-label",style:{marginBottom:4},children:["A 6-digit verification code was"," ",i.delivery==="not_configured"?"generated (email delivery not configured — contact support)":`sent to ${i.email}`,"."]}),i.devCode&&e.jsxs("p",{className:"ap-label",style:{color:"#1c7a93",marginBottom:4},children:["Dev code: ",e.jsx("strong",{children:i.devCode})]}),e.jsxs("div",{children:[e.jsx("label",{className:"ap-label",children:"Verification Code"}),e.jsx(M,{value:j,onChange:w,disabled:s})]}),e.jsx("button",{type:"submit",disabled:s,className:"ap-btn",children:s?e.jsxs(e.Fragment,{children:[e.jsx("span",{className:"ap-spinner"}),"Verifying…"]}):e.jsxs(e.Fragment,{children:["Verify & Sign In ",e.jsx(C,{size:14,strokeWidth:2.5})]})}),e.jsxs("div",{style:{display:"flex",gap:12,alignItems:"center",marginTop:4},children:[e.jsx("button",{type:"button",disabled:s,onClick:()=>void O(),className:"ap-ssl",style:{cursor:"pointer",textDecoration:"underline",background:"none",border:"none",padding:0},children:"Resend code"}),e.jsx("span",{className:"ap-ssl",style:{color:"#294952"},children:"·"}),e.jsx("button",{type:"button",disabled:s,onClick:()=>{N(null),w("")},className:"ap-ssl",style:{cursor:"pointer",textDecoration:"underline",background:"none",border:"none",padding:0},children:"Back to login"})]})]}):e.jsxs("form",{onSubmit:a=>void T(a),className:"ap-form",children:[e.jsxs("div",{children:[e.jsx("label",{htmlFor:"username",className:"ap-label",children:"Username"}),e.jsxs("div",{className:"ap-field",children:[e.jsx("span",{className:"ap-field-icon",children:e.jsx(P,{size:13,color:o==="username"?"#1c7a93":"#8aaab4",strokeWidth:1.75})}),e.jsx("input",{id:"username",type:"text",value:h,onChange:a=>y(a.target.value),onFocus:()=>f("username"),onBlur:()=>f(null),placeholder:"Enter your username",required:!0,disabled:s,className:"ap-input"})]})]}),e.jsxs("div",{children:[e.jsx("label",{htmlFor:"password",className:"ap-label",children:"Password"}),e.jsxs("div",{className:"ap-field",children:[e.jsx("span",{className:"ap-field-icon",children:e.jsx(U,{size:13,color:o==="password"?"#1c7a93":"#8aaab4",strokeWidth:1.75})}),e.jsx("input",{id:"password",type:k?"text":"password",value:d,onChange:a=>c(a.target.value),onFocus:()=>f("password"),onBlur:()=>f(null),placeholder:"Enter your password",required:!0,disabled:s,className:"ap-input ap-input-pr"}),e.jsx("button",{type:"button",className:"ap-eye-btn",onClick:()=>W(a=>!a),tabIndex:-1,"aria-label":k?"Hide password":"Show password",children:k?e.jsx(J,{size:13,strokeWidth:1.75}):e.jsx(G,{size:13,strokeWidth:1.75})})]})]}),e.jsx("button",{type:"submit",disabled:s,className:"ap-btn",children:s?e.jsxs(e.Fragment,{children:[e.jsx("span",{className:"ap-spinner"}),"Signing in…"]}):e.jsxs(e.Fragment,{children:["Sign in to Dashboard ",e.jsx(C,{size:14,strokeWidth:2.5})]})}),e.jsxs("div",{className:"ap-ssl",children:[e.jsx(K,{size:10,color:"#8aaab4",strokeWidth:2}),e.jsx("span",{children:"Secure agency sign-in"})]})]})]}),e.jsx("div",{className:"ap-divider"}),e.jsxs("div",{className:"ap-col ap-col-3",children:[e.jsxs("div",{className:"ap-section-label",children:[e.jsx(x,{size:8,strokeWidth:2.5}),"Website features"]}),e.jsxs("div",{className:"ap-bheader",children:[e.jsx("div",{className:"ap-bheader-icon",children:e.jsx(x,{size:15,color:"#FCD34D",strokeWidth:1.75})}),e.jsxs("div",{children:[e.jsx("p",{className:"ap-bheader-title",children:"At The Agency"}),e.jsx("p",{className:"ap-bheader-sub",children:"Support for your hiring journey"})]})]}),e.jsx("p",{className:"ap-note",children:"Explore helpers and connect with the agency when you are ready."}),e.jsx("div",{className:"ap-benefits",children:$.map(a=>e.jsxs("div",{className:"ap-benefit",children:[e.jsx("span",{className:"ap-benefit-emoji",children:a.icon}),e.jsx("span",{style:{flex:1},children:a.text}),e.jsx("div",{className:"ap-benefit-check",children:e.jsx(Y,{size:8,color:"var(--teal)",strokeWidth:3})})]},a.text))}),e.jsxs("p",{className:"ap-note",children:["By using this platform you agree to our"," ",e.jsx(S,{to:"/faq",children:"Terms of Service"}),"."]})]})]}),e.jsxs("div",{className:"ap-footer",children:[e.jsx("span",{children:"Looking for the employer login?"}),e.jsx("span",{className:"ap-footer-sep"}),e.jsxs(S,{to:"/employer-login",children:["Employer Login ",e.jsx(q,{size:12,strokeWidth:2.5})]})]})]})})]})]})}export{pe as default};
