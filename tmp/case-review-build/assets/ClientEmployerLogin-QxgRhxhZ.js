import{j as e,r as s}from"./react-vendor-GT99tIwz.js";import{a as q,e as W,L as _}from"./router-D5dd3fo2.js";import{bt as O,t as E,bu as U,bv as V,bw as J,y as K,bx as Q,bl as X}from"./index-9HF-9ScM.js";import{B as A}from"./button-_aAvz0Hc.js";import{P as Z}from"./phone-input-Ba5SXfxE.js";import{A as ee}from"./arrow-left-D8MTh1oG.js";import{E as M}from"./eye-off-zHr09T_z.js";import{E as I}from"./eye-BlclxfDm.js";import"./query-_pkXeNo7.js";import"./supabase-BkBBw7Nv.js";import"./index-D1CjpAgF.js";import"./index-C07zFVBG.js";import"./chevron-down-BUSvEECX.js";const re=()=>e.jsxs("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 24 24",className:"h-4 w-4","aria-hidden":"true",children:[e.jsx("path",{d:"M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z",fill:"#4285F4"}),e.jsx("path",{d:"M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z",fill:"#34A853"}),e.jsx("path",{d:"M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z",fill:"#FBBC05"}),e.jsx("path",{d:"M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z",fill:"#EA4335"})]}),ae=()=>e.jsx("svg",{xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 24 24",className:"h-4 w-4","aria-hidden":"true",children:e.jsx("path",{d:"M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.792-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.97h-1.513c-1.491 0-1.956.93-1.956 1.886v2.267h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z",fill:"#1877F2"})}),te=({disabled:d,enableFacebook:f=!1,redirectTo:r})=>{const m=async()=>{try{await O(r)}catch(o){E.error(o instanceof Error?o.message:"Google sign-in failed")}},p=async()=>{try{await U(r)}catch(o){E.error(o instanceof Error?o.message:"Facebook sign-in failed")}};return e.jsxs("div",{className:"space-y-2",children:[e.jsxs(A,{type:"button",variant:"outline",size:"lg",className:"w-full font-body gap-2",onClick:()=>void m(),disabled:d,children:[e.jsx(re,{}),"Continue with Google"]}),f&&e.jsxs(A,{type:"button",variant:"outline",size:"lg",className:"w-full font-body gap-2",onClick:()=>void p(),disabled:d,children:[e.jsx(ae,{}),"Continue with Facebook"]})]})},we=()=>{const d=q(),[f]=W(),[r,m]=s.useState(!0),[p,o]=s.useState(!1),[x,B]=s.useState(!1),[k,L]=s.useState(""),[t,G]=s.useState(""),[l,h]=s.useState(""),[w,T]=s.useState(""),[N,H]=s.useState(""),[C,Y]=s.useState(""),[v,y]=s.useState(!1),[b,g]=s.useState(null),{toast:c}=V(),j=J(f.get("redirectTo")),R=async a=>{var S,z,F;if(a.preventDefault(),!r&&t!==l){c({title:"Passwords do not match",description:"Please make sure both passwords are the same.",variant:"destructive"});return}if(!r&&t.length<6){c({title:"Password too short",description:"Password must be at least 6 characters.",variant:"destructive"});return}try{y(!0);const n=Q(),u=k.trim();if(r){const{data:i,error:D}=await n.auth.signInWithPassword({email:u,password:t});if(D)throw D;const $=((S=i==null?void 0:i.user)==null?void 0:S.email_confirmed_at)??((z=i==null?void 0:i.user)==null?void 0:z.confirmed_at)??null;if(i!=null&&i.user&&!$){c({title:"Email not verified",description:"Please verify your email before logging in.",variant:"destructive"}),await n.auth.signOut({scope:"local"}),y(!1);return}if(!((F=i.session)==null?void 0:F.access_token))throw new Error("No session returned from Supabase");c({title:"Login Successful",description:"You can now view your assigned maids."}),d(j,{replace:!0}),X();return}const{data:se,error:P}=await n.auth.signUp({email:u,password:t,options:{emailRedirectTo:`${window.location.origin}/auth/callback?redirectTo=${encodeURIComponent(j)}`,data:{full_name:w.trim(),name:w.trim(),phone:C.trim(),company:N.trim()}}});if(P)throw P;c({title:"Check your Gmail for verification",description:"We sent a verification email. Please verify before logging in."}),m(!0),h("")}catch(n){console.error("Authentication failed:",n);const u=n instanceof Error?n.message:"";if(r&&/invalid login credentials|invalid credentials/i.test(u)){g({kind:"error",message:"Email or password is incorrect. Try again, or use Forgot password to reset it."});return}c({title:"Authentication Failed",description:u||"Unable to continue",variant:"destructive"})}finally{y(!1)}};return e.jsxs(e.Fragment,{children:[e.jsx("style",{children:`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&display=swap');

        .cel-root {
          font-family: 'DM Sans', sans-serif;
          min-height: 100vh;
          background: #0a3a47;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 1.5rem;
          position: relative;
          overflow: hidden;
        }

        /* Ambient orbs */
        .cel-orb {
          position: absolute;
          border-radius: 9999px;
          filter: blur(90px);
          pointer-events: none;
          animation: cel-drift 14s ease-in-out infinite alternate;
        }
        .cel-orb-1 {
          width: 480px; height: 480px;
          background: radial-gradient(circle, rgba(252,211,77,0.14) 0%, transparent 70%);
          top: -120px; right: -100px;
        }
        .cel-orb-2 {
          width: 320px; height: 320px;
          background: radial-gradient(circle, rgba(252,211,77,0.07) 0%, transparent 70%);
          bottom: -80px; left: -80px;
          animation-delay: -6s;
        }
        .cel-orb-3 {
          width: 180px; height: 180px;
          background: radial-gradient(circle, rgba(252,211,77,0.09) 0%, transparent 70%);
          top: 38%; left: 8%;
          animation-delay: -3s;
        }
        @keyframes cel-drift {
          from { transform: translate(0, 0) scale(1); }
          to   { transform: translate(18px, 26px) scale(1.07); }
        }

        .cel-root::before {
          content: '';
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(252,211,77,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(252,211,77,0.025) 1px, transparent 1px);
          background-size: 52px 52px;
          pointer-events: none;
        }

        .cel-card {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 460px;
          animation: cel-rise 0.55s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes cel-rise {
          from { opacity: 0; transform: translateY(28px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        .cel-back-link {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.82rem;
          font-weight: 500;
          color: rgba(252,211,77,0.7);
          text-decoration: none;
          margin-bottom: 1.5rem;
          transition: color 0.2s;
          letter-spacing: 0.01em;
        }
        .cel-back-link:hover { color: #FCD34D; }

        /* Tab switcher */
        .cel-tabs {
          display: flex;
          background: rgba(0,0,0,0.25);
          border: 1px solid rgba(252,211,77,0.2);
          border-radius: 14px;
          padding: 4px;
          margin-bottom: 1.25rem;
          gap: 4px;
        }
        .cel-tab {
          flex: 1;
          padding: 0.6rem 1rem;
          border-radius: 10px;
          border: none;
          background: transparent;
          color: rgba(255,255,255,0.45);
          font-family: 'DM Sans', sans-serif;
          font-size: 0.85rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .cel-tab:hover:not(.cel-tab--active) {
          color: rgba(255,255,255,0.75);
          background: rgba(255,255,255,0.06);
        }
        .cel-tab--active {
          background: #FCD34D;
          color: #0a3a47;
          font-weight: 700;
          font-size: 0.85rem;
          box-shadow: 0 2px 14px rgba(252,211,77,0.35);
        }

        /* Glass panel */
        .cel-panel {
          background: rgba(8, 45, 56, 0.75);
          border: 1px solid rgba(252,211,77,0.2);
          border-radius: 24px;
          padding: 2.25rem 2rem;
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          box-shadow:
            0 0 0 1px rgba(0,0,0,0.2),
            0 24px 64px rgba(0,0,0,0.4),
            inset 0 1px 0 rgba(255,255,255,0.07);
        }

        /* Badge */
        .cel-badge {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          background: rgba(252,211,77,0.15);
          border: 1px solid rgba(252,211,77,0.35);
          border-radius: 999px;
          padding: 4px 12px;
          font-size: 0.7rem;
          font-weight: 700;
          color: #FCD34D;
          letter-spacing: 0.09em;
          text-transform: uppercase;
          margin-bottom: 0.85rem;
        }

        .cel-title {
          font-family: 'Playfair Display', serif;
          font-size: 1.8rem;
          font-weight: 700;
          color: #ffffff;
          margin: 0 0 0.5rem;
          line-height: 1.2;
          letter-spacing: -0.01em;
        }
        .cel-subtitle {
          font-size: 0.875rem;
          font-weight: 400;
          color: rgba(255,255,255,0.65);
          margin: 0 0 1.75rem;
          line-height: 1.6;
        }

        /* Divider */
        .cel-divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 1.25rem 0;
        }
        .cel-divider-line { flex: 1; height: 1px; background: rgba(255,255,255,0.1); }
        .cel-divider-text {
          font-size: 0.75rem;
          font-weight: 500;
          color: rgba(255,255,255,0.45);
          letter-spacing: 0.04em;
          white-space: nowrap;
        }

        /* Fields */
        .cel-field { margin-bottom: 1.1rem; }

        .cel-label {
          display: block;
          margin-bottom: 0.45rem;
          font-size: 0.775rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: #e2c84a;
        }

        .cel-input {
          width: 100%;
          border-radius: 11px;
          border: 1.5px solid rgba(255,255,255,0.14);
          background: rgba(0,0,0,0.2);
          padding: 0.78rem 1rem;
          font-size: 0.9rem;
          font-family: 'DM Sans', sans-serif;
          font-weight: 400;
          color: #ffffff;
          transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
          outline: none;
          box-sizing: border-box;
          caret-color: #FCD34D;
        }
        .cel-input::placeholder {
          color: rgba(255,255,255,0.28);
          font-weight: 300;
        }
        .cel-input:focus {
          border-color: rgba(252,211,77,0.55);
          background: rgba(0,0,0,0.3);
          box-shadow: 0 0 0 3px rgba(252,211,77,0.1);
        }
        .cel-input--error { border-color: rgba(239,68,68,0.65) !important; }
        .cel-input--error:focus { box-shadow: 0 0 0 3px rgba(239,68,68,0.12) !important; }

        .cel-input-wrap { position: relative; }
        .cel-eye-btn {
          position: absolute;
          right: 12px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          color: rgba(255,255,255,0.35);
          display: flex;
          padding: 4px;
          transition: color 0.2s;
          line-height: 1;
        }
        .cel-eye-btn:hover { color: #FCD34D; }

        .cel-error-msg {
          margin-top: 5px;
          font-size: 0.75rem;
          font-weight: 500;
          color: #f87171;
        }

        /* Optional tag inline */
        .cel-optional {
          font-size: 0.7rem;
          font-weight: 400;
          color: rgba(255,255,255,0.3);
          text-transform: none;
          letter-spacing: 0;
          margin-left: 4px;
        }

        /* Submit button */
        .cel-submit-btn {
          width: 100%;
          padding: 0.88rem 1rem;
          border-radius: 12px;
          border: none;
          background: linear-gradient(135deg, #FCD34D 0%, #f0ab00 100%);
          color: #0a3a47;
          font-family: 'DM Sans', sans-serif;
          font-size: 0.925rem;
          font-weight: 700;
          letter-spacing: 0.02em;
          cursor: pointer;
          transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          box-shadow: 0 4px 18px rgba(252,211,77,0.28);
          margin-top: 0.35rem;
          position: relative;
          overflow: hidden;
        }
        .cel-submit-btn::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 55%);
          pointer-events: none;
        }
        .cel-submit-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 8px 28px rgba(252,211,77,0.42);
        }
        .cel-submit-btn:active:not(:disabled) { transform: translateY(0); }
        .cel-submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        /* Ghost buttons */
        .cel-ghost-btn {
          width: 100%;
          padding: 0.78rem 1rem;
          border-radius: 12px;
          border: 1.5px solid rgba(255,255,255,0.15);
          background: transparent;
          color: rgba(255,255,255,0.7);
          font-family: 'DM Sans', sans-serif;
          font-size: 0.875rem;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s;
          margin-top: 0.6rem;
          letter-spacing: 0.01em;
        }
        .cel-ghost-btn:hover {
          background: rgba(255,255,255,0.07);
          color: #ffffff;
          border-color: rgba(255,255,255,0.28);
        }
        .cel-forgot-password {
          display: block;
          width: fit-content;
          margin: 0 0 0 auto;
          padding: 0.35rem 0;
          border: 0;
          background: transparent;
          color: #FCD34D;
          text-align: right;
        }
        .cel-forgot-password:hover {
          background: transparent;
          color: #ffe58a;
          border-color: transparent;
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        /* Stagger animation */
        .cel-field:nth-child(1) { animation: cel-rise 0.4s 0.08s both; }
        .cel-field:nth-child(2) { animation: cel-rise 0.4s 0.14s both; }
        .cel-field:nth-child(3) { animation: cel-rise 0.4s 0.20s both; }
        .cel-field:nth-child(4) { animation: cel-rise 0.4s 0.26s both; }
        .cel-field:nth-child(5) { animation: cel-rise 0.4s 0.32s both; }
        .cel-field:nth-child(6) { animation: cel-rise 0.4s 0.38s both; }

        @media (max-width: 480px) {
          .cel-panel { padding: 1.75rem 1.25rem; border-radius: 18px; }
          .cel-title { font-size: 1.5rem; }
        }
      `}),e.jsxs("div",{className:"cel-root",children:[e.jsx("div",{className:"cel-orb cel-orb-1"}),e.jsx("div",{className:"cel-orb cel-orb-2"}),e.jsx("div",{className:"cel-orb cel-orb-3"}),e.jsxs("div",{className:"cel-card",children:[e.jsxs(_,{to:"/",className:"cel-back-link",children:[e.jsx(ee,{size:14})," Back to Home"]}),e.jsxs("div",{className:"cel-tabs",children:[e.jsx("button",{className:`cel-tab${r?" cel-tab--active":""}`,onClick:()=>{m(!0),h(""),g(null)},children:"Sign In"}),e.jsx("button",{className:`cel-tab${r?"":" cel-tab--active"}`,onClick:()=>{m(!1),h(""),g(null)},children:"Create Account"})]}),e.jsxs("div",{className:"cel-panel",children:[e.jsxs("div",{style:{marginBottom:"1.75rem"},children:[e.jsxs("div",{className:"cel-badge",children:[e.jsx(K,{size:10}),r?"Employer Portal":"Join Us"]}),e.jsx("h1",{className:"cel-title",children:r?"Welcome back":"Create your account"}),e.jsx("p",{className:"cel-subtitle",children:r?"Sign in to view the maids assigned to you.":"Register to receive maid profiles from our team."})]}),e.jsxs("div",{children:[e.jsx(te,{disabled:v,redirectTo:j}),e.jsxs("div",{className:"cel-divider",children:[e.jsx("div",{className:"cel-divider-line"}),e.jsx("span",{className:"cel-divider-text",children:"or continue with email"}),e.jsx("div",{className:"cel-divider-line"})]}),e.jsxs("form",{onSubmit:a=>void R(a),children:[!r&&e.jsxs(e.Fragment,{children:[e.jsxs("div",{className:"cel-field",children:[e.jsx("label",{className:"cel-label",htmlFor:"cel-name",children:"Full Name"}),e.jsx("input",{id:"cel-name",type:"text",value:w,onChange:a=>T(a.target.value),className:"cel-input",placeholder:"John Dela Cruz",required:!0})]}),e.jsxs("div",{className:"cel-field",children:[e.jsx("label",{className:"cel-label",htmlFor:"cel-phone",children:"Phone Number"}),e.jsx(Z,{id:"cel-phone",value:C,onChange:Y,className:"cel-input",style:{"--phone-input-focus-border":"rgba(252,211,77,0.55)","--phone-input-focus-ring":"rgba(252,211,77,0.1)"}})]}),e.jsxs("div",{className:"cel-field",children:[e.jsxs("label",{className:"cel-label",htmlFor:"cel-company",children:["Company ",e.jsx("span",{className:"cel-optional",children:"(optional)"})]}),e.jsx("input",{id:"cel-company",type:"text",value:N,onChange:a=>H(a.target.value),className:"cel-input",placeholder:"Your company name"})]})]}),e.jsxs("div",{className:"cel-field",children:[e.jsx("label",{className:"cel-label",htmlFor:"cel-email",children:"Email Address"}),e.jsx("input",{id:"cel-email",type:"email",value:k,onChange:a=>{L(a.target.value),g(null)},className:"cel-input",placeholder:"employer@company.com",required:!0})]}),e.jsxs("div",{className:"cel-field",children:[e.jsx("label",{className:"cel-label",htmlFor:"cel-password",children:"Password"}),e.jsxs("div",{className:"cel-input-wrap",children:[e.jsx("input",{id:"cel-password",type:p?"text":"password",value:t,onChange:a=>{G(a.target.value),g(null)},className:`cel-input${!r&&t&&t.length<6?" cel-input--error":""}`,style:{paddingRight:"2.75rem"},placeholder:"••••••••",required:!0}),e.jsx("button",{type:"button",className:"cel-eye-btn","aria-label":p?"Hide password":"Show password",onClick:()=>o(a=>!a),children:p?e.jsx(M,{size:16}):e.jsx(I,{size:16})})]}),!r&&t&&t.length<6&&e.jsx("p",{className:"cel-error-msg",children:"Password must be at least 6 characters."})]}),!r&&e.jsxs("div",{className:"cel-field",children:[e.jsx("label",{className:"cel-label",htmlFor:"cel-confirm-password",children:"Confirm Password"}),e.jsxs("div",{className:"cel-input-wrap",children:[e.jsx("input",{id:"cel-confirm-password",type:x?"text":"password",value:l,onChange:a=>h(a.target.value),className:`cel-input${l&&t!==l?" cel-input--error":""}`,style:{paddingRight:"2.75rem"},placeholder:"••••••••",required:!0}),e.jsx("button",{type:"button",className:"cel-eye-btn","aria-label":x?"Hide password":"Show password",onClick:()=>B(a=>!a),children:x?e.jsx(M,{size:16}):e.jsx(I,{size:16})})]}),l&&t!==l&&e.jsx("p",{className:"cel-error-msg",children:"Passwords do not match."})]}),r&&e.jsx("button",{type:"button",className:"cel-forgot-password",onClick:()=>d("/client/change-password"),children:"Forgot password?"}),b&&e.jsx("p",{role:b.kind==="error"?"alert":"status",className:"mt-3 rounded-lg px-3 py-2 text-sm",style:{background:b.kind==="error"?"rgba(254,226,226,0.12)":"rgba(209,250,229,0.12)",color:b.kind==="error"?"#fecaca":"#bbf7d0"},children:b.message}),e.jsx("button",{type:"submit",className:"cel-submit-btn",disabled:v,children:v?"Please wait…":r?"Sign In":"Create Account"})]})]})]})]})]})]})};export{we as default};
