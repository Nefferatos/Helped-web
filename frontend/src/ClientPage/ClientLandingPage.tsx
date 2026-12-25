import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight, CheckCircle, HeartHandshake, Users, X, Star,
  Shield, ChevronRight, Search, Home, Heart, Baby, Backpack,
  BadgeCheck, Sparkles, Lock, UserCheck, TrendingUp,
  Award, SlidersHorizontal, LayoutGrid, ArrowUp, MapPin, Mail, Phone, Clock, MessageCircle, PhoneCall, Facebook, Youtube,
  Building2, BriefcaseBusiness, Share2,
} from "lucide-react";
import { FaTiktok } from "react-icons/fa6";
import { Link, useNavigate, useLocation } from "react-router-dom";
import PublicSiteNavbar from "@/components/PublicSiteNavbar";
import PublicSiteFooter from "@/components/PublicSiteFooter";
import ClientReviewRequest from "@/ClientPage/ClientReviewRequest";
import ClientRatingPopup from "@/ClientPage/ClientRatingPopup";
import AgencyReviewsShowcase from "@/components/AgencyReviewsShowcase";
import { toast } from "@/components/ui/sonner";
import { getStoredClient, getClientToken, refreshClientToken, type ClientUser } from "@/lib/clientAuth";
import { getMaidAge, getMaidPhotoPreviewUrl, MaidProfile } from "@/lib/maids";
import { useMaidNewBadge } from "@/hooks/useMaidNewBadge";
import { filterMaids } from "@/lib/maidFilter";
import { getSavedShortlistRefs, subscribeToShortlistRefs, toggleShortlistRef } from "@/lib/shortlist";
import { syncClientProfileFromSession } from "@/lib/supabaseAuth";
import { loadAuthenticatedMaidPhoto } from "@/lib/authenticatedMaidPhotos";
import culinaryImg from "./assets/culinary-optimized.webp";
import elderlyImg from "./assets/elderly-care-optimized.webp";
import familyImg from "./assets/family.jpg";
import heroImage from "./assets/maid1-optimized.webp";
import housekeepingImg from "./assets/housekeeping-optimized.webp";
import infantImg from "./assets/infant-care-optimized.webp";
import agencyBanner from "./assets/banner.jpeg";
import agencyBannerSecond from "./assets/banner2.webp";
import "./ClientTheme.css";

/* ─────────────────────────────────────────────────────────────────────────────
   GLOBAL STYLES
───────────────────────────────────────────────────────────────────────────── */
const GLOBAL_STYLES = `
  :root {
    --teal:        #0E4E5E;
    --teal-deep:   #0B3340;
    --teal-mid:    #1A6678;
    --teal-light:  #2A8FA6;
    --teal-pale:   #E0F4F7;
    --teal-frost:  #F0F9FF;
    --amber:       #FCD34D;
    --amber-dark:  #E8B800;
    --amber-deep:  #C49A00;
    --amber-light: #FEF3C7;
    --ink:         #0B1F25;
    --mist:        #F7FBFC;
    --border:      #C8E8EF;
  }

  *, *::before, *::after { box-sizing: border-box; }

  .client-landing p { font-size: 16px !important; }

  @keyframes morphOrb {
    0%,100% { border-radius: 60% 40% 55% 45% / 50% 60% 40% 50%; transform: scale(1) rotate(0deg); }
    33%      { border-radius: 40% 60% 45% 55% / 60% 40% 60% 40%; transform: scale(1.05) rotate(3deg); }
    66%      { border-radius: 55% 45% 60% 40% / 40% 55% 45% 55%; transform: scale(0.97) rotate(-2deg); }
  }
  @keyframes floatY {
    0%,100% { transform: translateY(0); }
    50%      { transform: translateY(-10px); }
  }
  @keyframes ticker {
    0%   { transform: translateX(0); }
    100% { transform: translateX(-50%); }
  }
  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(28px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes shimmer {
    0%   { background-position: -600px 0; }
    100% { background-position:  600px 0; }
  }
  @keyframes pulseAmber {
    0%,100% { box-shadow: 0 0 0 0 rgba(252,211,77,0.5); }
    50%      { box-shadow: 0 0 0 10px rgba(252,211,77,0); }
  }
  @keyframes slideInLeft {
    from { opacity: 0; transform: translateX(-32px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  @keyframes slideInRight {
    from { opacity: 0; transform: translateX(32px); }
    to   { opacity: 1; transform: translateX(0); }
  }
  @keyframes rotateSlow {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes backToTopIn {
    from { opacity: 0; transform: translateY(14px) scale(0.85); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes backToTopOut {
    from { opacity: 1; }
    to   { opacity: 0; }
  }
  @keyframes drawLine {
    from { width: 0; }
    to   { width: 100%; }
  }
  @keyframes countUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes heroAuroraDrift {
    0%, 100% { transform: translate3d(0,0,0) scale(1); opacity: .55; }
    35% { transform: translate3d(-42px,28px,0) scale(1.12); opacity: .8; }
    70% { transform: translate3d(28px,-18px,0) scale(.94); opacity: .62; }
  }
  @keyframes heroGridDrift {
    from { background-position: 0 0; }
    to { background-position: 52px 52px; }
  }
  @keyframes heroSparkFloat {
    0%, 100% { transform: translateY(0) rotate(0deg); opacity: .25; }
    50% { transform: translateY(-22px) rotate(12deg); opacity: .65; }
  }
  @keyframes heroTextReveal {
    from { opacity: 0; transform: translate3d(0,14px,0); }
    to { opacity: 1; transform: translate3d(0,0,0); }
  }
  @keyframes heroAccentSweep {
    from { transform: scaleX(0); opacity: 0; }
    to { transform: scaleX(1); opacity: 1; }
  }

  /* ── Fonts ── */
  .pf  { font-family: 'Playfair Display', Georgia, serif; }
  .int { font-family: 'Inter', system-ui, sans-serif; }

  /* ── Responsive type scale ── */
  .client-landing h1 { font-size: 48px !important; }
  .client-landing :where(p, a, button, label, input, select, option) {
    font-size: 16px !important;
  }
  .client-landing :where(.portal-access-title, .portal-access-description, .origin-card-note, .section-chip) {
    font-size: 16px !important;
  }
  .client-landing .filter-label {
    width: 140px !important;
    flex: 0 0 140px !important;
    color: #174F5D !important;
    line-height: 1.3;
    white-space: nowrap;
  }
  .client-landing .tag-pill { white-space: nowrap; }
  .client-landing .nat-lang-row > div { min-width: 0; }
  .client-landing .search-card :where(p, .portal-access-description) { color: #476F79 !important; }
  .client-landing :where(.input-styled, .select-styled)::placeholder {
    color: #668892 !important;
    opacity: 1;
  }
  @media (max-width: 1024px) { .client-landing h1 { font-size: 40px !important; } }
  @media (max-width: 640px) { .client-landing h1 { font-size: 32px !important; } }

  /* ── Buttons ── */
  .btn-amber {
    background: var(--amber);
    color: var(--ink);
    font-family: 'Inter', sans-serif;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.01em;
    padding: 13px 26px;
    border-radius: 6px;
    border: none;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    transition: transform 0.18s, box-shadow 0.18s, background 0.18s;
    box-shadow: 0 3px 0 var(--amber-deep), 0 6px 20px rgba(252,211,77,0.3);
    text-decoration: none;
    white-space: nowrap;
    position: relative;
    overflow: hidden;
  }
  .btn-amber::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.35) 50%, transparent 70%);
    transform: translateX(-100%);
    transition: transform 0.45s ease;
  }
  .btn-amber:hover::after { transform: translateX(100%); }
  .btn-amber:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 0 var(--amber-deep), 0 12px 32px rgba(252,211,77,0.4);
    background: #fdd96a;
  }
  .btn-amber:active { transform: translateY(1px); box-shadow: 0 2px 0 var(--amber-deep); }

  .btn-outline-teal {
    background: transparent;
    color: var(--teal-pale);
    font-family: 'Inter', sans-serif;
    font-size: 16px;
    font-weight: 600;
    letter-spacing: 0.01em;
    padding: 13px 24px;
    border-radius: 6px;
    border: 1.5px solid rgba(224,244,247,0.35);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    transition: all 0.2s;
    text-decoration: none;
    white-space: nowrap;
  }
  .btn-outline-teal:hover {
    border-color: var(--amber);
    color: var(--amber);
    background: rgba(252,211,77,0.08);
  }

  .btn-ghost-teal {
    background: transparent;
    color: var(--teal);
    font-family: 'Inter', sans-serif;
    font-size: 16px;
    font-weight: 600;
    padding: 12px 22px;
    border-radius: 6px;
    border: 1.5px solid var(--teal-light);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    transition: all 0.18s;
    white-space: nowrap;
  }
  .btn-ghost-teal:hover {
    background: var(--teal);
    color: #fff;
    border-color: var(--teal);
  }

  /* ── Ticker ── */
  .ticker-track {
    display: flex;
    gap: 0;
    width: max-content;
    animation: ticker 32s linear infinite;
  }
  .ticker-track:hover { animation-play-state: paused; }

  /* ── Search card ── */
  .search-card {
    background: #fff;
    border-radius: 12px;
    border: 1.5px solid var(--border);
    box-shadow: 0 6px 0 var(--teal-pale), 0 20px 60px rgba(14,78,94,0.1);
    overflow: hidden;
  }

  .hero-search-card {
    margin: 42px auto 0;
    max-width: 1120px;
    padding: 18px;
    border-radius: 12px;
    background: rgba(255,255,255,0.97);
    border: 1px solid rgba(252,211,77,0.45);
    box-shadow: 0 18px 55px rgba(0,0,0,0.25), 0 4px 0 rgba(252,211,77,0.75);
    backdrop-filter: blur(12px);
  }
  .hero-search-fields {
    display: grid;
    grid-template-columns: minmax(220px,1.5fr) repeat(3,minmax(150px,1fr)) auto;
    gap: 10px;
    align-items: end;
  }
  .hero-search-field label {
    display: block;
    margin: 0 0 6px;
    color: #0E4E5E;
    font-size: 16px;
    font-weight: 800;
    letter-spacing: .08em;
    text-transform: uppercase;
  }

  .search-hero::before,
  .search-hero::after {
    content: "";
    position: absolute;
    border-radius: 999px;
    pointer-events: none;
  }
  .search-hero::before {
    width: 460px;
    height: 460px;
    top: -260px;
    right: -90px;
    background: radial-gradient(circle, rgba(252,211,77,.32), rgba(252,211,77,0) 70%);
    animation: heroAuroraDrift 12s ease-in-out infinite;
  }
  .search-hero::after {
    width: 380px;
    height: 380px;
    bottom: -260px;
    left: -120px;
    background: radial-gradient(circle, rgba(78,205,225,.2), rgba(78,205,225,0) 70%);
    animation: heroAuroraDrift 15s 2s ease-in-out infinite reverse;
  }

  /* ── Portal access bar ── */
  .portal-access-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
  }
  .portal-access-card {
    min-width: 0;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 14px;
    border: 1px solid rgba(255,255,255,.14);
    border-radius: 9px;
    color: #fff;
    background: rgba(255,255,255,.055);
    text-decoration: none;
    transition: transform .2s ease, border-color .2s ease, background .2s ease, box-shadow .2s ease;
  }
  .portal-access-card:hover {
    transform: translateY(-2px);
    border-color: rgba(252,211,77,.55);
    background: rgba(255,255,255,.1);
    box-shadow: 0 8px 22px rgba(3,24,31,.22);
  }
  .portal-access-icon {
    width: 38px;
    height: 38px;
    flex: 0 0 38px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 8px;
    color: #0B3340;
    background: #FCD34D;
    box-shadow: 0 3px 0 #C49A00;
  }
  .portal-access-copy { min-width: 0; flex: 1; }
  .portal-access-title { display: block; font-size: 16px; font-weight: 800; line-height: 1.25; }
  .portal-access-description { display: block; margin-top: 2px; color: rgba(255,255,255,.58); font-size: 16px; line-height: 1.35; }
  .portal-access-arrow { flex: 0 0 auto; color: #FCD34D; transition: transform .2s ease; }
  .portal-access-card:hover .portal-access-arrow { transform: translateX(3px); }

  /* ── Helper origin gallery ── */
  .origin-gallery {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
  }
  .origin-card {
    position: relative;
    width: 100%;
    height: 280px;
    min-width: 0;
    overflow: hidden;
    border-radius: 12px;
    color: #fff;
    background: #0B3340;
    text-decoration: none;
    box-shadow: 0 10px 28px rgba(11,51,64,.12);
    transition: transform .25s ease, box-shadow .25s ease;
  }
  .origin-card:hover { transform: translateY(-5px); box-shadow: 0 18px 38px rgba(11,51,64,.22); }
  .origin-card img { width:100%; height:100%; object-fit:cover; display:block; transition:transform .5s ease; }
  .origin-card:hover img { transform: scale(1.045); }
  .origin-card::after { content:""; position:absolute; inset:0; background:linear-gradient(to top, rgba(6,29,38,.94), rgba(6,29,38,.05) 68%); }
  .origin-card-copy { position:absolute; z-index:1; left:16px; right:16px; bottom:15px; }
  .origin-card-title { display:flex; align-items:center; justify-content:space-between; gap:8px; font-family:'Playfair Display',Georgia,serif; font-size:16px; font-weight:800; }
  .origin-card-note { display:block; margin-top:3px; color:rgba(255,255,255,.67); font-size:16px; line-height:1.4; }
  .search-hero-motion-grid {
    position: absolute;
    inset: 0;
    pointer-events: none;
    opacity: .42;
    background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px);
    background-size: 52px 52px;
    animation: heroGridDrift 18s linear infinite;
  }
  .search-hero-spark {
    position: absolute;
    width: 9px;
    height: 9px;
    border: 2px solid rgba(252,211,77,.65);
    border-radius: 3px;
    pointer-events: none;
    animation: heroSparkFloat 5s ease-in-out infinite;
  }
  .search-hero-spark--one { top: 18%; left: 4%; }
  .search-hero-spark--two { top: 12%; right: 7%; width: 6px; height: 6px; animation-delay: 1.3s; }
  .search-hero-spark--three { bottom: 22%; right: 3%; width: 12px; height: 12px; animation-delay: 2.6s; }
  .search-hero-chip,
  .search-hero-title-line,
  .search-hero-description,
  .search-hero-trust {
    opacity: 0;
    will-change: transform, opacity;
    animation: heroTextReveal .95s cubic-bezier(.16,1,.3,1) forwards;
  }
  .search-hero-chip { animation-delay: .06s; }
  .search-hero-title-line { display: inline-block; }
  .search-hero-title-line--one { animation-delay: .14s; }
  .search-hero-title-line--two { animation-delay: .25s; position: relative; }
  .search-hero-title-line--three { animation-delay: .36s; }
  .search-hero-description { animation-delay: .48s; }
  .search-hero-trust { animation-delay: .6s; }
  .search-hero-title-line--two::after {
    content: "";
    position: absolute;
    left: 2%;
    right: 2%;
    bottom: -3px;
    height: 2px;
    border-radius: 99px;
    background: linear-gradient(90deg, #FCD34D, rgba(252,211,77,0));
    transform-origin: left;
    animation: heroAccentSweep 1s .76s cubic-bezier(.16,1,.3,1) both;
  }
  .search-hero-intro {
    position: relative;
    z-index: 1;
    max-width: none;
    margin: 0;
    display: block;
    align-items: center;
  }
  .search-hero-layout {
    position: relative;
    z-index: 1;
    max-width: 1580px;
    margin: 0 auto;
    padding: 0 42px;
    display: grid;
    grid-template-columns: minmax(0,1fr) minmax(520px,.98fr);
    align-items: center;
    gap: clamp(36px,5vw,82px);
  }
  .search-hero-form-card {
    max-width: none;
    margin: 0;
    overflow: hidden;
    border: 0 !important;
    border-radius: 20px;
    background: #fff;
    box-shadow: 0 22px 58px rgba(2,34,68,.25) !important;
  }
  .search-hero-form-heading {
    padding: 24px 28px 0;
    color: #14263d;
    font-size: 21px;
    font-weight: 800;
  }
  .search-hero-form-heading span {
    display: inline-flex;
    align-items: center;
    gap: 9px;
  }
  .search-hero-form-heading svg { display: none; }
  .search-hero .search-hero-form-card .search-body {
    padding: 16px 28px 26px !important;
    gap: 16px !important;
    background: #fff;
  }
  .search-hero-form-card .filter-label {
    width: 112px !important;
    flex-basis: 112px;
    color: #56657a !important;
    font-size: 12px !important;
    letter-spacing: 0 !important;
    text-transform: none !important;
  }
  .search-hero-form-card .tag-pill {
    padding: 9px 13px;
    border-radius: 8px;
  }
  .search-hero-form-card .search-hero-offdays {
    display: flex;
    align-items: center;
    gap: 9px;
    color: #23334a;
    font-size: 14px;
  }
  .search-hero-form-card .search-hero-offdays input { width: 17px; height: 17px; accent-color: #0879d2; }
  .search-hero-form-actions {
    display: grid !important;
    grid-template-columns: 1fr;
    gap: 12px !important;
    padding-top: 0 !important;
    border-top: 0 !important;
  }
  .search-hero-submit {
    min-height: 54px;
    width: 100%;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    border: 0;
    border-radius: 999px;
    background: linear-gradient(180deg,#ff9d00 0%,#ff8700 100%);
    box-shadow: 0 5px 0 #d96e00,0 10px 20px rgba(255,135,0,.22);
    color: #fff;
    font-size: 16px;
    font-weight: 800;
    cursor: pointer;
    transition: transform .16s ease,box-shadow .16s ease;
  }
  .search-hero-submit:hover { transform: translateY(-2px); box-shadow: 0 7px 0 #d96e00,0 14px 24px rgba(255,135,0,.28); }
  .search-hero-submit:active { transform: translateY(2px); box-shadow: 0 2px 0 #d96e00; }
  .search-hero-request { display: block; text-align: center; color: #68768a; font-size: 13px; }
  .search-hero-request button { display: inline-flex; align-items: center; gap: 4px; border: 0; padding: 0; background: none; color: #0879d2; font-weight: 700; text-decoration: underline; cursor: pointer; }
  .search-hero-quick-links {
    display: flex;
    flex-wrap: wrap;
    gap: 9px;
    margin-top: 22px;
  }
  .search-hero-quick-links button {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    border: 1px solid rgba(255,255,255,.34);
    border-radius: 999px;
    padding: 9px 13px;
    background: rgba(255,255,255,.12);
    color: #fff;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: background .16s ease,transform .16s ease;
  }
  .search-hero-quick-links button:hover { background: rgba(255,255,255,.22); transform: translateY(-1px); }
  .search-hero-stats { display: flex; flex-wrap: wrap; gap: 32px; margin-top: 26px; color: #fff; }
  .search-hero-stats div { display: grid; gap: 3px; }
  .search-hero-stats strong { font-size: 26px; line-height: 1.1; font-weight: 850; }
  .search-hero-stats span { color: rgba(255,255,255,.78); font-size: 12px; }
  .landing-maid-listing-grid {
    display: grid;
    grid-template-columns: repeat(6,minmax(0,1fr));
    gap: 12px;
  }
  .landing-maid-listing-card {
    display: flex;
    min-height: 106px;
    align-items: center;
    gap: 14px;
    border: 1px solid #dce5ef;
    border-radius: 16px;
    padding: 16px 18px;
    background: #fff;
    color: #12233a;
    text-align: left;
    text-decoration: none;
    box-shadow: 0 1px 2px rgba(15,36,61,.025);
    transition: border-color .16s ease,box-shadow .16s ease,transform .16s ease;
  }
  .landing-maid-listing-card:hover {
    transform: translateY(-2px);
    border-color: #ff9a32;
    box-shadow: 0 8px 20px rgba(24,53,84,.09);
  }
  .landing-maid-listing-icon {
    display: inline-flex;
    width: 32px;
    min-width: 32px;
    align-items: center;
    justify-content: center;
    font-size: 24px;
    line-height: 1;
  }
  .landing-maid-listing-copy { display: grid; min-width: 0; gap: 3px; }
  .landing-maid-listing-title { color: #12233a; font-size: 14px; font-weight: 800; line-height: 1.45; }
  .landing-maid-listing-subtitle { color: #52647d; font-size: 12px; line-height: 1.5; }
  .landing-browse-layout {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 190px;
    align-items: start;
    gap: 14px;
    max-width: 1500px;
    margin: 0 24px 0 max(24px, calc((100% - 1280px) / 2));
  }
  .landing-agency-ads { position: sticky; top: 92px; align-self: start; display: flex; width: 190px; flex-direction: column; gap: 14px; }
  .landing-agency-ad {
    display: block;
    flex: 0 0 auto;
    width: 100%;
    height: auto;
    overflow: hidden;
    background: transparent;
  }
  .landing-agency-ad img { display: block; width: 100%; height: auto; object-fit: contain; object-position: center top; }
  @media (max-width: 1390px) {
    .landing-browse-layout { display: block; max-width: 1280px; margin: 0 auto; padding: 0 24px; }
    .landing-agency-ads {
      position: static;
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
      max-width: 420px;
      margin: 24px auto 0;
    }
    .landing-agency-ad { display: block; width: 100%; }
  }
  @media (max-width: 1180px) { .landing-maid-listing-grid { grid-template-columns: repeat(4,minmax(0,1fr)); } }
  @media (max-width: 820px) { .landing-maid-listing-grid { grid-template-columns: repeat(3,minmax(0,1fr)); } }
  @media (max-width: 600px) {
    .landing-agency-ads {
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 100%;
      max-width: 420px;
      overflow: visible;
      padding: 0;
    }
    .landing-agency-ad {
      flex: 0 0 auto;
      width: 100%;
    }
    .landing-maid-listing-grid { grid-template-columns: repeat(2,minmax(0,1fr)); gap: 9px; }
    .landing-maid-listing-card { min-height: 92px; gap: 9px; padding: 12px 10px; border-radius: 13px; }
    .landing-maid-listing-icon { width: 27px; min-width: 27px; font-size: 21px; }
    .landing-maid-listing-title { font-size: 13px; }
    .landing-maid-listing-subtitle { font-size: 11px; }
  }
  @media (max-width: 1000px) {
    .search-hero-layout { grid-template-columns: minmax(0,1fr) minmax(420px,.95fr); gap: 28px; padding: 0 28px; }
    .search-hero-form-card .filter-label { width: 92px !important; flex-basis: 92px; }
  }
  @media (max-width: 820px) {
    .search-hero-layout { grid-template-columns: 1fr; max-width: 680px; gap: 28px; }
    .search-hero-intro > div { max-width: none !important; }
    .search-hero-form-card { width: 100%; }
  }
  .search-hero-trust {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-start;
    gap: 8px;
    margin-top: 18px;
  }
  .search-hero-trust span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 10px;
    border-radius: 5px;
    color: rgba(255,255,255,.9);
    background: rgba(255,255,255,.08);
    border: 1px solid rgba(255,255,255,.17);
    font-size: 16px;
    font-weight: 750;
    white-space: nowrap;
  }
  .search-hero-image {
    position: relative;
    min-height: 270px;
    overflow: hidden;
    border-radius: 14px;
    border: 2px solid rgba(255,255,255,.8);
    box-shadow: 0 22px 50px rgba(14,78,94,.2), 10px 10px 0 rgba(252,211,77,.6);
  }
  .search-hero-image img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .search-hero-image::after {
    content: "";
    position: absolute;
    inset: 0;
    background: linear-gradient(180deg, transparent 55%, rgba(11,51,64,.28));
    pointer-events: none;
  }
  .search-hero .search-card {
    position: relative;
    z-index: 1;
    border-color: rgba(252,211,77,.55);
    box-shadow: 0 8px 0 rgba(252,211,77,.22), 0 30px 75px rgba(0,0,0,.3);
  }
  .search-hero .search-body {
    background: linear-gradient(135deg, #ffffff 0%, #f6fcfd 60%, #fffaf0 100%);
  }

  /* ── Tag pill ── */
  .tag-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border-radius: 4px;
    font-size: 16px;
    font-weight: 600;
    border: 1.5px solid var(--border);
    background: var(--teal-frost);
    color: var(--teal);
    cursor: pointer;
    transition: all 0.15s;
    font-family: 'Inter', sans-serif;
  }
  .tag-pill.active {
    background: var(--teal);
    border-color: var(--teal-deep);
    color: #fff;
    box-shadow: 0 2px 0 var(--teal-deep);
  }
  .tag-pill:hover:not(.active) {
    border-color: var(--teal-light);
    background: var(--teal-pale);
  }

  /* ── Inputs ── */
  .select-styled {
    appearance: none;
    width: 100%;
    padding: 11px 14px;
    border: 1.5px solid var(--border);
    border-radius: 6px;
    font-size: 16px;
    font-weight: 500;
    color: var(--teal-deep);
    background: var(--teal-frost);
    font-family: 'Inter', sans-serif;
    outline: none;
    cursor: pointer;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .select-styled:focus {
    border-color: var(--teal);
    box-shadow: 0 0 0 3px rgba(14,78,94,0.12);
  }

  .input-styled {
    width: 100%;
    padding: 11px 40px 11px 14px;
    border: 1.5px solid var(--border);
    border-radius: 6px;
    font-size: 16px;
    font-weight: 500;
    color: var(--teal-deep);
    background: var(--teal-frost);
    font-family: 'Inter', sans-serif;
    outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .input-styled::placeholder { color: #9BBFC8; }
  .input-styled:focus {
    border-color: var(--teal);
    box-shadow: 0 0 0 3px rgba(14,78,94,0.12);
  }

  /* ── Section chip ── */
  .section-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: 3px;
    font-size: 16px;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    font-family: 'Inter', sans-serif;
  }

  /* ── Feature card ── */
  .feature-card {
    background: #fff;
    border: 1.5px solid var(--border);
    border-radius: 10px;
    padding: 24px;
    display: flex;
    gap: 18px;
    align-items: flex-start;
    transition: all 0.25s;
    position: relative;
    overflow: hidden;
  }
  .feature-card::before {
    content: '';
    position: absolute;
    left: 0; top: 0; bottom: 0;
    width: 3px;
    background: var(--amber);
    transform: scaleY(0);
    transform-origin: bottom;
    transition: transform 0.3s ease;
  }
  .feature-card:hover::before { transform: scaleY(1); }
  .feature-card:hover {
    border-color: var(--teal-light);
    box-shadow: 0 12px 40px rgba(14,78,94,0.12);
    transform: translateY(-3px);
  }

  /* ── Service card ── */
  .service-card {
    border-radius: 10px;
    overflow: hidden;
    position: relative;
    height: 340px;
    transition: transform 0.3s cubic-bezier(0.34,1.56,0.64,1), box-shadow 0.3s;
  }
  .service-card:hover { transform: translateY(-6px); box-shadow: 0 28px 60px rgba(11,51,64,0.35); }
  .service-card img { width:100%; height:100%; object-fit:cover; transition: transform 0.6s ease; }
  .service-card:hover img { transform: scale(1.07); }
  .service-overlay {
    position: absolute; inset: 0;
    background: linear-gradient(to top, rgba(11,51,64,0.95) 0%, rgba(11,51,64,0.4) 50%, transparent 100%);
  }
  .service-card-badge {
    position: absolute;
    top: 14px; right: 14px;
    background: var(--amber);
    color: var(--ink);
    font-family: 'Inter', sans-serif;
    font-size: 16px;
    font-weight: 700;
    padding: 4px 10px;
    border-radius: 3px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  /* ── Stat card ── */
  .stat-card {
    background: rgba(255,255,255,0.07);
    border: 1px solid rgba(255,255,255,0.12);
    border-radius: 10px;
    padding: 18px 16px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    transition: background 0.2s, border-color 0.2s, transform 0.2s;
    animation: countUp 0.6s ease both;
  }
  .stat-card:hover {
    background: rgba(252,211,77,0.1);
    border-color: rgba(252,211,77,0.35);
    transform: translateY(-2px);
  }

  /* ── Maid grid: 6 cols × 2 rows ── */
  .maid-grid {
    display: grid;
    gap: 16px;
    grid-template-columns: repeat(6, 1fr);
  }
  @media (max-width: 1100px) { .maid-grid { grid-template-columns: repeat(4, 1fr); gap: 12px; } }
  @media (max-width: 700px)  { .maid-grid { grid-template-columns: repeat(3, 1fr); gap: 10px; } }
  @media (max-width: 480px)  { .maid-grid { grid-template-columns: repeat(2, 1fr); gap: 8px; } }

  @media (max-width: 760px) {
    .portal-access-grid { grid-template-columns: 1fr; }
    .portal-access-description { font-size: 16px; }
    .origin-gallery { grid-template-columns: repeat(2, minmax(0,1fr)); }
    .origin-card { height: 250px; }
    .nat-lang-row { flex-direction: column !important; }
    .nat-lang-row > div { width: 100%; }
  }
  .feature-card-copy { flex: 1; min-width: 0; }
  .feature-card-heading { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; margin-bottom:6px; min-width:0; }
  .feature-card-title { min-width:0; overflow-wrap:anywhere; }
  .feature-card-stat { text-align:right; flex-shrink:0; min-width:0; }
  .feature-card-stat-label { overflow-wrap:anywhere; }
  @media (max-width: 540px) {
    .filter-row, .nat-lang-row > div { align-items: stretch !important; flex-direction: column !important; gap: 8px !important; }
    .client-landing .filter-label { width: auto !important; flex-basis: auto !important; padding-top: 0 !important; }
  }
  @media (max-width: 460px) { .origin-gallery { grid-template-columns: 1fr; } .origin-card { height: 280px; } }

  /* ── Maid card (unchanged structure) ── */
  .maid-card {
    background: #fff;
    border: 2px solid var(--border);
    border-radius: 0;
    overflow: hidden;
    transition: all 0.22s cubic-bezier(0.34,1.56,0.64,1);
    cursor: pointer;
    display: flex;
    flex-direction: column;
  }
  .maid-card:hover {
    border-color: var(--amber-dark);
    transform: translateY(-5px) scale(1.025);
    box-shadow: 0 20px 50px rgba(14,78,94,0.18), 0 3px 0 var(--amber-dark);
  }
  .maid-card img {
    width: 100%;
    height: auto;
    aspect-ratio: 3/4;
    object-fit: contain;
    display: block;
    background: #f5f9fa;
  }
  .maid-card-info { padding: 10px 12px 12px; }
  @media (max-width: 480px) { .maid-card-info { padding: 8px 10px 10px; } }

  /* ── Nationality browse panels ── */
  .nationality-panel { overflow: hidden; border: 1px solid var(--border); border-radius: 9px; background: #fff; }
  .nationality-panel + .nationality-panel { margin-top: 16px; }
  .nationality-panel-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 9px 12px; border-bottom: 1px solid var(--border); background: linear-gradient(180deg, #f7fcfd, #e0f4f7); }
  .nationality-panel-title { margin: 0; color: var(--teal); font: 800 16px/1.2 'Inter', sans-serif; }
  .nationality-panel-link { color: var(--teal); font: 700 13px/1.3 'Inter', sans-serif; text-align: right; text-decoration: underline; }
  .nationality-preview-grid { position: relative; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 14px; padding: 14px 16px 16px; }
  .nationality-preview { display: flex; width: 100%; min-width: 0; overflow: hidden; flex-direction: column; border: 1px solid var(--teal); border-radius: 0; background: #fff; color: var(--ink); text-align: left; text-decoration: none; font: inherit; box-shadow: 0 5px 0 #0b4552, 0 9px 17px rgba(7,43,53,.17), inset 0 1px 0 rgba(255,255,255,.9); transition: border-color .18s ease, box-shadow .18s ease, transform .18s ease, filter .18s ease; }
  .nationality-preview-main { display: block; width: 100%; padding: 0; border: 0; background: #fff; color: inherit; text-align: inherit; text-decoration: none; font: inherit; cursor: pointer; appearance: none; }
  .nationality-preview-photo { width: 100%; aspect-ratio: 4 / 5; overflow: hidden; border-bottom: 3px solid var(--amber); background: linear-gradient(135deg,#d9f4f1 0%,#fff2bf 100%); }
  .nationality-preview-photo img { width: 100%; height: 100%; object-fit: contain; object-position: center; display: block; transition: transform .3s ease, filter .3s ease, opacity .2s ease; }
  .nationality-preview:hover .nationality-preview-photo img { transform: scale(1.025); }
  /* Keep the guest blur in the UI too: Wrangler's local image-transform mock
     does not support the blur option used by /photo-preview. */
  .nationality-preview.is-locked .nationality-preview-photo img { filter: blur(8px); }
  .nationality-preview-info { display: flex; min-height: 98px; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 9px 7px; text-align: center; background: linear-gradient(135deg,#fff 0%,#f2fbfc 58%,#fff9e7 100%); }
  .nationality-preview-info p { width: 100%; overflow: hidden; margin: 0; color: var(--ink); font: 700 13px/1.35 'Inter', sans-serif; font-size: 13px !important; text-overflow: ellipsis; white-space: nowrap; }
  .nationality-preview-info p:first-child { width: auto; max-width: 100%; padding: 4px 9px; border: 1px solid #e6b91e; background: linear-gradient(180deg,#fff0a8,#ffd84d); color: #604900; font-size: 14px !important; font-weight: 800; box-shadow: 0 2px 0 #c49a11, 0 3px 6px rgba(87,63,0,.16), inset 0 1px 0 rgba(255,255,255,.8); }
  .nationality-preview-info p:nth-child(2) { padding: 3px 8px; color: #fff; font-weight: 700; background: linear-gradient(180deg,#23889a,#0e596a); box-shadow: 0 2px 0 #083e4b, inset 0 1px 0 rgba(255,255,255,.2); }
  .nationality-preview-info p:nth-child(3) { color: var(--teal); font-weight: 800; }
  .nationality-preview-info p:nth-child(4) { color: var(--ink); font-size: 12px !important; font-weight: 700; }
  .nationality-preview-actions { display: grid; min-height: 46px; grid-template-columns: 1fr 1fr; border-top: 1px solid var(--amber); background: linear-gradient(180deg,#fff8df,#eaf6f7); }
  .nationality-preview-action { display: flex; min-width: 0; align-items: center; justify-content: center; border: 0; background: linear-gradient(180deg,#fff,#eef2f7); color: #475569; cursor: pointer; transition: transform .15s ease, filter .15s ease, box-shadow .15s ease; box-shadow: inset -1px 0 rgba(71,85,105,.12), inset 0 1px 0 rgba(255,255,255,.95); }
  .nationality-preview-action + .nationality-preview-action { border-left: 1px solid rgba(14,78,94,.18); background: linear-gradient(180deg,#d7f3f2,#9edbd9); color: #075160; box-shadow: inset 1px 0 rgba(14,78,94,.18), inset 0 1px 0 rgba(255,255,255,.85); }
  .nationality-preview-action svg { filter: drop-shadow(0 2px 0 rgba(6,50,60,.28)) drop-shadow(0 3px 4px rgba(6,50,60,.2)); stroke-width: 2.7; }
  .nationality-preview-action:hover, .nationality-preview-action:focus-visible { filter: brightness(1.06); transform: translateY(-2px); outline-color: var(--amber-dark); z-index: 1; }
  .nationality-preview-action:active { transform: translateY(1px); }
  .nationality-preview-action.is-saved { background: linear-gradient(180deg,#ffe4e9,#fda4b4); color: #be123c; box-shadow: inset -1px 0 rgba(190,18,60,.16), inset 0 1px 0 rgba(255,255,255,.8), 0 2px 0 rgba(190,18,60,.2); }
  .nationality-preview:hover { border-color: var(--amber-dark); box-shadow: 0 8px 0 #0b4552, 0 15px 24px rgba(7,43,53,.22), inset 0 1px 0 rgba(255,255,255,.95); transform: translateY(-4px); filter: saturate(1.08); }
  .nationality-preview:hover .nationality-preview-photo { border-color: var(--teal-light); }
  @media (prefers-reduced-motion: reduce) { .nationality-preview,.nationality-preview-photo img,.nationality-preview-action { transition:none; } }
  .nationality-guest-unlock {
    position: absolute; z-index: 3; top: 50%; left: 50%; width: min(360px, calc(100% - 30px));
    transform: translate(-50%, -50%); padding: 15px 18px; border-radius: 10px;
    background: linear-gradient(120deg, #0B3340 0%, #0E4E5E 54%, #1A6678 100%);
    border: 1px solid rgba(252,211,77,.38); box-shadow: 0 16px 36px rgba(11,51,64,.30);
    color: #fff; text-align: center; text-decoration: none;
  }
  .nationality-guest-unlock::before {
    content: ""; position: absolute; left: -13px; top: 50%; transform: translateY(-50%);
    border-top: 13px solid transparent; border-bottom: 13px solid transparent; border-right: 13px solid #0B3340;
  }
  .nationality-guest-unlock-title { display: flex; align-items: center; justify-content: center; gap: 8px; font: 800 15px/1.35 'Inter', sans-serif; }
  .nationality-guest-unlock-copy { margin: 4px 0 11px; color: rgba(255,255,255,.75); font: 500 12px/1.4 'Inter', sans-serif; }
  .nationality-guest-unlock-button { display: flex; align-items: center; justify-content: center; gap: 7px; min-height: 40px; border-radius: 7px; background: #FCD34D; color: #0B3340; font: 800 13px/1 'Inter', sans-serif; }
  .nationality-guest-unlock:hover .nationality-guest-unlock-button { background: #fdd96a; }
  @media (max-width: 1180px) { .nationality-preview-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 800px) { .nationality-preview-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
  .nationality-preview-mobile-extra { display: none; }
  @media (max-width: 520px) { .nationality-panel-header { align-items: flex-start; flex-direction: column; gap: 5px; } .nationality-panel-link { text-align: left; } .nationality-preview-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; padding: 12px; } .nationality-preview-mobile-extra { display: block; } .nationality-guest-unlock { padding: 16px; width: calc(100% - 24px); } .nationality-guest-unlock-title { font-size: 15px; } .nationality-guest-unlock-copy { display: none; } .nationality-guest-unlock-button { min-height: 40px; font-size: 13px; } }

  /* ── Pagination ── */
  .pagination-wrap {
    margin-top: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    flex-wrap: wrap;
  }
  .pagination-btn {
    min-width: 40px;
    height: 40px;
    padding: 0 12px;
    border-radius: 6px;
    border: 1.5px solid var(--border);
    background: #fff;
    font-family: 'Inter', sans-serif;
    font-size: 16px;
    font-weight: 600;
    color: var(--teal);
    cursor: pointer;
    transition: all 0.15s;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
  }
  .pagination-btn:hover:not(:disabled) {
    border-color: var(--teal);
    background: var(--teal);
    color: #fff;
  }
  .pagination-btn.active {
    background: var(--teal);
    border-color: var(--teal-deep);
    color: #fff;
    box-shadow: 0 2px 0 var(--teal-deep);
  }
  .pagination-btn:disabled { opacity: 0.35; cursor: not-allowed; }
  .pag-icon  { display: none; font-size: 22px; line-height: 1; }
  .pag-label { display: inline; }
  @media (max-width: 480px) {
    .pagination-btn { min-width: 38px; height: 38px; padding: 0 8px; font-size: 16px; border-radius: 5px; }
    .pag-icon  { display: inline; }
    .pag-label { display: none; }
  }

  /* ── Back to top ── */
  .back-to-top-btn {
    position: fixed;
    bottom: 28px;
    left: 28px;
    z-index: 9999;
    width: 46px;
    height: 46px;
    border-radius: 8px;
    border: none;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--amber);
    box-shadow: 0 3px 0 var(--amber-deep), 0 8px 24px rgba(252,211,77,0.4);
    transition: transform 0.18s, box-shadow 0.18s;
    outline: none;
  }
  .back-to-top-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 5px 0 var(--amber-deep), 0 14px 36px rgba(252,211,77,0.5);
  }
  .back-to-top-btn:active { transform: translateY(1px); box-shadow: 0 2px 0 var(--amber-deep); }
  .back-to-top-btn.visible { animation: backToTopIn 0.25s cubic-bezier(0.34,1.56,0.64,1) both; pointer-events: auto; opacity: 1; }
  .back-to-top-btn.hidden  { animation: backToTopOut 0.2s ease both; pointer-events: none; opacity: 0; }

  /* ── Floating badge ── */
  .floating-badge {
    background: #fff;
    border-radius: 10px;
    padding: 12px 16px;
    display: flex;
    align-items: center;
    gap: 12px;
    box-shadow: 0 12px 40px rgba(11,51,64,0.18);
    border: 1.5px solid var(--teal-pale);
  }

  /* ── Scroll reveal ── */
  .reveal {
    opacity: 0;
    transform: translateY(24px);
    transition: opacity 0.6s ease, transform 0.6s ease;
  }
  .reveal.visible { opacity: 1; transform: translateY(0); }

  /* ── Decorative rule ── */
  .amber-rule {
    display: block;
    width: 48px;
    height: 3px;
    background: var(--amber);
    border-radius: 2px;
    margin: 12px 0 0;
  }

  /* Skip layout and paint work for sections outside the initial viewport. */
  #search,
  #services,
  #why,
  footer {
    content-visibility: auto;
    contain-intrinsic-size: auto 800px;
  }

  /* ── Responsive ── */
  @media (max-width: 900px) {
    .hero-grid     { grid-template-columns: 1fr !important; }
    .hero-image-col { display: none !important; }
    .hero-copy { animation: none !important; }
    .stats-grid    { grid-template-columns: repeat(2,1fr) !important; }
    .hero-h1       { font-size: clamp(2rem, 8vw, 3rem) !important; }
    .why-grid      { grid-template-columns: 1fr !important; }
    .why-image-col { display: none !important; }
    .footer-grid   { grid-template-columns: 1fr 1fr !important; gap: 28px !important; }
    .hero-search-fields { grid-template-columns: repeat(2,minmax(0,1fr)); }
    .hero-search-submit { width: 100%; justify-content: center; }
  }
  @media (max-width: 768px) {
    .filter-row        { flex-direction: column !important; gap: 10px !important; }
    .filter-label      { width: auto !important; }
    .nat-lang-row      { flex-direction: column !important; gap: 12px !important; }
    .search-body       { padding: 16px 18px !important; }
    .search-actions    { flex-direction: column !important; align-items: stretch !important; }
    .search-actions .btn-amber,
    .search-actions .btn-ghost-teal { width: 100%; justify-content: center; }
    .search-hero-trust { justify-content: flex-start; }
    .search-hero-image { display: none; }
    .search-hero-layout { padding: 0 18px; }
    .search-hero-form-card .filter-label { width: auto !important; flex-basis: auto; }
    .search-hero-stats { gap: 22px; }
  }
  @media (max-width: 600px) {
    .services-grid { grid-template-columns: 1fr !important; }
    .section-pad   { padding: 48px 0 !important; }
    .section-pad-lg { padding: 56px 0 !important; }
    .hero-section  { padding: 40px 16px 0 !important; }
    .results-header { margin-bottom: 18px !important; }
    .unlock-banner  { margin-bottom: 16px !important; padding: 16px 18px !important; }
    .hero-search-card { margin-top: 30px; padding: 14px; }
    .hero-search-fields { grid-template-columns: 1fr; }
    .feature-card { padding:20px; gap:14px; }
    .feature-card-heading { flex-direction:column; align-items:flex-start; gap:8px; }
    .feature-card-stat { display:flex; align-items:baseline; gap:8px; text-align:left; width:100%; }
    .feature-card-stat .feature-card-stat-value { font-size:17px !important; flex:none; }
    .feature-card-stat-label { margin:0 !important; font-size:16px !important; line-height:1.35; }
  }
  @media (max-width: 520px) {
    .footer-grid { grid-template-columns: 1fr !important; }
  }
  @media (max-width: 480px) {
    .back-to-top-btn { bottom: 18px; left: 18px; width: 40px; height: 40px; }
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-delay: 0ms !important;
      transition-duration: 0.01ms !important;
    }
  }
`;

/* ─────────────────────────────────────────────────────────────────────────────
   SMALL SVG COMPONENTS
───────────────────────────────────────────────────────────────────────────── */
const ClipboardList = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
    <line x1="9" y1="12" x2="15" y2="12" />
    <line x1="9" y1="16" x2="13" y2="16" />
  </svg>
);

const LockIconSvg = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
    strokeLinecap="round" strokeLinejoin="round" style={{ width: 16, height: 16 }}>
    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
  </svg>
);

/* ─────────────────────────────────────────────────────────────────────────────
   BLURRED CANVAS (unchanged logic)
───────────────────────────────────────────────────────────────────────────── */
const BlurredCanvas = ({ src }: { src: string }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!src || !canvasRef.current) return;
    let revoked = false;
    let blobUrl = "";

    const draw = (img: HTMLImageElement) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.offsetWidth || 240;
      const h = Math.round(w * (4 / 3));
      canvas.width = w; canvas.height = h;
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const sw = img.naturalWidth * scale, sh = img.naturalHeight * scale;
      ctx.filter = "blur(10px) brightness(0.85)";
      ctx.globalAlpha = 0.9;
      ctx.drawImage(img, (w - sw) / 2, (h - sh) / 2, sw, sh);
      if (!revoked && blobUrl) { URL.revokeObjectURL(blobUrl); revoked = true; }
    };

    const img = new Image();
    img.crossOrigin = "anonymous";
    fetch(src, { credentials: "same-origin" })
      .then(r => { if (!r.ok) throw new Error(); return r.blob(); })
      .then(blob => {
        blobUrl = URL.createObjectURL(blob);
        img.onload = () => draw(img);
        img.onerror = drawFallback;
        img.src = blobUrl;
      })
      .catch(drawFallback);

    function drawFallback() {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      const w = canvas.offsetWidth || 240;
      canvas.width = w; canvas.height = Math.round(w * (4 / 3));
      ctx.fillStyle = "#d8edf2";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    return () => { if (!revoked && blobUrl) { URL.revokeObjectURL(blobUrl); revoked = true; } };
  }, [src]);

  return (
    <canvas ref={canvasRef} style={{
      width: "100%", aspectRatio: "3/4", display: "block",
      background: "#f0f9fa", userSelect: "none", pointerEvents: "none", filter: "blur(2px)",
    }} />
  );
};

/* ─────────────────────────────────────────────────────────────────────────────
   NATIONALITY FLAGS
───────────────────────────────────────────────────────────────────────────── */
const NATIONALITY_FLAGS: Record<string, string> = {
  filipino: "ph", philippines: "ph", indonesian: "id", indonesia: "id",
  myanmar: "mm", burmese: "mm", cambodian: "kh", cambodia: "kh",
  vietnamese: "vn", vietnam: "vn", thai: "th", thailand: "th",
  malaysian: "my", malaysia: "my", singaporean: "sg", singapore: "sg",
  indian: "in", india: "in", "sri lankan": "lk", "sri lanka": "lk",
  bangladeshi: "bd", bangladesh: "bd", nepali: "np", nepalese: "np", nepal: "np",
  pakistani: "pk", pakistan: "pk", chinese: "cn", china: "cn",
  hongkong: "hk", "hong kong": "hk", taiwanese: "tw", taiwan: "tw",
  korean: "kr", "south korea": "kr", japanese: "jp", japan: "jp",
  ethiopian: "et", ethiopia: "et", kenyan: "ke", kenya: "ke",
  ugandan: "ug", uganda: "ug", ghanaian: "gh", ghana: "gh",
  nigerian: "ng", nigeria: "ng",
};

const getNationalityCode = (nationality?: string): string => {
  if (!nationality) return "";
  const key = nationality.toLowerCase().trim();
  if (NATIONALITY_FLAGS[key]) return NATIONALITY_FLAGS[key];
  for (const [k, code] of Object.entries(NATIONALITY_FLAGS))
    if (key.includes(k)) return code;
  return "";
};

const FlagCircle = ({ code, size = 14 }: { code: string; size?: number }) => {
  if (!code) return null;
  return (
    <span style={{ display:"inline-flex",alignItems:"center",justifyContent:"center",width:size,height:size,borderRadius:"50%",overflow:"hidden",border:"1px solid rgba(0,0,0,0.12)",background:"#e5e7eb",flexShrink:0,verticalAlign:"middle" }}>
      <img src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`} alt={code} style={{ width:"100%",height:"100%",objectFit:"cover",display:"block" }} />
    </span>
  );
};

const getTypeLabel = (type: string) => {
  const lower = type.toLowerCase();
  if (lower.includes("new")) return "NEW";
  if (lower.includes("transfer")) return "TRANSFER";
  if (lower.includes("ex")) return "EX-SG";
  return type.toUpperCase();
};

const getTypeBadgeStyle = (type?: string): { bg: string; color: string } => {
  const t = (type || "").toLowerCase();
  if (t.includes("new"))      return { bg: "#E0F4F7", color: "#0E4E5E" };
  if (t.includes("transfer")) return { bg: "#E0EEFF", color: "#1A4A8E" };
  return { bg: "#FEF3C7", color: "#92400E" };
};

/* ─────────────────────────────────────────────────────────────────────────────
   SCROLL REVEAL HOOK
───────────────────────────────────────────────────────────────────────────── */
const useReveal = () => {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add("visible"); observer.unobserve(e.target); }
      }),
      { threshold: 0.12 }
    );

    const observeAll = () => {
      document.querySelectorAll(".reveal:not(.visible)").forEach(el => observer.observe(el));
    };

    // Initial pass for whatever .reveal elements already exist.
    observeAll();

    // IMPORTANT: some .reveal sections (e.g. the "unlock full profiles" banner
    // in the maid results grid) only mount once an async fetch resolves —
    // i.e. *after* this effect's first observeAll() call. Without watching
    // for newly-added nodes, those elements never get observed, so they sit
    // permanently at opacity:0 while still reserving their full height —
    // which is what produces a large blank gap in the layout. A
    // MutationObserver catches those late-arriving elements and observes them.
    const mutationObserver = new MutationObserver(() => observeAll());
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, []);
};

/* ─────────────────────────────────────────────────────────────────────────────
   MAID CARDS (structure unchanged, colors updated)
───────────────────────────────────────────────────────────────────────────── */
const LockedMaidCard = ({
  maid,
  loginPath = "/employer-login",
}: {
  maid: MaidProfile;
  loginPath?: string;
}) => {
  const photo = getPrimaryPhoto(maid);
  const { bg: typeBg, color: typeColor } = getTypeBadgeStyle(maid.type);

  return (
    <div className="maid-card">
      <div style={{ position: "relative", width: "100%", overflow: "hidden" }}>
        {photo ? (
          <BlurredCanvas src={photo} />
        ) : (
          <div style={{ aspectRatio:"3/4", background:"#e8f4f7", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#aacccc" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
              />
            </svg>
          </div>
        )}
        {maid.type && (
          <div style={{ position:"absolute", top:10, left:10, filter:"blur(3px)", pointerEvents:"none" }}>
            <span style={{ background:typeBg, color:typeColor, fontSize:9, fontWeight:700, padding:"4px 10px", borderRadius:3, fontFamily:"'Inter',sans-serif", letterSpacing:"0.04em", textTransform:"uppercase" as const }}>
              {getTypeLabel(maid.type)}
            </span>
          </div>
        )}
        <MaidNewBadge maid={maid} />
        <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:6, pointerEvents:"none" }}>
          <div style={{ borderRadius:"50%", background:"rgba(11,51,64,0.5)", padding:10, backdropFilter:"blur(4px)", display:"flex", alignItems:"center", justifyContent:"center" }}>
            <LockIconSvg />
          </div>
        </div>
      </div>
      <div className="maid-card-info" style={{ background:"#fff", display:"flex", flexDirection:"column", gap:6, flex:1 }}>
        <div style={{ height:10, width:"75%", background:"#d8edf2", borderRadius:3, filter:"blur(2px)" }} />
        <div style={{ height:8,  width:"50%", background:"#d8edf2", borderRadius:3, filter:"blur(2px)" }} />
        <div style={{ height:8,  width:"60%", background:"#d8edf2", borderRadius:3, filter:"blur(2px)" }} />
      </div>
      <div style={{ padding:"0 10px 10px" }}>
        <Link to={loginPath} style={{
          display:"flex", width:"100%", alignItems:"center", justifyContent:"center", gap:5,
          flexWrap:"nowrap", whiteSpace:"nowrap",
          borderRadius:4, background:"linear-gradient(105deg,#0B3340 0%,#0E4E5E 60%,#1A6678 100%)",
          padding:"10px 6px", fontSize:16, fontWeight:700, letterSpacing:"0.02em",
          textTransform:"uppercase" as const, color:"#FCD34D", fontFamily:"'Inter',sans-serif",
          textDecoration:"none", transition:"opacity 0.15s", boxSizing:"border-box" as const,
        }}>
          <LockIconSvg />
          Log in to view
        </Link>
      </div>
    </div>
  );
};

const MaidCardFull = ({
  maid,
  searchMaidsHref,
}: {
  maid: MaidProfile;
  searchMaidsHref: string;
}) => {
  const photo = getPrimaryPhoto(maid);
  const age = getMaidAge(maid);
  const flagCode = getNationalityCode(maid.nationality);
  const { bg: typeBg, color: typeColor } = getTypeBadgeStyle(maid.type);

  const langs = Object.entries(maid.languageSkills || {})
    .filter(([, level]) => { const l = String(level||"").trim().toLowerCase(); return l && l !== "zero" && l !== "none"; })
    .map(([key]) => key.charAt(0).toUpperCase() + key.slice(1))
    .slice(0, 3);

  return (
    <Link to={`/maids/${encodeURIComponent(maid.referenceCode)}`} className="maid-card" style={{ textDecoration:"none" }}>
      <div style={{ position:"relative", width:"100%", background:"#f5f9fa" }}>
        <img src={photo} alt={maid.fullName} loading="lazy" decoding="async" />
        {maid.type && (
          <span style={{ position:"absolute", top:10, left:10, background:typeBg, color:typeColor, fontSize:9, fontWeight:700, padding:"4px 10px", borderRadius:3, fontFamily:"'Inter',sans-serif", letterSpacing:"0.04em", textTransform:"uppercase" as const }}>
            {getTypeLabel(maid.type)}
          </span>
        )}
        <MaidNewBadge maid={maid} />
      </div>
      <div className="maid-card-info" style={{ background:"#fff", display:"flex", flexDirection:"column", gap:3, flex:1 }}>
        <h3 style={{ margin:0, fontSize:12, fontWeight:700, color:"#0B3340", lineHeight:1.3, fontFamily:"'Inter',sans-serif", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
          {maid.fullName}
        </h3>
        <p style={{ margin:0, fontSize:9, color:"#7AAABB", fontFamily:"monospace", lineHeight:1.4 }}>
          {maid.referenceCode}
        </p>
        {maid.nationality && (
          <p style={{ margin:0, display:"inline-flex", alignItems:"center", gap:5, fontSize:10, color:"#0E4E5E", fontWeight:600, lineHeight:1.4 }}>
            <FlagCircle code={flagCode} />
            {maid.nationality}
          </p>
        )}
        <div style={{ borderTop:"1px solid var(--border)", margin:"4px 0" }} />
        {(age || maid.maritalStatus) && (
          <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:10, color:"#3A7A8A", lineHeight:1.4 }}>
            {age && <span style={{ fontWeight:700, color:"#0E4E5E" }}>{age} yrs</span>}
            {age && maid.maritalStatus && <span style={{ color:"#b0d8e0" }}>·</span>}
            {maid.maritalStatus && <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{maid.maritalStatus}</span>}
          </div>
        )}
        {maid.religion && (
          <p style={{ margin:0, fontSize:9, color:"#6AAABB", lineHeight:1.4, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
            {maid.religion}
          </p>
        )}
        {langs.length > 0 && (
          <p style={{ margin:0, fontSize:9, color:"#8ABBC8", lineHeight:1.4, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
            {langs.join(" · ")}
          </p>
        )}
      </div>
    </Link>
  );
};

const MaidNewBadge = ({ maid }: { maid: MaidProfile }) => {
  const isNewMaid = useMaidNewBadge(maid);
  if (!isNewMaid) return null;
  return <span className="absolute right-2 top-2 z-[1] rounded bg-rose-600 px-2 py-1 text-[10px] font-extrabold tracking-wide text-white shadow">NEW</span>;
};

const NationalityPreviewPanel = ({
  title,
  nationality,
  searchQuery,
  maids,
  isLoggedIn,
  authToken,
}: {
  title: string;
  nationality: string;
  searchQuery: string;
  maids: MaidProfile[];
  isLoggedIn: boolean;
  authToken: string | null;
}) => {
  const [guestPromptAnchor, setGuestPromptAnchor] = useState<DOMRect | null>(null);
  const [shortlistRefs, setShortlistRefs] = useState(() => getSavedShortlistRefs());
  const [poppingRef, setPoppingRef] = useState<string | null>(null);
  const guestCardRefs = useRef<Record<string, HTMLElement | null>>({});
  const guestPromptTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartPopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openGuestPrompt = (referenceCode: string) => {
    if (guestPromptTimer.current) clearTimeout(guestPromptTimer.current);
    const rect = guestCardRefs.current[referenceCode]?.getBoundingClientRect();
    if (rect) setGuestPromptAnchor(rect);
  };
  const closeGuestPrompt = () => {
    if (guestPromptTimer.current) clearTimeout(guestPromptTimer.current);
    guestPromptTimer.current = setTimeout(() => setGuestPromptAnchor(null), 180);
  };

  useEffect(() => () => {
    if (guestPromptTimer.current) clearTimeout(guestPromptTimer.current);
    if (heartPopTimer.current) clearTimeout(heartPopTimer.current);
  }, []);
  useEffect(() => subscribeToShortlistRefs(setShortlistRefs), []);

  if (!maids.length) return null;
  const moreHref = `/search-maids/results?q=${encodeURIComponent(searchQuery)}`;

  return (
    <section className="nationality-panel" aria-label={`${title} profiles`}>
      <div className="nationality-panel-header">
        <h3 className="nationality-panel-title">{title}</h3>
        <Link className="nationality-panel-link" to={moreHref}>
          View {maids.length} {nationality} {maids.length === 1 ? "helper" : "helpers"} →
        </Link>
      </div>
      <div className="nationality-preview-grid">
        {maids.slice(0, 8).map((maid, index) => {
          const mobileExtraClass = index === 7 ? " nationality-preview-mobile-extra" : "";
          const displayNationality = (maid.nationality || nationality).replace(/\s+maid$/i, "").replace(/^Bangladesh$/i, "Bangladeshi");
          const maidType = maid.type.toLowerCase();
          const typeLabel = maidType.includes("transfer") ? "Transfer Maid" : maidType.includes("ex") ? "Ex-Singapore Maid" : "New Maid";
          const age = getMaidAge(maid);
          const isShortlisted = shortlistRefs.includes(maid.referenceCode);
          const shareMaid = async () => {
            const profileUrl = `${window.location.origin}/maids/${encodeURIComponent(maid.referenceCode)}`;
            if (navigator.share) {
              try {
                await navigator.share({ title: `${displayNationality} ${typeLabel}`, text: "View this maid profile", url: profileUrl });
                return;
              } catch (error) {
                if (error instanceof DOMException && error.name === "AbortError") return;
              }
            }
            try {
              if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(profileUrl);
              } else {
                const input = document.createElement("textarea");
                input.value = profileUrl;
                input.setAttribute("readonly", "");
                input.style.position = "fixed";
                input.style.opacity = "0";
                document.body.appendChild(input);
                input.select();
                const copied = document.execCommand("copy");
                document.body.removeChild(input);
                if (!copied) throw new Error("Clipboard unavailable");
              }
              toast.success("Profile link copied to clipboard");
            } catch {
              toast.error("Could not share this profile. Please copy the profile URL from your browser.");
            }
          };
          const cardContent = <>
            <div className="nationality-preview-photo" style={{ position: "relative" }}>
              <LandingMaidPhoto maid={maid} preview={getPrimaryPhoto(maid)} isLoggedIn={isLoggedIn} token={authToken} />
              <MaidNewBadge maid={maid} />
            </div>
            <div className="nationality-preview-info"><p>{displayNationality}</p><p>{typeLabel}</p><p title={maid.fullName || "Maid name unavailable"}>{maid.fullName || "Name unavailable"}</p><p>{age && age > 0 ? `${age} years old` : "Age unavailable"}</p></div>
          </>;
          return (
            <article key={maid.referenceCode} className={`nationality-preview${isLoggedIn ? "" : " is-locked"}${mobileExtraClass}`}>
              {isLoggedIn ? (
                <Link to={`/maids/${encodeURIComponent(maid.referenceCode)}`} className="nationality-preview-main" aria-label={`View ${maid.fullName || `${nationality} helper`} profile`}>{cardContent}</Link>
              ) : (
                <Link ref={(element) => { guestCardRefs.current[maid.referenceCode] = element; }} to={`/maids/${encodeURIComponent(maid.referenceCode)}`} state={{ maidProfile: maid }} className="nationality-preview-main" onMouseEnter={() => openGuestPrompt(maid.referenceCode)} onMouseLeave={closeGuestPrompt} onFocus={() => openGuestPrompt(maid.referenceCode)} onBlur={closeGuestPrompt} aria-label={`View ${maid.fullName || `${nationality} helper`} profile; sign in to unlock full biodata`}>{cardContent}</Link>
              )}
              <div className="nationality-preview-actions">
                <button type="button" className={`nationality-preview-action${isShortlisted ? " is-saved" : ""}`} aria-label={isShortlisted ? "Remove from shortlist" : "Add to shortlist"} aria-pressed={isShortlisted} onClick={() => {
                  setPoppingRef(maid.referenceCode);
                  if (heartPopTimer.current) clearTimeout(heartPopTimer.current);
                  heartPopTimer.current = setTimeout(() => setPoppingRef(null), 520);
                  setShortlistRefs(toggleShortlistRef(maid.referenceCode));
                }}><Heart className={poppingRef === maid.referenceCode ? "shortlist-heart-pop" : undefined} size={22} strokeWidth={2.8} fill={isShortlisted ? "#f43f5e" : "none"} color={isShortlisted ? "#be123c" : "#475569"} /></button>
                <button type="button" className="nationality-preview-action" aria-label="Share maid profile" onClick={() => { void shareMaid(); }}><Share2 size={21} /></button>
              </div>
            </article>
          );
        })}
      </div>
      {!isLoggedIn && guestPromptAnchor && <LandingGuestPrompt anchorRect={guestPromptAnchor} onMouseEnter={() => { if (guestPromptTimer.current) clearTimeout(guestPromptTimer.current); }} onMouseLeave={closeGuestPrompt} />}
    </section>
  );
};

const LandingGuestPrompt = ({ anchorRect, onMouseEnter, onMouseLeave }: { anchorRect: DOMRect; onMouseEnter: () => void; onMouseLeave: () => void }) => {
  const width = 320;
  const mobile = window.innerWidth < 640;
  const arrowSize = 15;
  const showLeft = !mobile && anchorRect.right + arrowSize + width > window.innerWidth;
  const left = mobile ? window.scrollX + window.innerWidth / 2 : Math.max(window.scrollX, showLeft ? anchorRect.left + window.scrollX - width - arrowSize : anchorRect.right + window.scrollX + arrowSize);
  const top = mobile ? window.scrollY + window.innerHeight / 2 : Math.max(window.scrollY, anchorRect.top + window.scrollY);
  return createPortal((
    <div onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} style={{ position:"absolute", zIndex:9999, width: mobile ? "min(320px, calc(100vw - 28px))" : width, top, left, transform: mobile ? "translate(-50%, -50%)" : undefined, overflow:"visible", borderRadius:12, background:"#fff", border:"1px solid #c8e8ef", boxShadow:"0 16px 34px rgba(11,51,64,.22)", color:"#0B3340" }}>
      {!mobile && <span style={{ position:"absolute", top:58, [showLeft ? "right" : "left"]:-15, width:0, height:0, borderTop:"15px solid transparent", borderBottom:"15px solid transparent", ...(showLeft ? { borderLeft:"15px solid #fff" } : { borderRight:"15px solid #fff" }) }} />}
      <div style={{ padding:"15px 16px 14px", borderRadius:"11px 11px 0 0", background:"linear-gradient(135deg,#0B3340,#0E4E5E)", color:"#fff", textAlign:"left" }}>
        <span style={{ display:"inline-flex", alignItems:"center", gap:6, padding:"4px 8px", borderRadius:999, background:"rgba(252,211,77,.16)", color:"#FCD34D", fontFamily:"'Inter',sans-serif", fontSize:10, fontWeight:800, letterSpacing:".06em", textTransform:"uppercase" as const }}><Lock size={12} /> Secure profile</span>
        <p style={{ margin:"9px 0 0", fontFamily:"'Inter',sans-serif", fontSize:16, fontWeight:800, lineHeight:1.3 }}>View full biodata and photos</p>
      </div>
      <div style={{ padding:"14px 16px 16px", textAlign:"left" }}>
        <p style={{ margin:"0 0 13px", color:"#517984", fontFamily:"'Inter',sans-serif", fontSize:12, lineHeight:1.45 }}>Sign in to unlock work experience, skills, and complete helper details.</p>
        <Link to="/employer-login" style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8, minHeight:40, borderRadius:7, background:"#FCD34D", color:"#0B3340", textDecoration:"none", fontFamily:"'Inter',sans-serif", fontSize:13, fontWeight:800 }}>Log in / Register <ArrowRight size={15} /></Link>
      </div>
    </div>
  ), document.body);
};

/* ─────────────────────────────────────────────────────────────────────────────
   BACK TO TOP
───────────────────────────────────────────────────────────────────────────── */
const BackToTopButton = () => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button className={`back-to-top-btn ${visible ? "visible" : "hidden"}`}
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      aria-label="Back to top">
      <ArrowUp size={19} color="#0B3340" strokeWidth={2.5} />
    </button>
  );
};

/* ─────────────────────────────────────────────────────────────────────────────
   STATIC DATA
───────────────────────────────────────────────────────────────────────────── */
const services = [
  { title: "Housekeeping",  slug: "housekeeping", description: "Meticulous cleaning & organization — your home, immaculate.",   image: housekeepingImg, Icon: Home,    badge: "Most Popular" },
  { title: "Elderly Care",  slug: "elderly-care", description: "Compassionate professional support for your loved ones.",        image: elderlyImg,      Icon: Heart,   badge: "Specialist"   },
  { title: "Infant Care",   slug: "infant-care",  description: "Expert caregivers providing nurturing support for newborns.",   image: infantImg,       Icon: Baby,    badge: "Certified"    },
  { title: "Kid Care",      slug: "kid-care",     description: "Safe, engaging, developmental care for growing children.",      image: culinaryImg,     Icon: Backpack, badge: "Top Rated"   },
];

const features = [
  { Icon: BadgeCheck,     title: "Rigorously Vetted",  description: "Multi-stage screening — only the most trustworthy candidates join our network.", stat: "100%", statLabel: "Background Checked" },
  { Icon: Sparkles,       title: "Smart Matching",      description: "Advanced compatibility matching finds helpers precisely tailored to your household.", stat: "98%",  statLabel: "Match Satisfaction"  },
  { Icon: HeartHandshake, title: "Ongoing Support",     description: "Continued mediation and after-placement care — service that doesn't end at signing.", stat: "24/7", statLabel: "Support Available"   },
];

const stats = [
  { value: "2,500+", label: "Placements Made",     Icon: TrendingUp, delay: "0s"    },
  { value: "15+",    label: "Years Experience",    Icon: Award,      delay: "0.1s"  },
  { value: "98%",    label: "Client Satisfaction", Icon: Star,       delay: "0.2s"  },
  { value: "500+",   label: "Active Helpers",      Icon: Users,      delay: "0.3s"  },
];

const TICKER_ITEMS = [
  "✦ Trusted Agency", "✦ 15+ Years", "✦ MOM Approved", "✦ 2,500+ Placements",
  "✦ 500+ Helpers", "✦ 98% Satisfaction", "✦ Background Checked",
  "✦ Smart Matching", "✦ 24/7 Support",
];

const MAID_TYPES = [
  "New Maid", "Transfer Maid", "Ex-Singapore Maid", "Willing to work on off-days",
] as const;

const LANDING_MAID_LISTINGS = [
  { icon:"🆕", title:"Most recent maids", subtitle:"Added in the last 3 days", quick:"mostRecent3Days" },
  { icon:"🗣️", title:"English speaking", subtitle:"Good communication", quick:"english" },
  { icon:"🀄", title:"Understand Mandarin", subtitle:"Chinese households", quick:"mandarin" },
  { icon:"💬", title:"Hokkien / Cantonese", subtitle:"Dialect speaking", quick:"hokkienCantonese" },
  { icon:"✈️", title:"New maids", subtitle:"First time in Singapore", quick:"newMaid" },
  { icon:"🔁", title:"Transfer maids", subtitle:"Already in Singapore", quick:"transferMaid" },
  { flag:"sg", title:"Ex-Singapore maids", subtitle:"Worked in Singapore before", quick:"exSingapore" },
  { flag:"ph", title:"Filipino maids", subtitle:"From the Philippines", quick:"filipino" },
  { flag:"id", title:"Indonesian maids", subtitle:"From Indonesia", quick:"indonesian" },
  { flag:"mm", title:"Myanmar maids", subtitle:"From Myanmar", quick:"myanmar" },
  { flag:"in", title:"Indian maids", subtitle:"From India", quick:"indian" },
  { icon:"🪷", title:"Punjabi maids", subtitle:"From Punjab, India", quick:"punjabi" },
  { icon:"🏡", title:"Mizoram maids", subtitle:"From Mizoram, India", quick:"mizoram" },
  { icon:"🌿", title:"Darjeeling maids", subtitle:"From Darjeeling, India", quick:"darjeeling" },
  { flag:"lk", title:"Sri Lankan maids", subtitle:"From Sri Lanka", quick:"sriLankan" },
  { flag:"kh", title:"Cambodian maids", subtitle:"From Cambodia", quick:"cambodian" },
  { flag:"bd", title:"Bangladeshi maids", subtitle:"From Bangladesh", quick:"bangladeshi" },
  { icon:"👵", title:"Elderly care", subtitle:"Experienced with elderly", quick:"elderlyCare" },
  { icon:"👶", title:"Infant care", subtitle:"Experienced with babies", quick:"infantCare" },
  { icon:"🧠", title:"Dementia care", subtitle:"Dementia and Alzheimer’s", quick:"dementiaCare" },
  { icon:"🦽", title:"Stroke care", subtitle:"Care after a stroke", quick:"strokeCare" },
  { icon:"🧩", title:"Special needs", subtitle:"Autism, Down syndrome", quick:"specialNeeds" },
  { icon:"🩺", title:"Nursing care skills", subtitle:"Catheter, insulin, wounds", quick:"nursingCare" },
  { icon:"⏱️", title:"Part-time maids", subtitle:"Hourly help at home", quick:"partTime" },
] as const;

const ITEMS_PER_PAGE = 12;
// Versioned to discard browser-session data containing the former raw
// /uploads/maids URLs. Public cards now receive blurred API previews only.
const MAIDS_CACHE_KEY = "landing_maids_cache_v3";
const MAIDS_CACHE_TTL = 5 * 60 * 1000;

const getPrimaryPhoto = (maid: MaidProfile): string => {
  if (Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0) return maid.photoDataUrls[0];
  return maid.photoDataUrl || "";
};
const hasPhoto = (maid: MaidProfile): boolean => {
  const p = getPrimaryPhoto(maid);
  return typeof p === "string" && p.trim().length > 0;
};

const LandingMaidPhoto = ({ maid, preview, isLoggedIn, token }: {
  maid: MaidProfile;
  preview: string;
  isLoggedIn: boolean;
  token: string | null;
}) => {
  const hostRef = useRef<HTMLSpanElement>(null);
  const [loadedPhoto, setLoadedPhoto] = useState<{ token: string; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const authenticatedPhoto = token && loadedPhoto?.token === token ? loadedPhoto.url : null;
  // The public API URL carries the actual populated photo slot and a version
  // query. Keep it ahead of the slot-0 fallback so profiles with an empty first
  // slot still display the photo saved in a later slot.
  const previewUrl = preview || getMaidPhotoPreviewUrl(maid);

  useEffect(() => {
    if (!isLoggedIn || !token || !maid.referenceCode) {
      setLoadedPhoto(null);
      setFailed(false);
      return;
    }

    const host = hostRef.current;
    if (!host) return;
    let active = true;
    const loadAuthenticatedPhoto = async () => {
      try {
        const url = await loadAuthenticatedMaidPhoto(
          maid.referenceCode,
          maid.agencyId,
          token,
          refreshClientToken,
        );
        if (active) setLoadedPhoto({ token, url });
      } catch {
        if (active) setFailed(true);
      }
    };

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadAuthenticatedPhoto();
          observer.disconnect();
        }
      // Prefetch the next visible landing-page cards early enough that their
      // photos can be requested and decoded as a batch before the user reaches
      // the nationality list. This keeps the page responsive without loading
      // every below-the-fold profile at once.
      }, { rootMargin: "720px 0px" });
      observer.observe(host);
      return () => {
        active = false;
        observer.disconnect();
      };
    }

    void loadAuthenticatedPhoto();
    return () => {
      active = false;
    };
  }, [isLoggedIn, maid.agencyId, maid.referenceCode, token]);

  return <span ref={hostRef} style={{ display: "block", width: "100%", height: "100%", position:"relative" }}>
    {previewUrl && <img src={previewUrl} alt={maid.fullName || "Maid profile"} loading="lazy" decoding="async" fetchPriority="low" style={{ position:"absolute", inset:0, width:"100%", height:"100%", objectFit:"contain" }} />}
    {isLoggedIn && authenticatedPhoto && <img src={authenticatedPhoto} alt={maid.fullName || "Maid profile"} loading="eager" decoding="async" style={{ position:"absolute", inset:0, width:"100%", height:"100%", objectFit:"contain" }} />}
    {!previewUrl && !authenticatedPhoto && failed && <span role="img" aria-label="Photo unavailable" style={{ display:"grid", width:"100%", height:"100%", placeItems:"center", background:"#eef2f1", color:"#63717b", fontSize:12 }}>Photo unavailable</span>}
  </span>;
};

type ClientLandingPageProps = { embedded?: boolean };

/* ═════════════════════════════════════════════════════════════════════════════
   MAIN COMPONENT
═════════════════════════════════════════════════════════════════════════════*/
const ClientLandingPage = ({ embedded = false }: ClientLandingPageProps) => {
  const navigate = useNavigate();
  const [allPublicMaids, setAllPublicMaids] = useState<MaidProfile[]>([]);
  const [clientUser, setClientUser] = useState<ClientUser | null>(getStoredClient());
  const [isLoading, setIsLoading] = useState(true);
  const [authToken, setAuthToken] = useState<string | null>(() => getClientToken());
  const [authReady, setAuthReady] = useState(embedded);

  const [keyword, setKeyword] = useState("");
  const [maidTypes, setMaidTypes] = useState<string[]>([]);
  const [nationality, setNationality] = useState("No Preference");
  const [language, setLanguage] = useState("No Preference");
  const [willingOffDays, setWillingOffDays] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showSocialRail, setShowSocialRail] = useState(true);

  const isLoggedIn = authReady && Boolean(authToken);
  const searchMaidsHref = isLoggedIn ? "/client/maids" : "/search-maids";
  const maidSearchResultsHref = isLoggedIn ? "/client/maids/search" : "/search-maids/results";

  useReveal();

  const location = useLocation();
  useEffect(() => {
    // Protected employer routes validate and populate auth before rendering this
    // page. Avoid another Supabase session lookup during the portal's first paint.
    if (embedded) return;
    let active = true;
    void refreshClientToken()
      .then((token) => { if (active) setAuthToken(token); })
      .catch(() => { if (active) setAuthToken(null); })
      .finally(() => { if (active) setAuthReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (location.hash === "#services") {
      const el = document.getElementById("services");
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 100);
    }
  }, [location]);

  useEffect(() => {
    if (!authReady) return;
    const load = async () => {
      try {
        setIsLoading(true);
        // The landing page only shows public previews. Keep this request
        // unauthenticated so the Worker returns the compact public projection,
        // never every employer record plus embedded original photos.
        const cached = sessionStorage.getItem(MAIDS_CACHE_KEY);
        if (cached) {
          const { data, ts } = JSON.parse(cached) as { data: MaidProfile[]; ts: number };
          if (Date.now() - ts < MAIDS_CACHE_TTL) {
            setAllPublicMaids(data); setIsLoading(false); return;
          }
        }
        const mr = await fetch("/api/maids?visibility=public");
        const md = (await mr.json().catch(() => ({}))) as { error?: string; maids?: MaidProfile[] };
        if (!mr.ok || !md.maids) throw new Error(md.error || "Failed to load");
        const filtered = md.maids.filter(m => m.isPublic && hasPhoto(m));
        setAllPublicMaids(filtered);
        sessionStorage.setItem(MAIDS_CACHE_KEY, JSON.stringify({ data: filtered, ts: Date.now() }));
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Failed to load public maids");
      } finally {
        setIsLoading(false);
      }
    };
    void load();
  }, [authReady, authToken, isLoggedIn]);

  useEffect(() => {
    if (!isLoggedIn) return;
    const sync = async () => {
      try { const c = await syncClientProfileFromSession(); if (c) setClientUser(c); } catch { /* ignore session sync errors */ }
    };
    void sync();
  }, [isLoggedIn]);

  const nationalityOptions = useMemo(() => {
    const vals = Array.from(new Set(allPublicMaids.map(m => m.nationality?.trim()).filter(Boolean) as string[])).sort();
    return ["No Preference", ...vals];
  }, [allPublicMaids]);

  const languageOptions = ["No Preference","English","Mandarin/Chinese-Dialect","Bahasa Indonesia/Malaysia","Hindi","Tamil"];

  const toggleMaidType = (t: string) =>
    setMaidTypes(p => p.includes(t) ? [] : [t]);

  const filteredMaids = useMemo(() =>
    filterMaids(allPublicMaids, { keyword, nationality: nationality === "No Preference" ? [] : [nationality], maidTypes, language }),
    [allPublicMaids, keyword, maidTypes, nationality, language],
  );

  const nationalityPreviews = useMemo(() => {
    const groups = new Map<string, { nationality: string; searchQuery: string; maids: MaidProfile[] }>();

    allPublicMaids.forEach(maid => {
      const rawNationality = maid.nationality?.trim();
      if (!rawNationality) return;
      const nationality = rawNationality.replace(/\s+maid$/i, "").trim();
      const key = nationality.toLowerCase();
      const group = groups.get(key);
      if (group) group.maids.push(maid);
      else groups.set(key, { nationality, searchQuery: nationality, maids: [maid] });
    });

    return Array.from(groups.values())
      .map(group => ({ ...group, title: `${group.nationality} Maid` }))
      .sort((a, b) => a.nationality.localeCompare(b.nationality));
  }, [allPublicMaids]);

  useEffect(() => { setCurrentPage(1); }, [keyword, maidTypes, nationality, language]);

  const totalPages = Math.ceil(filteredMaids.length / ITEMS_PER_PAGE);
  const pagedMaids = filteredMaids.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  const pageNumbers = useMemo(() => {
    if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
    const pages: (number | "...")[] = [1];
    if (currentPage > 3) pages.push("...");
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) pages.push(i);
    if (currentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
    return pages;
  }, [totalPages, currentPage]);

  const buildParams = () => {
    const params = new URLSearchParams();
    const draft: Record<string, unknown> = {};
    if (keyword.trim()) { params.set("q", keyword.trim()); draft.keyword = keyword.trim(); }
    if (maidTypes.length === 1) { params.set("type", maidTypes[0]); draft.maidType = maidTypes[0]; }
    if (nationality !== "No Preference") {
      params.set("nationality", nationality); draft.natNoPreference = false;
      if (nationality === "Filipino")    draft.natFilipino    = true;
      if (nationality === "Indonesian")  draft.natIndonesian  = true;
      if (nationality === "Myanmar")     draft.natMyanmar     = true;
      if (nationality === "Indian")      draft.natIndian      = true;
      if (nationality === "Sri Lankan")  draft.natSriLankan   = true;
      if (nationality === "Cambodian")   draft.natCambodian   = true;
      if (nationality === "Bangladeshi") draft.natBangladeshi = true;
    }
    if (language !== "No Preference") {
      params.set("language", language); draft.langNoPreference = false;
      if (language === "English")                   draft.langEnglish         = true;
      if (language === "Mandarin/Chinese-Dialect")  draft.langMandarin        = true;
      if (language === "Bahasa Indonesia/Malaysia") draft.langBahasaIndonesia = true;
      if (language === "Hindi")                     draft.langHindi           = true;
      if (language === "Tamil")                     draft.langTamil           = true;
    }
    if (willingOffDays) { params.set("offDays", "true"); draft.willingOffDays = true; }
    if (Object.keys(draft).length > 0) params.set("filters", JSON.stringify(draft));
    return params;
  };

  const handleSearch = () => {
    const query = buildParams().toString();
    navigate(`${maidSearchResultsHref}${query ? `?${query}` : ""}`);
  };
  const handleQuickSearch = (key: string, value: string) => {
    const params = new URLSearchParams({ [key]: value });
    navigate(`${maidSearchResultsHref}?${params.toString()}`);
  };
  const handleRequestMaid = () => navigate(isLoggedIn ? "/client/requests" : "/enquiry2");

  /* ── RENDER ── */
  return (
    <div className="int client-landing" style={{ position:"relative", minHeight: "100vh", background: "#fff", fontFamily: "'Inter', sans-serif" }}>
      <style>{GLOBAL_STYLES}</style>
      <BackToTopButton />

      <aside
        aria-label="Social media links"
        style={{
          position: "fixed",
          right: 0,
          top: "50%",
          transform: "translateY(-50%)",
          zIndex: 45,
          display: "flex",
          flexDirection: "column",
          gap: showSocialRail ? 10 : 0,
          paddingRight: showSocialRail ? 10 : 6,
          minWidth: showSocialRail ? 52 : 38,
          minHeight: showSocialRail ? undefined : 42,
        }}
      >
        <button
          type="button"
          onClick={() => setShowSocialRail((visible) => !visible)}
          aria-label={showSocialRail ? "Collapse social media links" : "Expand social media links"}
          title={showSocialRail ? "Hide social links" : "Show social links"}
          style={{
            position: "relative",
            width: 42,
            height: 32,
            alignSelf: "center",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            border: "none",
            background: "transparent",
            color: "#FCD34D",
            boxShadow: "none",
            cursor: "pointer",
            transition: "all 0.18s ease",
            filter: "drop-shadow(0 2px 3px rgba(7,43,53,0.55))",
          }}
        >
          <ChevronRight
            size={26}
            strokeWidth={3}
            style={{ transform: showSocialRail ? "rotate(0deg)" : "rotate(180deg)", transition: "transform 0.18s ease" }}
          />
        </button>
        {showSocialRail && [
          { label: "Facebook", href: "https://www.facebook.com/share/1Bi1dLHTQw/", color: "#1877F2", icon: <Facebook size={20} /> },
          { label: "TikTok", href: "https://www.tiktok.com/@atagency.maid.sol?_r=1&_t=ZS-98H4zr4nZ4s", color: "#111111", icon: <FaTiktok size={19} /> },
          { label: "YouTube", href: "https://www.youtube.com/@atagencymaidsolutions?si=lNyfLWv6k6dcsKSK", color: "#FF0000", icon: <Youtube size={20} /> },
        ].map((social) => (
          <a
            key={social.label}
            href={social.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Follow us on ${social.label}`}
            title={social.label}
            style={{
              width: 42,
              height: 42,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "50%",
              color: social.color,
              background: "#FFFFFF",
              border: "1px solid rgba(7,43,53,0.14)",
              boxShadow: "0 4px 14px rgba(7,43,53,0.22)",
              textDecoration: "none",
              transition: "transform 0.18s ease, box-shadow 0.18s ease",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = "translateX(-4px)";
              e.currentTarget.style.boxShadow = "0 7px 20px rgba(7,43,53,0.3)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = "translateX(0)";
              e.currentTarget.style.boxShadow = "0 4px 14px rgba(7,43,53,0.22)";
            }}
          >
            {social.icon}
          </a>
        ))}
      </aside>
      {!embedded && <PublicSiteNavbar />}

      {/* ── QUICK ACCESS PORTALS ── */}
      {!isLoggedIn && (
        <div style={{ background: "linear-gradient(90deg, #0B3340 0%, #0E4E5E 100%)", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto", padding: "11px 24px 13px" }}>
            <div style={{ marginBottom: 8, color: "rgba(255,255,255,.5)", fontSize: 9, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase" }}>
              Quick access — choose your portal
            </div>
            <div className="portal-access-grid">
              <Link to="/apply-as-maid" className="portal-access-card" aria-label="Register as a maid">
                <span className="portal-access-icon"><BriefcaseBusiness size={18} /></span>
                <span className="portal-access-copy">
                  <span className="portal-access-title">Maid Registration</span>
                  <span className="portal-access-description">Apply for job opportunities online</span>
                </span>
                <ArrowRight className="portal-access-arrow" size={17} />
              </Link>
              <Link to="/employer-login" className="portal-access-card" aria-label="Open employer portal">
                <span className="portal-access-icon"><Home size={18} /></span>
                <span className="portal-access-copy">
                  <span className="portal-access-title">Employer Portal</span>
                  <span className="portal-access-description">Sign in to shortlist and hire helpers</span>
                </span>
                <ArrowRight className="portal-access-arrow" size={17} />
              </Link>
              <Link to="/agency" className="portal-access-card" aria-label="Open agency portal">
                <span className="portal-access-icon"><Building2 size={18} /></span>
                <span className="portal-access-copy">
                  <span className="portal-access-title">Agency Portal</span>
                  <span className="portal-access-description">Manage your agency and maid listings</span>
                </span>
                <ArrowRight className="portal-access-arrow" size={17} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────────────
          HERO
      ───────────────────────────────────────────────────────────────────────── */}

      {/* ─────────────────────────────────────────────────────────────────────
          SEARCH
      ───────────────────────────────────────────────────────────────────────── */}
      <section id="search" className="search-hero" style={{ background: "linear-gradient(135deg, #061D26 0%, #0B3340 42%, #0E4E5E 76%, #176B7E 100%)", padding: "58px 0 68px", position:"relative", overflow:"hidden" }}>
        <div className="search-hero-motion-grid" aria-hidden="true" />
        <span className="search-hero-spark search-hero-spark--one" aria-hidden="true" />
        <span className="search-hero-spark search-hero-spark--two" aria-hidden="true" />
        <span className="search-hero-spark search-hero-spark--three" aria-hidden="true" />
        <div className="search-hero-layout">
          <div className="search-hero-intro">
            <div style={{ maxWidth:620 }}>
              <span className="section-chip search-hero-chip" style={{ background:"#FCD34D",color:"#0B3340",marginBottom:12 }}>
                Maid Agency Singapore
              </span>
              <h1 className="pf" style={{ margin:"0 0 10px",fontSize:"clamp(2rem,4vw,3.4rem)",lineHeight:1.02,color:"#fff",fontWeight:900,fontStyle:"normal",letterSpacing:"-.025em" }}>
                <span className="search-hero-title-line search-hero-title-line--one">Find a Helper</span><br />
                <span className="search-hero-title-line search-hero-title-line--two" style={{ color:"#FCD34D",fontStyle:"italic" }}>You Can Trust,</span><br />
                <span className="search-hero-title-line search-hero-title-line--three" style={{ color:"#B8C8CC",fontSize:".7em" }}>at a Price You’ll Love.</span>
              </h1>
              <p className="search-hero-description" style={{ margin:0,maxWidth:560,color:"rgba(255,255,255,.9)",fontSize:16,lineHeight:1.7 }}>
                AT The Agency (formerly Rinzin Agency) matches Singapore families with verified North East Indian (NE Indian) and Indian Nepali maids from Darjeeling, Manipur, Sikkim, Mizoram, Arunachal Pradesh and Assam, alongside helpers from Myanmar, Indonesia and the Philippines.
              </p>
              <div className="search-hero-quick-links" aria-label="Browse popular maid types and nationalities">
                {[
                  ["Filipino", "nationality", "Filipino"],
                  ["Indonesian", "nationality", "Indonesian"],
                  ["Myanmar", "nationality", "Myanmar"],
                  ["Indian", "nationality", "Indian"],
                  ["Transfer maid", "type", "Transfer Maid"],
                  ["Ex-Singapore maid", "type", "Ex-Singapore Maid"],
                ].map(([label, key, value]) => (
                  <button key={label} type="button" onClick={() => handleQuickSearch(key, value)}>
                    {key === "nationality" && <FlagCircle code={getNationalityCode(value)} size={19} />}
                    {label}
                  </button>
                ))}
              </div>
              <div className="search-hero-stats">
                <div><strong>{isLoading ? "…" : allPublicMaids.length.toLocaleString()}</strong><span>public maid profiles</span></div>
                <div><strong>Since 2005</strong><span>trusted by Singapore families</span></div>
              </div>
            </div>
          </div>

          <div className="reveal search-card search-hero-form-card">
            {/* Card header */}
            <div className="search-hero-form-heading">
              <span>
                <Search size={18} /> Maid Search
              </span>
            </div>

            {/* Card body */}
            <div className="search-body" style={{ padding: "26px 30px", display: "flex", flexDirection: "column", gap: 22 }}>
              {/* Keywords */}
              <div className="filter-row" style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <label className="filter-label" style={{ flexShrink: 0, fontFamily: "'Inter',sans-serif", fontSize: 10, fontWeight: 700, color: "#0E4E5E", width: 100, letterSpacing: "0.06em", textTransform: "uppercase" as const }}>Name or ref. code</label>
                <div style={{ position: "relative", flex: 1 }}>
                  <input className="input-styled" value={keyword} onChange={e => setKeyword(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleSearch()}
                    placeholder="e.g. Siti or maid reference code" />
                  {keyword ? (
                    <button onClick={() => setKeyword("")} style={{ position:"absolute",right:12,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:"#888",display:"flex",padding:2 }}>
                      <X size={14} />
                    </button>
                  ) : (
                    <Search size={14} color="#9BBFC8" style={{ position:"absolute",right:14,top:"50%",transform:"translateY(-50%)",pointerEvents:"none" }} />
                  )}
                </div>
              </div>

              {/* Maid Type */}
              <div className="filter-row" style={{ display: "flex", alignItems: "flex-start", gap: 16 }}>
                <label className="filter-label" style={{ flexShrink:0,fontFamily:"'Inter',sans-serif",fontSize:10,fontWeight:700,color:"#0E4E5E",width:100,letterSpacing:"0.06em",textTransform:"uppercase" as const,paddingTop:8 }}>Maid Type</label>
                <div style={{ display:"flex",flexWrap:"wrap",gap:8 }}>
                  {MAID_TYPES.map(t => {
                    const active = maidTypes.includes(t);
                    return (
                      <button key={t} type="button" onClick={() => toggleMaidType(t)} className={`tag-pill${active?" active":""}`}>
                        {active && <CheckCircle size={11} />} {t}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nationality + Language */}
              <div className="nat-lang-row" style={{ display:"flex",gap:20 }}>
                <div style={{ flex:1,display:"flex",alignItems:"center",gap:16 }}>
                  <label htmlFor="maid-search-nationality" className="filter-label" style={{ flexShrink:0,fontFamily:"'Inter',sans-serif",fontSize:10,fontWeight:700,color:"#0E4E5E",width:100,letterSpacing:"0.06em",textTransform:"uppercase" as const }}>Nationality</label>
                  <select id="maid-search-nationality" className="select-styled" value={nationality} onChange={e => setNationality(e.target.value)}>
                    {nationalityOptions.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
                <div style={{ flex:1,display:"flex",alignItems:"center",gap:16 }}>
                  <label htmlFor="maid-search-language" className="filter-label" style={{ flexShrink:0,fontFamily:"'Inter',sans-serif",fontSize:10,fontWeight:700,color:"#0E4E5E",width:80,letterSpacing:"0.06em",textTransform:"uppercase" as const }}>Language</label>
                  <select id="maid-search-language" className="select-styled" value={language} onChange={e => setLanguage(e.target.value)}>
                    {languageOptions.map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              </div>

              <label className="search-hero-offdays">
                <input type="checkbox" checked={willingOffDays} onChange={e => setWillingOffDays(e.target.checked)} />
                Willing to work on off-days
              </label>

              {/* Actions */}
              <div className="search-actions search-hero-form-actions" style={{ display:"flex",flexWrap:"wrap",alignItems:"center",gap:12,paddingTop:16,borderTop:"1.5px solid var(--border)" }}>
                <button type="button" className="search-hero-submit" onClick={handleSearch}>
                  <Search size={16} /> Search {allPublicMaids.length.toLocaleString()} maids
                </button>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ── BROWSE BY NATIONALITY ── */}
      <section aria-labelledby="nationality-heading" style={{ background:"#fff",padding:"58px 0 64px",borderBottom:"1px solid var(--teal-pale)" }}>
        <div className="landing-browse-layout">
          <div>
          <div className="reveal" style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-end",gap:18,marginBottom:24,flexWrap:"wrap" }}>
            <div>
              <span className="section-chip" style={{ background:"var(--teal-pale)",color:"var(--teal)",marginBottom:10 }}>Explore helpers</span>
              <h2 id="nationality-heading" className="pf" style={{ margin:0,color:"var(--teal-deep)",fontSize:"clamp(1.6rem,3vw,2.25rem)",fontStyle:"italic" }}>Browse by nationality</h2>
              <p style={{ margin:"7px 0 0",color:"#6A929C",fontSize:13 }}>Preview available helpers, then open the full filtered list for a nationality.</p>
            </div>
            <Link to="/search-maids/results" className="btn-ghost-teal" style={{ textDecoration:"none" }}>View all helpers <ArrowRight size={14} /></Link>
          </div>
          <div className="reveal">
            {isLoading ? (
              <div style={{ padding:28,textAlign:"center",color:"#6A929C" }}>Loading nationality profiles…</div>
            ) : (
                nationalityPreviews.map(section => (
                <NationalityPreviewPanel key={section.nationality} {...section} isLoggedIn={isLoggedIn} authToken={authToken} />
              ))
            )}
          </div>
          </div>
          <aside className="landing-agency-ads" aria-label="At The Agency advertisements">
            <a className="landing-agency-ad landing-agency-ad--primary" href="/enquiry2" aria-label="Contact At The Agency">
              <img src={agencyBanner} alt="At The Agency — maid recruitment from India, Myanmar, Indonesia and the Philippines" width={747} height={2048} loading="lazy" decoding="async" />
            </a>
            <a className="landing-agency-ad landing-agency-ad--secondary" href="/enquiry2" aria-label="Contact At The Agency about available maids">
              <img src={agencyBannerSecond} alt="At The Agency — find a helper you can trust; available maids from India, Myanmar, Indonesia and the Philippines" width={856} height={1837} loading="lazy" decoding="async" />
            </a>
          </aside>
        </div>
      </section>

      <section aria-labelledby="maid-listing-heading" style={{ background:"#fff",padding:"46px 0 54px" }}>
        <div style={{ maxWidth:1480,margin:"0 auto",padding:"0 24px" }}>
          <div style={{ marginBottom:22 }}>
            <span style={{ color:"#f97316",fontSize:12,fontWeight:800,letterSpacing:".04em" }}>BROWSE</span>
            <h2 id="maid-listing-heading" className="pf" style={{ margin:"6px 0 0",color:"#172b45",fontSize:"clamp(1.6rem,2.5vw,2rem)",fontStyle:"normal" }}>Maid listing</h2>
          </div>
          <div className="landing-maid-listing-grid">
            {LANDING_MAID_LISTINGS.map((category) => (
              <button key={category.quick} type="button" className="landing-maid-listing-card" onClick={() => handleQuickSearch("quick", category.quick)}>
                <span className="landing-maid-listing-icon" aria-hidden="true">
                  {"flag" in category ? <FlagCircle code={category.flag} size={29} /> : category.icon}
                </span>
                <span className="landing-maid-listing-copy">
                  <span className="landing-maid-listing-title">{category.title}</span>
                  <span className="landing-maid-listing-subtitle">{category.subtitle}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          MAID RESULTS — temporarily disabled; nationality panels above are used instead.
      ───────────────────────────────────────────────────────────────────────── */}

      {/* ─────────────────────────────────────────────────────────────────────
          SERVICES
      ───────────────────────────────────────────────────────────────────────── */}
      <section id="services" className="section-pad-lg" style={{ background: "#0B3340", padding: "88px 0", position: "relative", overflow: "hidden" }}>
        {/* Subtle dot grid */}
        <div style={{ position:"absolute",inset:0,backgroundImage:"radial-gradient(circle, rgba(252,211,77,0.07) 1px, transparent 1px)",backgroundSize:"30px 30px",pointerEvents:"none" }} />
        <div style={{ position:"absolute",top:-80,right:-80,width:440,height:440,borderRadius:"50%",background:"radial-gradient(circle, rgba(252,211,77,0.1) 0%, transparent 70%)",pointerEvents:"none" }} />

        <div style={{ position:"relative",maxWidth:1280,margin:"0 auto",padding:"0 24px" }}>
          <div className="reveal" style={{ textAlign:"center",marginBottom:52 }}>
            <span className="section-chip" style={{ background:"rgba(252,211,77,0.12)",color:"#FCD34D",border:"1px solid rgba(252,211,77,0.3)",marginBottom:14,display:"inline-flex" }}>
              <Home size={10} /> Our Services
            </span>
            <h2 className="pf" style={{ fontSize:"clamp(1.6rem,3.5vw,2.6rem)",color:"#fff",margin:"0 0 10px",fontStyle:"italic" }}>
              Specialized Care for{" "}
              <span style={{ color:"#FCD34D" }}>Every Need</span>
            </h2>
            <span className="amber-rule" style={{ margin:"0 auto",display:"block",width:40 }} />
            <p style={{ color:"rgba(255,255,255,0.45)",fontSize:14,margin:"16px auto 0",maxWidth:380 }}>
              From daily housekeeping to specialized elder care — the right professional for your home.
            </p>
          </div>

          <div className="services-grid reveal" style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill, minmax(260px,1fr))",gap:20 }}>
            {services.map(({ title, slug, description, image, Icon, badge }) => (
              <Link key={title} to={`/services/${slug}`} className="service-card" style={{ display:"block",textDecoration:"none" }}>
                <img src={image} alt={title} loading="lazy" decoding="async" />
                <div className="service-overlay" />
                <span className="service-card-badge">{badge}</span>
                <div style={{ position:"absolute",bottom:0,left:0,right:0,padding:20 }}>
                  <div style={{ width:36,height:36,borderRadius:8,background:"rgba(252,211,77,0.18)",backdropFilter:"blur(8px)",border:"1px solid rgba(252,211,77,0.3)",display:"flex",alignItems:"center",justifyContent:"center",marginBottom:10 }}>
                    <Icon size={18} color="#FCD34D" />
                  </div>
                  <h3 className="pf" style={{ color:"#fff",fontStyle:"italic",fontSize:16,fontWeight:700,margin:"0 0 6px" }}>{title}</h3>
                  <p style={{ color:"rgba(255,255,255,0.65)",fontSize:12,lineHeight:1.6,margin:"0 0 10px" }}>{description}</p>
                  <span style={{ display:"inline-flex",alignItems:"center",gap:4,color:"#FCD34D",fontSize:12,fontWeight:600 }}>
                    Learn More <ChevronRight size={13} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────────────────
          WHY US
      ───────────────────────────────────────────────────────────────────────── */}
      <section id="why" className="section-pad-lg" style={{ background: "linear-gradient(135deg, #E8F7FA 0%, #F8FDFF 48%, #FFF8DB 100%)", padding: "88px 0", borderTop:"1px solid #CBE8EE" }}>
        <div style={{ maxWidth:1280,margin:"0 auto",padding:"0 24px" }}>
          <div className="reveal" style={{ textAlign:"center",marginBottom:56 }}>
            <span className="section-chip" style={{ background:"#FCD34D",color:"#0B3340",marginBottom:14,display:"inline-flex" }}>
              <Award size={10} /> Why Choose Us
            </span>
            <h2 className="pf" style={{ fontSize:"clamp(1.6rem,3.5vw,2.6rem)",color:"#0B3340",margin:"0 0 8px",fontStyle:"italic" }}>
              Singapore's Most Trusted{" "}
              <span style={{ color:"#0E4E5E" }}>Maid Agency</span>
            </h2>
            <span className="amber-rule" style={{ margin:"0 auto 16px",display:"block",width:40 }} />
            <p style={{ color:"#3A7A8A",fontSize:14,margin:0,maxWidth:400,marginInline:"auto" }}>
              We go beyond placement — ensuring you and your helper thrive together.
            </p>
          </div>

          <div className="why-grid" style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:52,alignItems:"center" }}>

            {/* Image col */}
            <div className="why-image-col reveal" style={{ position:"relative" }}>
              {/* Amber bracket frame */}
              <div style={{ position:"absolute",inset:-10,borderRadius:14,border:"2px solid var(--amber)",zIndex:0,transform:"rotate(-1.2deg)" }} />
              <div style={{ position:"relative",borderRadius:12,overflow:"hidden",boxShadow:"0 24px 60px rgba(14,78,94,0.2)",zIndex:1 }}>
                <img src={familyImg} alt="Happy family" loading="lazy" decoding="async"
                  style={{ width:"100%",objectFit:"cover",display:"block",height:"clamp(280px,38vw,440px)" }} />
                <div style={{ position:"absolute",bottom:0,left:0,right:0,height:"45%",background:"linear-gradient(to top,rgba(11,51,64,0.8) 0%,transparent 100%)" }} />
                <div style={{ position:"absolute",bottom:24,left:24,right:24 }}>
                  <div style={{ display:"flex",gap:6,alignItems:"center" }}>
                    {[...Array(5)].map((_,i)=><Star key={i} size={13} fill="#FCD34D" color="#FCD34D" />)}
                    <span className="pf" style={{ fontWeight:900,fontSize:14,color:"#FCD34D",fontStyle:"italic" }}>4.9</span>
                  </div>
                  <p style={{ color:"rgba(255,255,255,0.65)",fontSize:12,margin:"4px 0 0" }}>2,500+ satisfied families</p>
                </div>
              </div>
              <div style={{ position:"absolute",top:-18,right:-22,borderRadius:10,padding:"16px 20px",background:"#FCD34D",boxShadow:"0 10px 32px rgba(252,211,77,0.45),0 3px 0 var(--amber-deep)",zIndex:2 }}>
                <p className="pf" style={{ fontSize:34,fontWeight:900,color:"#0B3340",margin:0,lineHeight:1 }}>15+</p>
                <p style={{ fontSize:10,color:"#6B4900",margin:"4px 0 0",fontWeight:700,lineHeight:1.3 }}>Years of Excellence<br/>in Domestic Care</p>
              </div>
            </div>

            {/* Features */}
            <div className="reveal" style={{ display:"flex",flexDirection:"column",gap:14 }}>
              {features.map(({ Icon, title, description, stat, statLabel }) => (
                <div key={title} className="feature-card">
                  <div style={{ width:46,height:46,borderRadius:10,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center",background:"linear-gradient(135deg,#FCD34D 0%,#E8B800 100%)",boxShadow:"0 3px 0 var(--amber-deep)" }}>
                    <Icon size={20} color="#0B3340" />
                  </div>
                  <div className="feature-card-copy">
                    <div className="feature-card-heading">
                      <h3 className="pf feature-card-title" style={{ fontStyle:"italic",fontSize:14,fontWeight:700,color:"#0B3340",margin:0 }}>{title}</h3>
                      <div className="feature-card-stat">
                        <p className="pf feature-card-stat-value" style={{ fontSize:22,fontWeight:900,color:"#0E4E5E",margin:0,lineHeight:1 }}>{stat}</p>
                        <p className="feature-card-stat-label" style={{ fontSize:9,color:"#7AAABB",margin:"3px 0 0",fontWeight:600,textTransform:"uppercase",letterSpacing:"0.05em" }}>{statLabel}</p>
                      </div>
                    </div>
                    <p style={{ fontSize:12,color:"#3A7A8A",lineHeight:1.7,margin:0 }}>{description}</p>
                  </div>
                </div>
              ))}

              {/* CTA block */}
              <div style={{ borderRadius:10,padding:24,background:"linear-gradient(110deg,#0B3340 0%,#0E4E5E 55%,#1A6678 100%)",border:"1.5px solid rgba(252,211,77,0.2)",position:"relative",overflow:"hidden" }}>
                <div style={{ position:"absolute",top:-30,right:-30,width:120,height:120,borderRadius:"50%",background:"radial-gradient(circle,rgba(252,211,77,0.18) 0%,transparent 70%)",pointerEvents:"none" }} />
                <p className="pf" style={{ fontStyle:"italic",fontWeight:700,fontSize:15,color:"#fff",margin:"0 0 8px" }}>
                  Ready to find your perfect helper?
                </p>
                <p style={{ color:"rgba(255,255,255,0.55)",fontSize:13,lineHeight:1.7,margin:"0 0 18px" }}>
                  Browse 500+ verified profiles or speak with our placement team today.
                </p>
                <button className="btn-amber" onClick={() => navigate(searchMaidsHref)} style={{ padding:"11px 20px",fontSize:12 }}>
                  <Users size={14} /> Browse Helpers
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Social proof — real client reviews, shown to everyone (public and portal).
          Renders nothing until a review exists, so the page never shows an empty
          "no reviews yet" block. */}
      <AgencyReviewsShowcase />

      {/* Review request + office map — a permanent section of the landing page,
          shown both publicly and inside the employer portal. */}
      <ClientReviewRequest />

      {/* Gentle "rate us on Google" popup — signed-in clients only, once per
          client, dismissible. Renders itself through a portal. */}
      <ClientRatingPopup />

      {/* ─────────────────────────────────────────────────────────────────────
          FOOTER
      ───────────────────────────────────────────────────────────────────────── */}
      {/* ── FOOTER ── */}
        <PublicSiteFooter />
    </div>
  );
};

export default ClientLandingPage;
