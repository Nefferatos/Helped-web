import{r as i,j as e}from"./react-vendor-GT99tIwz.js";import{c as Q,bj as N,y as ee,J as S,O as W,aX as te,bx as z,bH as _,t as h}from"./index-CLORkzkV.js";import{I as C}from"./input-BxYIxSFo.js";import{L as f}from"./router-D5dd3fo2.js";import{A as re}from"./arrow-left-C_gUC8-u.js";import{L as b}from"./loader-circle-CTwWP5eV.js";import{R as ae}from"./refresh-cw-BYkJnfuN.js";import{E as T}from"./eye-off-BTfLzhGv.js";import{E as A}from"./eye-qPpKVVAl.js";import{S as O}from"./shield-check-DAx_Mg3h.js";import{C as se}from"./circle-check-f3fvxpdS.js";import"./query-_pkXeNo7.js";import"./supabase-BkBBw7Nv.js";/**
 * @license lucide-react v0.462.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const ne=Q("MailCheck",[["path",{d:"M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8",key:"12jkf8"}],["path",{d:"m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7",key:"1ocrg3"}],["path",{d:"m16 19 2 2 4-4",key:"1b14m6"}]]),U=60,w=5,F=a=>{const l=(a instanceof Error||typeof a=="object"&&a!==null&&"message"in a&&typeof a.message=="string"?a.message:"").toLowerCase();return/redirect|redirect_to|not allowed/.test(l)?"The password reset link could not be created. Please try again later or contact agency support.":/rate limit|too many requests|email.*limit/.test(l)?"Too many reset emails were requested. Wait a few minutes before trying again.":/smtp|email.*send|sending.*email|mailer/.test(l)?"We couldn't send the password reset email from the website. Please try again later or contact agency support.":/fetch|network|connection/.test(l)?"We couldn't reach the password service. Check your connection and try again.":"We couldn't send the reset link right now. Please try again shortly. If it keeps failing, contact agency support."},ie=a=>{const s=a instanceof Error?a.message.toLowerCase():"";return/password.*(weak|short|length)|should be at least|minimum.*characters/.test(s)?"Choose a stronger password with at least 8 characters.":/rate limit|too many requests/.test(s)?"Too many attempts. Please wait a few minutes and try again.":/fetch|network|connection/.test(s)?"We couldn't reach the password service. Check your connection and try again.":"We couldn't update your password right now. Please try again or contact agency support."},ve=()=>{const[a,s]=i.useState("checking"),[l,y]=i.useState(`This password reset link is invalid, expired after ${w} minutes, or has already been used. Request a new link to continue.`),[g,d]=i.useState(""),[p,v]=i.useState(0),[m,M]=i.useState(""),[n,P]=i.useState(""),[x,R]=i.useState(""),[o,u]=i.useState(!1),[E,Y]=i.useState(!1),[q,B]=i.useState(!1),[$]=i.useState(!0),k=(()=>{if(n.length===0)return 0;let t=0;return n.length>=8&&t++,/[A-Z]/.test(n)&&t++,/[0-9]/.test(n)&&t++,/[^A-Za-z0-9]/.test(n)&&t++,t})(),X=["","Weak","Fair","Good","Strong"][k],L=["","#e53e3e","#dd6b20","#d69e2e","#38a169"][k];i.useEffect(()=>{if(p<=0)return;const t=window.setTimeout(()=>{v(r=>Math.max(0,r-1))},1e3);return()=>window.clearTimeout(t)},[p]),i.useEffect(()=>{let t=!0;const r=new URL(window.location.href),c=new URLSearchParams(r.hash.slice(1)),I=r.searchParams.get("error_code")||c.get("error_code"),D=r.searchParams.get("error_description")||c.get("error_description"),G=c.get("type")==="recovery";if(I||D)return y(I==="otp_expired"||/expired|invalid/i.test(D||"")?`This password reset link has expired (links are valid for ${w} minutes) or has already been used. Request a new link to set your password.`:"We couldn't verify this password reset link. Request a new link and try again."),s("expired"),window.history.replaceState({},document.title,r.pathname),()=>{t=!1};if(!N)return s("verify"),()=>{t=!1};const{data:{subscription:J}}=N.auth.onAuthStateChange(j=>{j==="PASSWORD_RECOVERY"&&(window.history.replaceState({},document.title,window.location.pathname),s("change"))});return N.auth.getSession().then(({data:j,error:K})=>{t&&(K?(y("We couldn't verify this password reset link. Request a new link and try again."),s("expired")):j.session?s("change"):s(G?"expired":"verify"))}).catch(()=>{t&&(y("We couldn't verify this password reset link. Request a new link and try again."),s("expired"))}),()=>{t=!1,J.unsubscribe()}},[]);const H=async t=>{if(t.preventDefault(),d(""),!m.trim()){d("Enter the email address linked to your employer account.");return}try{u(!0);const r=z(),{error:c}=await r.auth.resetPasswordForEmail(m.trim(),{redirectTo:_(window.location.origin)});if(c)throw c;h.success("If an account exists for this email, a password reset link will arrive shortly."),v(U),s("pending")}catch(r){console.error("Password reset email request failed:",r),d(F(r))}finally{u(!1)}},V=async()=>{if(!(!m.trim()||o||p>0)){d("");try{u(!0);const t=z(),{error:r}=await t.auth.resetPasswordForEmail(m.trim(),{redirectTo:_(window.location.origin)});if(r)throw r;h.success("If an account exists for this email, a password reset link will arrive shortly."),v(U)}catch(t){console.error("Password reset email resend failed:",t),d(F(t))}finally{u(!1)}}},Z=async t=>{if(t.preventDefault(),n.length<8){h.error("Password must be at least 8 characters.");return}if(n!==x){h.error("Passwords do not match.");return}try{u(!0);const r=z(),{error:c}=await r.auth.updateUser({password:n});if(c)throw c;s("done"),h.success("Password updated successfully"),P(""),R("")}catch(r){console.error("Password update failed:",r),h.error(ie(r))}finally{u(!1)}};return e.jsxs(e.Fragment,{children:[e.jsx("style",{children:oe}),e.jsxs("div",{className:"cpp-root",children:[e.jsx("div",{className:"cpp-orb cpp-orb-1"}),e.jsx("div",{className:"cpp-orb cpp-orb-2"}),e.jsxs("div",{className:`cpp-shell ${$?"cpp-shell--in":""}`,children:[e.jsxs(f,{to:"/",className:"cpp-back-link",children:[e.jsx(re,{size:14}),"Back to Home"]}),e.jsxs("div",{className:"cpp-card",children:[a==="checking"&&e.jsxs("div",{className:"cpp-pane cpp-pane--center",role:"status",children:[e.jsx(b,{size:24,className:"cpp-spin"}),e.jsx("h1",{className:"cpp-title",children:"Checking reset link"}),e.jsx("p",{className:"cpp-desc",children:"Please wait while we verify your secure password reset link."})]}),a==="verify"&&e.jsxs("div",{className:"cpp-pane",children:[e.jsxs("div",{className:"cpp-badge",children:[e.jsx(ee,{size:10}),"Account Recovery"]}),e.jsx("h1",{className:"cpp-title",children:"Reset your password"}),e.jsxs("p",{className:"cpp-desc",children:["Enter your account email and we’ll send you a secure password reset link. For your security, the link is valid for ",w," minutes."]}),e.jsxs("form",{onSubmit:t=>void H(t),className:"cpp-form",children:[e.jsxs("div",{className:"cpp-field",children:[e.jsx("label",{className:"cpp-label",htmlFor:"cpp-reset-email",children:"Email Address"}),e.jsx("div",{className:"cpp-input-wrap",children:e.jsx(C,{id:"cpp-reset-email",type:"email",value:m,onChange:t=>{M(t.target.value),d("")},placeholder:"employer@company.com",className:"cpp-input",required:!0})})]}),e.jsxs("button",{type:"submit",className:"cpp-btn cpp-btn--primary",disabled:o,children:[o&&e.jsx(b,{size:16,className:"cpp-spin"}),o?"Sending…":"Send reset link"]}),g&&e.jsx("p",{className:"cpp-request-error",role:"alert",children:g})]}),e.jsx(f,{to:"/employer-login",className:"cpp-btn cpp-btn--secondary",children:"Back to sign in"})]}),a==="pending"&&e.jsxs("div",{className:"cpp-pane cpp-pane--center",children:[e.jsx("div",{className:"cpp-icon-wrap",children:e.jsx(ne,{size:22})}),e.jsx("h1",{className:"cpp-title",children:"Check your email"}),e.jsxs("p",{className:"cpp-desc",children:["If an account exists for ",e.jsx("strong",{children:m.trim()}),", a reset link has been sent. Open it to continue — this page will update automatically. The link is single-use and expires",` ${w} minutes after it is issued`,". If you request another link, use the newest email."]}),e.jsxs("button",{type:"button",className:"cpp-btn cpp-btn--primary",onClick:()=>void V(),disabled:o||p>0,children:[o?e.jsx(b,{size:16,className:"cpp-spin"}):p>0?e.jsx(ae,{size:16,className:"cpp-countdown-icon"}):e.jsx(S,{size:16}),o?"Sending…":p>0?`Resend link in ${p}s`:"Resend reset link"]}),p>0&&e.jsxs("p",{className:"cpp-resend-countdown",role:"status",children:["You can request another reset email in ",p," seconds."]}),g&&e.jsx("p",{className:"cpp-request-error",role:"alert",children:g}),e.jsx("button",{type:"button",className:"cpp-btn cpp-btn--secondary",onClick:()=>s("verify"),children:"Use a different email"})]}),a==="expired"&&e.jsxs("div",{className:"cpp-pane cpp-pane--center",children:[e.jsx("div",{className:"cpp-icon-wrap",children:e.jsx(S,{size:22})}),e.jsx("h1",{className:"cpp-title",children:"Reset link expired"}),e.jsx("p",{className:"cpp-desc",children:l}),e.jsxs("button",{type:"button",className:"cpp-btn cpp-btn--primary",onClick:()=>s("verify"),children:[e.jsx(S,{size:16}),"Request a new reset link"]}),e.jsx(f,{to:"/employer-login",className:"cpp-btn cpp-btn--secondary",children:"Back to sign in"})]}),a==="change"&&e.jsxs("div",{className:"cpp-pane",children:[e.jsx("div",{className:"cpp-icon-wrap",children:e.jsx(W,{size:22})}),e.jsx("h1",{className:"cpp-title",children:"Set new password"}),e.jsx("p",{className:"cpp-desc",children:"Create a new password for your account."}),e.jsxs("form",{onSubmit:t=>void Z(t),className:"cpp-form",children:[e.jsxs("div",{className:"cpp-field",children:[e.jsx("label",{className:"cpp-label",children:"New Password"}),e.jsxs("div",{className:"cpp-input-wrap",children:[e.jsx(W,{size:15,className:"cpp-input-icon"}),e.jsx(C,{type:E?"text":"password",value:n,onChange:t=>P(t.target.value),placeholder:"At least 8 characters",className:"cpp-input cpp-input--padded cpp-input--padded-r",required:!0}),e.jsx("button",{type:"button",className:"cpp-eye-btn",onClick:()=>Y(t=>!t),tabIndex:-1,children:E?e.jsx(T,{size:14}):e.jsx(A,{size:14})})]}),n.length>0&&e.jsxs("div",{className:"cpp-strength",children:[e.jsx("div",{className:"cpp-strength-bars",children:[1,2,3,4].map(t=>e.jsx("div",{className:"cpp-strength-bar",style:{background:t<=k?L:"var(--border)",transition:"background 0.3s"}},t))}),e.jsx("span",{className:"cpp-strength-label",style:{color:L},children:X})]})]}),e.jsxs("div",{className:"cpp-field",children:[e.jsx("label",{className:"cpp-label",children:"Confirm Password"}),e.jsxs("div",{className:"cpp-input-wrap",children:[e.jsx(O,{size:15,className:"cpp-input-icon"}),e.jsx(C,{type:q?"text":"password",value:x,onChange:t=>R(t.target.value),placeholder:"Repeat new password",className:"cpp-input cpp-input--padded cpp-input--padded-r",required:!0}),e.jsx("button",{type:"button",className:"cpp-eye-btn",onClick:()=>B(t=>!t),tabIndex:-1,children:q?e.jsx(T,{size:14}):e.jsx(A,{size:14})})]}),x.length>0&&n!==x&&e.jsx("p",{className:"cpp-mismatch",children:"Passwords don't match yet"})]}),e.jsxs("button",{type:"submit",className:"cpp-btn cpp-btn--primary",disabled:o||n!==x||n.length<8,children:[o?e.jsx(b,{size:16,className:"cpp-spin"}):e.jsx(O,{size:16}),o?"Updating…":"Update Password"]})]})]}),a==="done"&&e.jsxs("div",{className:"cpp-pane cpp-pane--center",children:[e.jsx("div",{className:"cpp-success-ring",children:e.jsx(se,{size:36})}),e.jsx("h1",{className:"cpp-title",children:"Password updated"}),e.jsx("p",{className:"cpp-desc",children:"Your account password has been changed. You can now log in with your new credentials."}),e.jsxs(f,{to:"/employer-login",className:"cpp-btn cpp-btn--primary",children:[e.jsx(te,{size:16}),"Back to Login"]})]})]})]})]})]})},oe=`
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:wght@400;500;600;700;800&display=swap');

  :root {
    --teal:        #0a3a47;
    --teal-mid:    #124b59;
    --teal-light:  #204f58;
    --amber:       #FCD34D;
    --amber-dark:  #f0ab00;
    --white:       #0a303a;
    --off:         #082b35;
    --border:      rgba(255,255,255,0.15);
    --text-main:   #ffffff;
    --text-muted:  #9eb3b9;
    --radius-lg:   22px;
    --radius-md:   13px;
  }

  .cpp-root {
    position: relative;
    min-height: 100dvh;
    background: #0a3a47;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 40px 16px;
    overflow: hidden;
    font-family: 'DM Sans', sans-serif;
  }
  .cpp-root::before {
    content: "";
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(rgba(252,211,77,0.025) 1px, transparent 1px),
      linear-gradient(90deg, rgba(252,211,77,0.025) 1px, transparent 1px);
    background-size: 48px 48px;
    pointer-events: none;
  }

  /* Orbs */
  .cpp-orb {
    position: absolute;
    border-radius: 50%;
    filter: blur(72px);
    pointer-events: none;
    animation: cpp-drift 14s ease-in-out infinite alternate;
  }
  .cpp-orb-1 {
    width: 380px; height: 380px;
    background: radial-gradient(circle, rgba(252,211,77,0.09), transparent 70%);
    top: -60px; right: -80px;
  }
  .cpp-orb-2 {
    width: 300px; height: 300px;
    background: radial-gradient(circle, rgba(252,211,77,0.07), transparent 70%);
    bottom: 40px; left: -60px;
    animation-delay: -6s;
  }
  @keyframes cpp-drift {
    from { transform: translate(0,0) scale(1); }
    to   { transform: translate(28px, 18px) scale(1.09); }
  }

  /* Shell */
  .cpp-shell {
    width: 100%;
    max-width: 436px;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 22px;
    opacity: 0;
    transform: translateY(20px);
    transition: opacity 0.5s cubic-bezier(.22,1,.36,1), transform 0.5s cubic-bezier(.22,1,.36,1);
  }
  .cpp-shell--in {
    opacity: 1;
    transform: translateY(0);
  }
  .cpp-back-link {
    position: relative;
    z-index: 1;
    display: inline-flex;
    align-items: center;
    align-self: flex-start;
    gap: 7px;
    color: #d9b83f;
    font-size: 0.78rem;
    font-weight: 600;
    text-decoration: none;
    transition: color 0.2s;
  }
  .cpp-back-link:hover { color: var(--amber); }

  /* Step indicator */
  .cpp-steps {
    display: none;
  }
  .cpp-step-wrap {
    display: flex;
    align-items: center;
  }
  .cpp-step-dot {
    width: 30px; height: 30px;
    border-radius: 50%;
    border: 2px solid var(--border);
    background: var(--white);
    color: var(--text-muted);
    font-size: 0.75rem;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all 0.35s;
    position: relative;
    z-index: 1;
  }
  .cpp-step-dot--active {
    border-color: var(--amber);
    background: var(--teal);
    color: var(--amber);
    box-shadow: 0 0 0 4px rgba(252,211,77,0.2);
  }
  .cpp-step-dot--done {
    border-color: var(--teal);
    background: var(--teal);
    color: var(--amber);
  }
  .cpp-step-line {
    width: 52px;
    height: 2px;
    background: var(--border);
    transition: background 0.4s;
  }
  .cpp-step-line--done {
    background: var(--teal);
  }

  /* Card */
  .cpp-card {
    width: 100%;
    position: relative;
    z-index: 1;
    background: rgba(8, 45, 56, 0.86);
    border: 1px solid rgba(252,211,77,0.18);
    border-radius: var(--radius-lg);
    box-shadow: 0 24px 64px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.035);
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    overflow: hidden;
  }

  /* Pane */
  .cpp-pane {
    padding: 30px;
    animation: cpp-pane-in 0.4s cubic-bezier(.22,1,.36,1);
  }
  .cpp-pane--center {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 12px;
  }
  @keyframes cpp-pane-in {
    from { opacity: 0; transform: translateX(14px); }
    to   { opacity: 1; transform: translateX(0); }
  }

  /* Icon wrap */
  .cpp-icon-wrap {
    width: 48px; height: 48px;
    border-radius: 14px;
    background: rgba(252,211,77,0.13);
    color: var(--amber);
    display: flex;
    align-items: center;
    justify-content: center;
    margin-bottom: 16px;
    box-shadow: 0 4px 14px rgba(0,0,0,0.18);
  }
  .cpp-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 12px;
    margin-bottom: 14px;
    border: 1px solid rgba(252,211,77,0.35);
    border-radius: 999px;
    background: rgba(252,211,77,0.12);
    color: var(--amber);
    font-size: 0.66rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  /* Success ring */
  .cpp-success-ring {
    width: 72px; height: 72px;
    border-radius: 50%;
    background: rgba(252,211,77,0.13);
    color: var(--amber);
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 0 10px rgba(252,211,77,0.15), 0 0 0 20px rgba(14,78,94,0.07);
    animation: cpp-pop 0.5s cubic-bezier(.34,1.56,.64,1);
    margin-bottom: 8px;
  }
  @keyframes cpp-pop {
    from { transform: scale(0.5); opacity: 0; }
    to   { transform: scale(1); opacity: 1; }
  }

  .cpp-title {
    font-family: 'Playfair Display', serif;
    font-size: 1.45rem;
    font-weight: 800;
    color: #ffffff;
    letter-spacing: -0.02em;
    margin: 0 0 6px;
  }
  .cpp-desc {
    font-size: 0.875rem;
    color: rgba(255,255,255,0.67);
    line-height: 1.65;
    margin: 0 0 22px;
  }
  .cpp-pane--center .cpp-desc { margin-bottom: 0; }

  /* Form */
  .cpp-form {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .cpp-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .cpp-label {
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.07em;
    text-transform: uppercase;
    color: var(--amber);
  }
  .cpp-input-wrap {
    position: relative;
    display: flex;
    align-items: center;
  }
  .cpp-input-icon {
    position: absolute;
    left: 13px;
    color: var(--text-muted);
    pointer-events: none;
    z-index: 1;
  }
  .cpp-input {
    border-color: rgba(255,255,255,0.15) !important;
    border-radius: var(--radius-md) !important;
    background: var(--off) !important;
    color: #ffffff !important;
    font-size: 0.93rem !important;
    height: 46px !important;
    width: 100%;
    transition: border-color 0.2s, box-shadow 0.2s, background 0.2s !important;
  }
  .cpp-input--padded { padding-left: 36px !important; }
  .cpp-input--padded-r { padding-right: 40px !important; }
  .cpp-input:focus {
    border-color: rgba(252,211,77,0.7) !important;
    background: #0a303a !important;
    box-shadow: 0 0 0 3px rgba(252,211,77,0.10) !important;
    outline: none !important;
  }
  .cpp-eye-btn {
    position: absolute;
    right: 12px;
    background: none;
    border: none;
    cursor: pointer;
    color: var(--text-muted);
    display: flex;
    align-items: center;
    padding: 4px;
    border-radius: 6px;
    transition: color 0.2s;
  }
  .cpp-eye-btn:hover { color: var(--teal); }

  /* Strength */
  .cpp-strength {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 6px;
  }
  .cpp-strength-bars {
    display: flex;
    gap: 4px;
    flex: 1;
  }
  .cpp-strength-bar {
    height: 4px;
    border-radius: 4px;
    flex: 1;
  }
  .cpp-strength-label {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    min-width: 36px;
    text-align: right;
  }
  .cpp-mismatch {
    font-size: 0.78rem;
    color: #e53e3e;
    margin: 2px 0 0;
  }
  .cpp-request-error {
    margin: 0;
    padding: 11px 12px;
    border: 1px solid rgba(252, 165, 165, 0.35);
    border-radius: 10px;
    background: rgba(127, 29, 29, 0.2);
    color: #fecaca;
    font-size: 0.82rem;
    line-height: 1.5;
  }
  .cpp-resend-countdown {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    margin: -7px 0 0;
    color: rgba(255,255,255,0.62);
    font-size: 0.78rem;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
  .cpp-countdown-icon { animation: cpp-countdown-spin 2s linear infinite; }
  @keyframes cpp-countdown-spin { to { transform: rotate(360deg); } }

  /* Button */
  .cpp-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 48px;
    padding: 0 24px;
    border-radius: 14px;
    font-size: 0.92rem;
    font-weight: 700;
    border: none;
    cursor: pointer;
    text-decoration: none;
    transition: transform 0.15s, box-shadow 0.2s, background 0.2s;
    width: 100%;
  }
  .cpp-btn:active { transform: scale(0.97); }
  .cpp-btn--primary {
    background: linear-gradient(135deg, #ffdc63 0%, #f0ab00 100%);
    color: #0a3a47;
    box-shadow: 0 4px 18px rgba(252,211,77,0.22);
  }
  .cpp-btn--primary:hover:not(:disabled) {
    background: linear-gradient(135deg, #ffe27b 0%, #f4b923 100%);
    box-shadow: 0 6px 24px rgba(252,211,77,0.32);
    transform: translateY(-1px);
  }
  .cpp-btn--primary:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
  .cpp-btn--secondary {
    margin-top: 9px;
    border: 1px solid rgba(255,255,255,0.15);
    background: transparent;
    color: rgba(255,255,255,0.7);
    box-shadow: none;
  }
  .cpp-btn--secondary:hover {
    border-color: rgba(255,255,255,0.28);
    background: rgba(255,255,255,0.06);
    color: #fff;
  }

  /* Security note */
  .cpp-security-note {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
    color: rgba(255,255,255,0.55);
    margin: 0;
  }

  /* Utility */
  .cpp-spin {
    animation: cpp-spin 0.8s linear infinite;
  }
  @keyframes cpp-spin { to { transform: rotate(360deg); } }

  @media (prefers-reduced-motion: reduce) {
    .cpp-orb { animation: none !important; }
    .cpp-shell { transition: none !important; }
    .cpp-pane { animation: none !important; }
    .cpp-success-ring { animation: none !important; }
    .cpp-countdown-icon { animation: none !important; }
  }
  @media (max-width: 480px) {
    .cpp-root { padding: 28px 16px; }
    .cpp-pane { padding: 26px 22px; }
  }
`;export{ve as default};
