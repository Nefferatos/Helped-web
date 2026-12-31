import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Check, Copy, Download, ExternalLink, Eye, Facebook, Heart, Link2, LoaderCircle, Mail, MessageCircle, Send, Share2, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate, getExperienceBucket, getMaidAge, getPortraitPhoto, getPublicIntro, MaidProfile } from "@/lib/maids";
import { getSavedShortlistRefs, subscribeToShortlistRefs, toggleShortlistRef } from "@/lib/shortlist";
import { usePublicMaidCatalogVersion } from "@/lib/usePublicMaidCatalogVersion";
import { toast } from "@/components/ui/sonner";
import { createMaidProfilePdf } from "@/lib/maidExport";
import { getClientToken, getStoredClient, refreshClientToken } from "@/lib/clientAuth";
import { loadAuthenticatedMaidPhoto } from "@/lib/authenticatedMaidPhotos";
import PublicSiteNavbar from "@/components/PublicSiteNavbar";
import ClientPortalNavbar from "@/ClientPage/ClientPortalNavbar";
import { clientFetch, primeClientAuth, syncClientProfileFromSession } from "@/lib/supabaseAuth";

interface CompanyProfileApi {
  company_name?: string;
  short_name?: string;
  license_no?: string;
  contact_person?: string;
  contact_phone?: string;
  social_whatsapp_number?: string;
  contact_email?: string;
  contact_website?: string;
  office_hours_regular?: string;
  office_hours_other?: string;
  about_us?: string;
  logo_data_url?: string;
}

interface CompanyResponse {
  companyProfile?: CompanyProfileApi;
}

const PUBLIC_MAID_PROFILE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const getCachedPublicMaidProfile = (referenceCode: string): MaidProfile | null => {
  try {
    const raw = sessionStorage.getItem(`public-maid-profile:${referenceCode}`);
    if (!raw) return null;
    const cached = JSON.parse(raw) as { savedAt?: number; maid?: MaidProfile };
    if (
      !cached.maid ||
      cached.maid.referenceCode !== referenceCode ||
      !cached.maid.isPublic ||
      !Number.isFinite(cached.savedAt) ||
      Date.now() - Number(cached.savedAt) > PUBLIC_MAID_PROFILE_CACHE_TTL_MS
    ) {
      sessionStorage.removeItem(`public-maid-profile:${referenceCode}`);
      return null;
    }
    return cached.maid;
  } catch {
    return null;
  }
};

const cachePublicMaidProfile = (maid: MaidProfile) => {
  if (!maid.isPublic) return;
  try {
    sessionStorage.setItem(`public-maid-profile:${maid.referenceCode}`, JSON.stringify({ savedAt: Date.now(), maid }));
  } catch {
    // Storage may be disabled or full; the live profile still works normally.
  }
};

// ── Nationality → ISO 3166-1 alpha-2 ─────────────────────────────────────────
const NATIONALITY_FLAGS: Record<string, string> = {
  filipino: "ph", philippines: "ph",
  indonesian: "id", indonesia: "id",
  myanmar: "mm", burmese: "mm",
  cambodian: "kh", cambodia: "kh",
  vietnamese: "vn", vietnam: "vn",
  thai: "th", thailand: "th",
  malaysian: "my", malaysia: "my",
  singaporean: "sg", singapore: "sg",
  indian: "in", india: "in",
  "sri lankan": "lk", "sri lanka": "lk",
  bangladeshi: "bd", bangladesh: "bd",
  nepali: "np", nepalese: "np", nepal: "np",
  pakistani: "pk", pakistan: "pk",
  chinese: "cn", china: "cn",
  hongkong: "hk", "hong kong": "hk",
  taiwanese: "tw", taiwan: "tw",
  korean: "kr", "south korea": "kr",
  japanese: "jp", japan: "jp",
  ethiopian: "et", ethiopia: "et",
  kenyan: "ke", kenya: "ke",
  ugandan: "ug", uganda: "ug",
  ghanaian: "gh", ghana: "gh",
  nigerian: "ng", nigeria: "ng",
};

const getNationalityCode = (nationality?: string): string => {
  if (!nationality) return "";
  const key = nationality.toLowerCase().trim();
  if (NATIONALITY_FLAGS[key]) return NATIONALITY_FLAGS[key];
  for (const [k, code] of Object.entries(NATIONALITY_FLAGS)) {
    if (key.includes(k)) return code;
  }
  return "";
};

const FlagCircle = ({ code }: { code: string }) => {
  if (!code) return null;
  return (
    <span style={{
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      width: 15, height: 15, borderRadius: "50%", overflow: "hidden",
      border: "1px solid rgba(0,0,0,0.15)", flexShrink: 0,
      verticalAlign: "middle", background: "#e5e7eb",
    }}>
      <img
        src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`}
        alt={code}
        style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
      />
    </span>
  );
};

// ── Card helpers ──────────────────────────────────────────────────────────────
const getTypeLabel = (type: string) => {
  const lower = type.toLowerCase();
  if (lower.includes("new")) return "NEW";
  if (lower.includes("transfer")) return "TRANSFER";
  if (lower.includes("ex")) return "EX-SG";
  return type.toUpperCase();
};

const getMaidTypeBadgeClass = (type?: string) => {
  const t = (type || "").toLowerCase();
  if (t.includes("new")) return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (t.includes("transfer")) return "bg-blue-50 text-blue-700 border-blue-200";
  return "bg-amber-50 text-amber-700 border-amber-200";
};

// ── Shortlist maid card ───────────────────────────────────────────────────────
const ShortlistMaidCard = ({
  maid,
  isShortlisted,
  onToggleShortlist,
  onNavigate,
}: {
  maid: MaidProfile;
  isShortlisted: boolean;
  onToggleShortlist: (ref: string) => void;
  onNavigate?: () => void;
}) => {
  const photo =
    Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0
      ? maid.photoDataUrls[0]
      : maid.photoDataUrl || "";
  const age = getMaidAge(maid);
  const flagCode = getNationalityCode(maid.nationality);
  const typeColorClass = getMaidTypeBadgeClass(maid.type);
  const experienceBucket = getExperienceBucket(maid);

  return (
    <article className="group flex flex-col overflow-hidden border bg-card shadow-sm transition-all hover:shadow-md hover:border-primary/50 cursor-pointer">
      <div className="relative w-full bg-white overflow-hidden">
        <Link to={`/maids/${encodeURIComponent(maid.referenceCode)}`} onClick={onNavigate}>
          {photo ? (
            <img
              src={photo}
              alt={maid.fullName}
              className="block w-full h-auto"
              style={{
                aspectRatio: "3/4",
                objectFit: "contain",
                objectPosition: "top center",
                minHeight: 130,
                background: "#fff",
              }}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div
              className="w-full flex items-center justify-center bg-gray-50"
              style={{ aspectRatio: "3/4", minHeight: 130 }}
            >
              <svg className="h-8 w-8 text-gray-300" fill="none" viewBox="0 0 24 24"
                stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
              </svg>
            </div>
          )}
        </Link>

        {maid.type && (
          <div className="absolute top-1.5 left-1.5">
            <span className={`inline-block px-1.5 py-px text-base font-semibold border bg-white/90 backdrop-blur-sm ${typeColorClass}`}>
              {getTypeLabel(maid.type)}
            </span>
          </div>
        )}

        <button
          onClick={(e) => { e.preventDefault(); onToggleShortlist(maid.referenceCode); }}
          className={`absolute bottom-0 left-0 right-0 flex items-center justify-center gap-1 py-1.5 text-base font-bold uppercase tracking-wide text-white transition-all ${
            isShortlisted ? "bg-amber-500" : "bg-black/60 opacity-0 group-hover:opacity-100"
          }`}
        >
          <Star className={`h-3 w-3 ${isShortlisted ? "fill-white" : ""}`} />
          {isShortlisted ? "Shortlisted" : "Shortlist"}
        </button>
      </div>

      <div className="flex flex-col gap-0.5 p-2.5 flex-1 bg-white">
        <h3 className="text-base font-bold text-black line-clamp-1 leading-tight">
          {maid.fullName || "Unnamed maid"}
        </h3>
        {maid.referenceCode && (
          <p className="text-base text-black font-mono leading-tight">{maid.referenceCode}</p>
        )}
        {maid.nationality && (
          <p className="inline-flex items-center gap-1 text-base text-black leading-tight mt-0.5">
            <FlagCircle code={flagCode} />
            {maid.nationality}
          </p>
        )}
        <div className="my-1 border-t border-gray-100" />
        <div className="flex items-center gap-1.5 text-base text-black leading-tight">
          {age !== null && <span className="font-semibold">{age} yrs</span>}
          {age !== null && maid.maritalStatus && <span className="text-gray-300">·</span>}
          {maid.maritalStatus && <span className="truncate">{maid.maritalStatus}</span>}
        </div>
        {maid.religion && (
          <p className="text-base text-black leading-tight line-clamp-1">{maid.religion}</p>
        )}
        {experienceBucket && (
          <p className="text-base text-black leading-tight mt-0.5 line-clamp-1">{experienceBucket}</p>
        )}
        {maid.languageSkills && (() => {
          const langs = Object.entries(maid.languageSkills)
            .filter(([, level]) => {
              const l = String(level || "").trim().toLowerCase();
              return l && l !== "zero" && l !== "none";
            })
            .map(([key]) => key.charAt(0).toUpperCase() + key.slice(1))
            .slice(0, 3);
          return langs.length > 0 ? (
            <p className="text-base text-black leading-tight line-clamp-1 mt-0.5">
              {langs.join(" · ")}
            </p>
          ) : null;
        })()}
      </div>
    </article>
  );
};

// ── Tell Friend Modal ─────────────────────────────────────────────────────────
interface TellFriendModalProps {
  maid: MaidProfile;
  agencyName: string;
  agencyPhone: string;
  agencyContactPerson: string;
  onClose: () => void;
}

const TellFriendModal = ({ maid, agencyName, agencyPhone, agencyContactPerson, onClose }: TellFriendModalProps) => {
  const [toName, setToName] = useState("");
  const [toEmail, setToEmail] = useState("");
  const [fromName, setFromName] = useState("");
  const [fromEmail, setFromEmail] = useState("");
  const [subject, setSubject] = useState("Please find this maid info.");
  const profileUrl = typeof window !== "undefined" ? window.location.href : "";
  const shareText = [
    "Hi! Check out this maid profile.",
    `Agency: ${agencyName}${agencyContactPerson ? `. Call ${agencyContactPerson}` : ""}${agencyPhone ? ` at ${agencyPhone}` : ""}.`,
    `Ref: ${maid.referenceCode}`,
    profileUrl ? `Link: ${profileUrl}` : "",
  ].filter(Boolean).join("\n");
  const [message, setMessage] = useState(shareText);
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const toNameRef = useRef<HTMLInputElement>(null);
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(profileUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link. Please copy it manually from the address bar.");
    }
  };

  const handleWhatsApp = () => {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  const validate = () => {
    const errs: Record<string, string> = {};
    if (!toEmail.trim()) errs.toEmail = "Required";
    if (!fromEmail.trim()) errs.fromEmail = "Required";
    if (toEmail.trim() && !emailPattern.test(toEmail.trim())) errs.toEmail = "Invalid email";
    if (fromEmail.trim() && !emailPattern.test(fromEmail.trim())) errs.fromEmail = "Invalid email";
    return errs;
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setIsSending(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    try {
      const res = await fetch("/api/tell-friend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({ toName, toEmail, fromName, fromEmail, subject, message, maidRefCode: maid.referenceCode }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        if (res.status === 503) {
          const lines = [message.trim(), "", fromName.trim() ? `From: ${fromName.trim()} <${fromEmail.trim()}>` : `From: ${fromEmail.trim()}`].filter(Boolean);
          window.location.href = `mailto:${encodeURIComponent(toEmail.trim())}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(lines.join("\n"))}`;
          toast.success("Email app opened as a fallback.");
          onClose();
          return;
        }
        throw new Error(data.error || "Failed to send.");
      }
      setSent(true);
      setTimeout(() => onClose(), 2000);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.error("Email request timed out. Please try again later.");
      } else {
        toast.error(err instanceof Error ? err.message : "Could not send message.");
      }
    } finally {
      window.clearTimeout(timeout);
      setIsSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-xl bg-white shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b bg-gray-50 px-5 py-3.5">
          <h2 className="text-base font-semibold text-black">
            Tell your friend about this {maid.nationality || "maid"}.
          </h2>
          <button
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded-full text-black hover:bg-gray-200 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {sent ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 px-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
              <Check className="h-6 w-6 text-emerald-600" />
            </div>
            <p className="text-base font-semibold text-black">Message sent!</p>
            <p className="text-base text-black">Your friend will receive the maid info shortly.</p>
          </div>
        ) : (
          <div className="px-5 py-4 space-y-4">

            {/* ── Quick share ── */}
            <div className="space-y-2">
              <p className="text-base font-bold uppercase tracking-widest text-black">Quick Share</p>
              <div className="flex gap-2">
                <button
                  onClick={handleWhatsApp}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-base font-semibold text-emerald-700 hover:bg-emerald-100 active:scale-95 transition-all"
                >
                  <svg className="h-4 w-4 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                  </svg>
                  WhatsApp
                </button>
                <button
                  onClick={handleCopyLink}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-base font-semibold text-black hover:bg-gray-100 active:scale-95 transition-all"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}
                  {copied ? "Copied!" : "Copy Link"}
                </button>
              </div>
            </div>

            {/* ── Divider ── */}
            <div className="flex items-center gap-3">
              <div className="flex-1 border-t border-gray-200" />
              <span className="text-base font-medium text-gray-400 uppercase tracking-wide">or send by email</span>
              <div className="flex-1 border-t border-gray-200" />
            </div>

            {/* ── Email form ── */}
            <div className="grid grid-cols-[60px_1fr] items-start gap-x-3 gap-y-2">
              <label className="pt-2 text-right text-base font-semibold text-black">To</label>
              <div className="space-y-1.5">
                <input
                  ref={toNameRef}
                  type="text"
                  placeholder="Your Friend's name"
                  value={toName}
                  onChange={(e) => setToName(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-1.5 text-base text-black placeholder:text-gray-400 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 transition"
                />
                <div>
                  <input
                    type="email"
                    placeholder="Your Friend's email *"
                    value={toEmail}
                    onChange={(e) => { setToEmail(e.target.value); setErrors((p) => ({ ...p, toEmail: "" })); }}
                    className={`w-full rounded border px-3 py-1.5 text-base text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 transition ${errors.toEmail ? "border-red-400 focus:border-red-400 focus:ring-red-400" : "border-gray-300 focus:border-blue-400 focus:ring-blue-400"}`}
                  />
                  {errors.toEmail && <p className="mt-0.5 text-base text-red-500">{errors.toEmail}</p>}
                </div>
              </div>

              <label className="pt-2 text-right text-base font-semibold text-black">From</label>
              <div className="space-y-1.5">
                <input
                  type="text"
                  placeholder="Your name"
                  value={fromName}
                  onChange={(e) => setFromName(e.target.value)}
                  className="w-full rounded border border-gray-300 px-3 py-1.5 text-base text-black placeholder:text-gray-400 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 transition"
                />
                <div>
                  <input
                    type="email"
                    placeholder="Your email *"
                    value={fromEmail}
                    onChange={(e) => { setFromEmail(e.target.value); setErrors((p) => ({ ...p, fromEmail: "" })); }}
                    className={`w-full rounded border px-3 py-1.5 text-base text-black placeholder:text-gray-400 focus:outline-none focus:ring-1 transition ${errors.fromEmail ? "border-red-400 focus:border-red-400 focus:ring-red-400" : "border-gray-300 focus:border-blue-400 focus:ring-blue-400"}`}
                  />
                  {errors.fromEmail && <p className="mt-0.5 text-base text-red-500">{errors.fromEmail}</p>}
                </div>
              </div>

              <label className="pt-2 text-right text-base font-semibold text-black">Subject</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full rounded border border-gray-300 px-3 py-1.5 text-base text-black focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 transition"
              />

              <label className="pt-2 text-right text-base font-semibold text-black">Message</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={5}
                className="w-full resize-none rounded border border-gray-300 px-3 py-2 text-base text-black leading-relaxed focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 transition"
              />
            </div>

            <div className="flex items-center justify-between border-t pt-3">
              <button onClick={onClose} className="text-base text-black hover:underline transition-colors">
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={isSending}
                className="flex items-center gap-2 rounded-lg bg-amber-500 hover:bg-amber-600 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed px-5 py-2 text-base font-semibold text-white transition-all"
              >
                <Send className="h-3.5 w-3.5" />
                {isSending ? "Sending…" : "Send Email"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ── Profile helpers ───────────────────────────────────────────────────────────
const availabilityRemarkItems = [
  { label: "Able to handle pork",   keys: ["Able to handle pork?"] },
  { label: "Able to eat pork",      keys: ["Able to eat pork?"] },
  { label: "Able to care for pets", keys: ["Able to care for dog/cat?"] },
  { label: "Able to do sewing",     keys: ["Able to do simple sewing?"] },
  { label: "Able to do gardening",  keys: ["Able to do gardening work?"] },
  { label: "Willing to wash car",   keys: ["Willing to wash car?"] },
  {
    label: "Can work on off-days",
    keys: [
      "Can work on off-days with compensation?",
      "Willing to work on off-days with compensation?",
      "Willing to work on off-days with  compensation?",
    ],
  },
] as const;

const fixedLanguageKeyMap = [
  { label: "ENGLISH",                   keys: ["English"] },
  { label: "MANDARIN/CHINESE dialect",  keys: ["Mandarin/Chinese-Dialect", "Mandarin / Chinese Dialect", "Mandarin/Chinese Dialect", "Mandarin"] },
  { label: "Hindi",                     keys: ["Hindi"] },
  { label: "Tamil",                     keys: ["Tamil"] },
  { label: "Malayalam",                 keys: ["Malayalam"] },
  { label: "Telugu",                    keys: ["Telugu", "Telegu"] },
  { label: "Karnataka",                 keys: ["Karnataka"] },
  { label: "Bahasa Indonesia/Malaysia", keys: ["Bahasa Indonesia/Malaysia", "Bahasa Indonesia / Malaysia", "Bahasa"] },
] as const;

const getYouTubeEmbedUrl = (value?: string) => {
  const raw = String(value || "").trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    if (host === "youtu.be") {
      const id = url.pathname.replace(/^\//, "").split("/")[0];
      return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null;
    }
    if (host.endsWith("youtube.com")) {
      if (url.pathname.startsWith("/watch"))   { const id = url.searchParams.get("v");                           return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null; }
      if (url.pathname.startsWith("/embed/"))  { const id = url.pathname.split("/embed/")[1]?.split("/")[0];     return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null; }
      if (url.pathname.startsWith("/shorts/")) { const id = url.pathname.split("/shorts/")[1]?.split("/")[0];    return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null; }
    }
  } catch { /* ignore */ }
  return null;
};

// ── Shared small components ───────────────────────────────────────────────────

const SectionHeader = ({ children }: { children: React.ReactNode }) => (
  <div className="border-b bg-gray-50 px-3 py-1.5">
    <p className="text-base font-bold uppercase tracking-widest text-black">{children}</p>
  </div>
);

const PhotoWatermark = () => (
  <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-black/35 px-2 py-0.5 text-[10px] font-medium text-white/90">
    rinzinagency.com
  </span>
);

const ProfileFact = ({
  label,
  value,
  wide = false,
  highlight = false,
}: {
  label: string;
  value: string;
  wide?: boolean;
  highlight?: boolean;
}) => (
  <div className={`min-w-0 rounded-xl px-3.5 py-3 ${wide ? "sm:col-span-2 lg:col-span-3" : ""} ${highlight ? "bg-orange-50" : "bg-slate-100"}`}>
    <p className="text-base font-bold text-black">{label}:</p>
    <p className="mt-1 break-words text-base font-normal text-black">{value || "—"}</p>
  </div>
);

const withMaidSuffix = (value: string) => {
  const label = value.trim();
  return /\bmaid$/i.test(label) ? label : `${label} maid`;
};

const StarDisplay = ({ evaluation }: { evaluation?: string }) => {
  const raw = String(evaluation || "").trim();
  if (!raw || raw === "—" || raw === "-" || /^(?:n\/?a|n\.a\.?)$/i.test(raw)) {
    return null;
  }
  const match = raw.match(/^(\d+)\/5/);
  const rating = match ? parseInt(match[1], 10) : null;
  if (rating === null) {
    return <span className="text-base text-black">{raw}</span>;
  }
  return (
    <div className="flex items-center justify-end gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={`h-4 w-4 ${i < rating ? "fill-orange-500 text-orange-500" : "text-slate-200"}`} />
      ))}
    </div>
  );
};

const getLanguageStarRating = (level?: string) => {
  const normalized = String(level || "").trim().toLowerCase();
  switch (normalized) {
    case "good": return 5;
    case "fair": return 3;
    case "little": return 2;
    case "poor": return 1;
    case "zero": return 0;
    default: return null;
  }
};

const LanguageRating = ({ level }: { level?: string }) => {
  const rating = getLanguageStarRating(level);
  if (rating === null) {
    return <span className="text-base text-black">{String(level || "N.A.")}</span>;
  }
  return (
    <div className="flex items-center gap-0.5 flex-shrink-0" title={String(level)}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={`h-3.5 w-3.5 ${i < rating ? "fill-amber-500 text-amber-500" : "text-gray-200"}`} />
      ))}
    </div>
  );
};

// ── KVRow — responsive label width ───────────────────────────────────────────
type PublicMaidProfileProps = { embedded?: boolean };

// ── Main component ────────────────────────────────────────────────────────────
const PublicMaidProfile = ({ embedded = false }: PublicMaidProfileProps) => {
  const { refCode } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const navigationMaid = (location.state as { maidProfile?: MaidProfile } | null)?.maidProfile;
  const initialMaid = navigationMaid?.referenceCode === refCode && navigationMaid.isPublic ? navigationMaid : null;
  const { revision: maidCatalogRevision } = usePublicMaidCatalogVersion();
  const [maid, setMaid]                   = useState<MaidProfile | null>(initialMaid);
  const [company, setCompany]             = useState<CompanyProfileApi | null>(null);
  const [isLoading, setIsLoading]         = useState(!initialMaid);
  const [shortlistRefs, setShortlistRefs] = useState<string[]>([]);
  const [shortlistMaids, setShortlistMaids] = useState<MaidProfile[]>([]);
  const [isShortlistLoading, setIsShortlistLoading] = useState(false);
  const [isShortlistOpen, setIsShortlistOpen]       = useState(false);
  const [isTellFriendOpen, setIsTellFriendOpen]     = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [showOtherLanguages, setShowOtherLanguages] = useState(false);
  const [isLoggedIn, setIsLoggedIn]       = useState(() => Boolean(getClientToken()));
  const [clientToken, setClientToken] = useState<string | null>(() => getClientToken());
  const [clientProfile, setClientProfile] = useState(() => getStoredClient());
  const [maidEnquiryName, setMaidEnquiryName] = useState(() => getStoredClient()?.name || "");
  const [maidEnquiryPhone, setMaidEnquiryPhone] = useState(() => getStoredClient()?.phone || "");
  const [maidEnquiryEmail, setMaidEnquiryEmail] = useState(() => getStoredClient()?.email || "");
  const [maidEnquiryMessage, setMaidEnquiryMessage] = useState("");
  const [isSubmittingMaidEnquiry, setIsSubmittingMaidEnquiry] = useState(false);
  const [maidEnquirySubmitted, setMaidEnquirySubmitted] = useState(false);
  const [isWhatsAppInterviewOpen, setIsWhatsAppInterviewOpen] = useState(false);
  const [whatsAppInterviewDate, setWhatsAppInterviewDate] = useState("");
  const [whatsAppInterviewTime, setWhatsAppInterviewTime] = useState("Any time");
  const [authenticatedPhotoUrls, setAuthenticatedPhotoUrls] = useState<string[]>([]);
  const [authenticatedPhotosLoading, setAuthenticatedPhotosLoading] = useState(false);
  const [isDownloadingBioData, setIsDownloadingBioData] = useState(false);
  const [isBioDataModalOpen, setIsBioDataModalOpen] = useState(false);
  const [preparedBioDataUrl, setPreparedBioDataUrl] = useState<string | null>(null);
  const [bioDataMessage, setBioDataMessage] = useState("");
  const [isSendingBioDataMessage, setIsSendingBioDataMessage] = useState(false);
  const [bioDataMessageSent, setBioDataMessageSent] = useState(false);
  const allMaidsPath = isLoggedIn ? "/client/maids/search" : "/search-maids/results";

  useEffect(() => {
    if (!maidEnquiryName && clientProfile?.name) setMaidEnquiryName(clientProfile.name);
    if (!maidEnquiryPhone && clientProfile?.phone) setMaidEnquiryPhone(clientProfile.phone);
    if (!maidEnquiryEmail && clientProfile?.email) setMaidEnquiryEmail(clientProfile.email);
  }, [clientProfile, maidEnquiryName, maidEnquiryPhone, maidEnquiryEmail]);

  useEffect(() => {
    if (maid) {
      setMaidEnquiryMessage(`Hi, I'm interested in ${maid.fullName} (ref ${maid.referenceCode}). I would like to know more.`);
      setMaidEnquirySubmitted(false);
    }
  }, [maid?.referenceCode]);

  useEffect(() => {
    const loadData = async () => {
      if (!refCode) return;
      const routeMaid = (location.state as { maidProfile?: MaidProfile } | null)?.maidProfile;
      const cachedMaid = routeMaid?.referenceCode === refCode && routeMaid.isPublic
        ? routeMaid
        : getCachedPublicMaidProfile(refCode);
      if (cachedMaid) {
        setMaid(cachedMaid);
        setIsLoading(false);
      } else {
        setMaid(null);
        setIsLoading(true);
      }
      try {
        setCompany(null);

        // A Supabase session refresh should never hold a public profile page
        // hostage. If auth storage is slow, continue with the cached token (if
        // any) and let the public profile endpoint make the authorization call.
        let authTimeout: number | undefined;
        let accessToken: string | null = null;
        try {
          accessToken = await Promise.race([
            primeClientAuth(),
            new Promise<string | null>((resolve) => {
              authTimeout = window.setTimeout(() => resolve(getClientToken()), 2500);
            }),
          ]);
        } catch {
          accessToken = null;
        } finally {
          if (authTimeout !== undefined) window.clearTimeout(authTimeout);
        }
        setClientToken(accessToken);
        setIsLoggedIn(Boolean(accessToken));
        if (accessToken) void syncClientProfileFromSession().then(setClientProfile);
        const maidHeaders = accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined;
        // Company details are supplementary. Load them separately so a slow
        // company endpoint cannot keep the maid profile in its loading state.
        void fetch("/api/company", { signal: AbortSignal.timeout(8000) })
          .then(async (response) => {
            if (!response.ok) return;
            const companyData = (await response.json().catch(() => ({}))) as CompanyResponse;
            setCompany(companyData.companyProfile ?? null);
          })
          .catch(() => undefined);

        const maidResponse = await fetch(`/api/maids/${encodeURIComponent(refCode)}`, {
          headers: maidHeaders,
          signal: AbortSignal.timeout(15000),
        });
        const maidData = (await maidResponse.json().catch(() => ({}))) as { error?: string; maid?: MaidProfile };
        if (maidResponse.status === 404) {
          try { sessionStorage.removeItem(`public-maid-profile:${refCode}`); } catch { /* Ignore unavailable storage. */ }
          setMaid(null);
          toast.error(maidData.error || "Maid not found");
          return;
        }
        if (!maidResponse.ok || !maidData.maid) throw new Error(maidData.error || "Failed to load maid profile");
        const publicMaid = maidData.maid.isPublic ? maidData.maid : null;
        setMaid(publicMaid);
        if (publicMaid) cachePublicMaidProfile(publicMaid);
      } catch (error) {
        if (!cachedMaid) {
          setMaid(null);
          toast.error(error instanceof Error ? error.message : "Failed to load maid profile");
        }
      } finally {
        setIsLoading(false);
      }
    };
    void loadData();
  }, [location.key, location.state, maidCatalogRevision, refCode]);

  useEffect(() => {
    if (!isLoading && !maid) document.title = "Profile not found | AT The Agency Singapore";
  }, [isLoading, maid]);

  useEffect(() => {
    setShortlistRefs(getSavedShortlistRefs());
    return subscribeToShortlistRefs(setShortlistRefs);
  }, []);

  useEffect(() => {
    if (!isShortlistOpen || shortlistRefs.length === 0) {
      if (shortlistRefs.length === 0) setShortlistMaids([]);
      return;
    }
    const controller = new AbortController();
    const loadShortlistMaids = async () => {
      try {
        setIsShortlistLoading(true);
        const res = await fetch("/api/maids?visibility=public", { signal: controller.signal });
        const data = (await res.json()) as { maids?: MaidProfile[]; error?: string };
        if (!res.ok || !data.maids) throw new Error(data.error || "Failed to load shortlist");
        setShortlistMaids(data.maids.filter((item) => item.isPublic && shortlistRefs.includes(item.referenceCode)));
      } catch (error) {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          toast.error(error instanceof Error ? error.message : "Failed to load shortlist");
        }
      } finally {
        setIsShortlistLoading(false);
      }
    };
    void loadShortlistMaids();
    return () => controller.abort();
  }, [isShortlistOpen, shortlistRefs]);

  useEffect(() => { setShowOtherLanguages(false); }, [maid?.referenceCode]);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setLightboxPhoto(null); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [lightboxPhoto]);

  const agencyContact    = useMemo(() => (maid ? maid.agencyContact as Record<string, unknown> : null), [maid]);
  const isShortlisted    = Boolean(maid?.referenceCode && shortlistRefs.includes(maid.referenceCode));
  const missingShortlistRefs = useMemo(
    () => shortlistRefs.filter((ref) => !shortlistMaids.some((m) => m.referenceCode === ref)),
    [shortlistRefs, shortlistMaids],
  );

  const handleToggleShortlist = (refOverride?: string) => {
    const ref = refOverride ?? maid?.referenceCode;
    if (!ref) return;
    const nextRefs = toggleShortlistRef(ref);
    setShortlistRefs(nextRefs);
    toast.success(shortlistRefs.includes(ref) ? "Removed from shortlist" : "Added to shortlist");
  };

  const handleDownloadBioData = async () => {
    if (!isLoggedIn || !maid || isDownloadingBioData) return;
    if (preparedBioDataUrl) URL.revokeObjectURL(preparedBioDataUrl);
    setPreparedBioDataUrl(null);
    setBioDataMessage(`Hi, I'm interested in ${maid.fullName} (ref ${maid.referenceCode}). Is she available for an interview?`);
    setBioDataMessageSent(false);
    setIsBioDataModalOpen(true);
    setIsDownloadingBioData(true);
    try {
      // The public maid payload intentionally contains low-quality preview
      // images. Replace those with the authenticated profile photo bytes
      // before exporting, otherwise the downloaded biodata photo looks blurred.
      const activeClientToken = clientToken || await primeClientAuth();
      if (!activeClientToken) throw new Error("Please sign in again to download this bio-data.");
      const photoCount = Math.min(2, Math.max(1, maid.photoDataUrls?.length ?? (maid.photoDataUrl ? 1 : 0)));
      const authenticatedPhotos = await Promise.all(Array.from({ length: photoCount }, async (_, photoIndex) => {
        const photoUrl = await loadAuthenticatedMaidPhoto(
          maid.referenceCode, maid.agencyId, activeClientToken, refreshClientToken, photoIndex, "profile",
        );
        const photoResponse = await fetch(photoUrl);
        if (!photoResponse.ok) throw new Error("Could not prepare the original profile photo");
        const photoBlob = await photoResponse.blob();
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Could not read the profile photo"));
          reader.readAsDataURL(photoBlob);
        });
      }));
      const exportMaid = {
        ...maid,
        photoDataUrl: authenticatedPhotos[0] || maid.photoDataUrl,
        photoDataUrls: authenticatedPhotos.length ? authenticatedPhotos : maid.photoDataUrls,
      };
      const pdfBlob = await createMaidProfilePdf(exportMaid);
      setPreparedBioDataUrl(URL.createObjectURL(pdfBlob));
      try {
        const params = new URLSearchParams({
          type: "agency",
          agencyId: String(maid.agencyId ?? 1),
          agencyName: maid.agencyName || agencyName || "Agency",
        });
        const response = await clientFetch(`/api/chats/client?${params}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: `Bio-data downloaded\nMaid: ${maid.fullName}\nReference: ${maid.referenceCode}`,
          }),
        });
        if (!response.ok) throw new Error("Could not notify the agency");
      } catch (notificationError) {
        console.warn("Bio-data download notification failed:", notificationError);
      }
    } catch (error) {
      setIsBioDataModalOpen(false);
      toast.error(error instanceof Error ? error.message : "Could not download the biodata PDF");
    } finally {
      setIsDownloadingBioData(false);
    }
  };

  const closeBioDataModal = () => {
    setIsBioDataModalOpen(false);
    if (preparedBioDataUrl) {
      const urlToRevoke = preparedBioDataUrl;
      window.setTimeout(() => URL.revokeObjectURL(urlToRevoke), 60_000);
    }
    setPreparedBioDataUrl(null);
  };

  const handleSendBioDataMessage = async () => {
    if (!maid || !bioDataMessage.trim() || isSendingBioDataMessage || bioDataMessageSent) return;
    setIsSendingBioDataMessage(true);
    try {
      const params = new URLSearchParams({
        type: "agency",
        agencyId: String(maid.agencyId ?? 1),
        agencyName: maid.agencyName || agencyName || "Agency",
      });
      const response = await clientFetch(`/api/chats/client?${params}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: bioDataMessage.trim() }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) throw new Error(data.error || "Could not send your message");
      setBioDataMessageSent(true);
      toast.success("Message sent to the agency");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send your message");
    } finally {
      setIsSendingBioDataMessage(false);
    }
  };

  const handleSubmitMaidEnquiry = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!maid) return;
    if (!isLoggedIn) {
      navigate("/employer-login");
      return;
    }
    if (!maidEnquiryName.trim() || !maidEnquiryEmail.trim() || !maidEnquiryPhone.trim() || !maidEnquiryMessage.trim()) {
      toast.error("Please complete your name, phone, email, and message");
      return;
    }
    setIsSubmittingMaidEnquiry(true);
    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(clientToken ? { Authorization: `Bearer ${clientToken}` } : {}) },
        body: JSON.stringify({
          username: maidEnquiryName.trim(),
          phone: maidEnquiryPhone.trim(),
          email: maidEnquiryEmail.trim(),
          message: maidEnquiryMessage.trim(),
          maidReferenceCode: maid.referenceCode,
        }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(result.error || "Could not send your enquiry");
      setMaidEnquirySubmitted(true);
      toast.success("Your enquiry was sent directly to the agency");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send your enquiry");
    } finally {
      setIsSubmittingMaidEnquiry(false);
    }
  };

  const shareMaidProfile = async (channel: "whatsapp" | "telegram" | "facebook" | "email" | "copy") => {
    const profileUrl = `${window.location.origin}/maids/${encodeURIComponent(maid?.referenceCode || refCode || "")}`;
    const message = `View ${maid?.fullName || "this maid profile"}: ${profileUrl}`;
    if (channel === "copy") {
      try {
        await navigator.clipboard.writeText(profileUrl);
        toast.success("Maid profile link copied");
      } catch {
        toast.error("Could not copy the profile link");
      }
      return;
    }
    const target = channel === "whatsapp"
      ? `https://wa.me/?text=${encodeURIComponent(message)}`
      : channel === "telegram"
        ? `https://t.me/share/url?url=${encodeURIComponent(profileUrl)}&text=${encodeURIComponent(`View ${maid?.fullName || "this maid profile"}`)}`
        : channel === "facebook"
          ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(profileUrl)}`
          : `mailto:?subject=${encodeURIComponent(`Maid profile: ${maid?.fullName || ""}`)}&body=${encodeURIComponent(message)}`;
    window.open(target, "_blank", "noopener,noreferrer");
  };

  const handleOpenProfilePhoto = async (photoIndex: number) => {
    if (!maid || !clientToken) return;
    try {
      const photoUrl = await loadAuthenticatedMaidPhoto(
        maid.referenceCode,
        maid.agencyId,
        clientToken,
        refreshClientToken,
        photoIndex,
        "profile",
      );
      setLightboxPhoto(photoUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open this maid photo");
    }
  };

  const employment = useMemo(() => (maid && Array.isArray(maid.employmentHistory) ? maid.employmentHistory : []), [maid]);

  const photos = useMemo(() => {
    if (!maid) return [] as string[];
    const originals = Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0
      ? maid.photoDataUrls
      : maid.photoDataUrl ? [maid.photoDataUrl] : [];
    return originals.map((photo, index) => index === 0 ? getPortraitPhoto(maid) : photo);
  }, [maid]);

  useEffect(() => {
    if (!maid || !isLoggedIn || !clientToken || photos.length === 0) {
      setAuthenticatedPhotoUrls([]);
      setAuthenticatedPhotosLoading(false);
      return;
    }

    let active = true;
    setAuthenticatedPhotoUrls([]);
    setAuthenticatedPhotosLoading(true);
    void Promise.allSettled(photos.map((_, photoIndex) =>
      loadAuthenticatedMaidPhoto(
        maid.referenceCode,
        maid.agencyId,
        clientToken,
        refreshClientToken,
        photoIndex,
        "profile",
      ).then((url) => {
        if (active) {
          setAuthenticatedPhotoUrls((current) => {
            const next = [...current];
            next[photoIndex] = url;
            return next;
          });
        }
      })
    )).finally(() => { if (active) setAuthenticatedPhotosLoading(false); });

    return () => { active = false; };
  }, [clientToken, isLoggedIn, maid?.agencyId, maid?.referenceCode, maid?.updatedAt, photos]);

  const displayPhotos = photos.map((photo, index) =>
    isLoggedIn ? authenticatedPhotoUrls[index] || photo : photo,
  );

  const otherLanguages = useMemo(() => {
    const allowedKeys = new Set<string>(fixedLanguageKeyMap.flatMap((item) => item.keys).map(String));
    return Object.entries(maid?.languageSkills || {})
      .map(([language, level]) => [language, String(level || "")] as const)
      .filter(([language, level]) => !allowedKeys.has(language) && level.trim());
  }, [maid?.languageSkills]);

  if (isLoading) {
    return (
      <div className="client-page-theme min-h-screen bg-slate-100">
        {!embedded && (isLoggedIn ? <ClientPortalNavbar /> : <PublicSiteNavbar />)}
        <div className="mx-auto w-full max-w-[1480px] px-3 py-3 sm:px-5 lg:px-6" aria-busy="true" aria-label="Maid profile">
          <div className="sticky top-20 z-30 mb-2 w-fit">
            <Link to={allMaidsPath} className="inline-flex items-center gap-2 rounded-full bg-sky-600 px-4 py-2.5 text-base font-semibold text-white shadow-md">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-sky-600"><ArrowLeft className="h-4 w-4" /></span>Back to maid list
            </Link>
          </div>
          <div className="animate-pulse space-y-4">
            <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
              <section className="grid gap-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:grid-cols-[300px_minmax(0,1fr)] sm:p-6">
                <div className="space-y-3">
                  <div className="aspect-[3/5] rounded-xl bg-slate-200" />
                  <div className="h-11 rounded-full bg-slate-200" />
                  <div className="h-11 rounded-full bg-slate-200" />
                </div>
                <div className="space-y-4">
                  <div className="h-6 w-48 rounded-full bg-slate-200" />
                  <div className="h-12 w-3/4 rounded-lg bg-slate-200" />
                  <div className="h-4 w-1/2 rounded bg-slate-200" />
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 10 }, (_, index) => <div key={index} className="h-20 rounded-xl bg-slate-100" />)}
                  </div>
                </div>
              </section>
              <aside className="space-y-4 rounded-2xl border border-orange-100 border-t-4 border-t-orange-300 bg-white p-5 shadow-sm sm:p-6">
                <div className="h-7 w-3/4 rounded bg-slate-200" />
                {Array.from({ length: 4 }, (_, index) => <div key={index} className="space-y-2"><div className="h-4 w-20 rounded bg-slate-200" /><div className="h-12 rounded-xl bg-slate-100" /></div>)}
                <div className="h-12 rounded-full bg-orange-200" />
              </aside>
            </div>
            {Array.from({ length: 3 }, (_, index) => <div key={index} className="h-40 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"><div className="h-full rounded-xl bg-slate-100" /></div>)}
          </div>
        </div>
      </div>
    );
  }

  if (!maid) {
    return (
      <div className="client-page-theme min-h-screen bg-card">
        {!embedded && (isLoggedIn ? <ClientPortalNavbar /> : <PublicSiteNavbar />)}
        <div className="page-container">
          <div className="mb-3">
            <Link to={allMaidsPath} className="group inline-flex items-center gap-1 text-base text-primary hover:text-primary/80 transition-colors">
              <ArrowLeft className="h-3 w-3 transition-transform group-hover:-translate-x-0.5" /> Back to all maids
            </Link>
          </div>
          <div className="content-card p-10 text-center">
            <p className="text-base font-semibold text-black">Profile Not Available</p>
            <p className="mt-1 text-base text-black">This maid profile is not currently available for public viewing.</p>
          </div>
        </div>
      </div>
    );
  }

  // ── Data prep ────────────────────────────────────────────────────────────
  const introduction      = maid.introduction as Record<string, unknown>;
  const skillsPreferences = maid.skillsPreferences as Record<string, unknown>;
  const fdwIntake = (skillsPreferences?.fdwIntake as Record<string, unknown>) || {};
  const otherInformation  = (skillsPreferences?.otherInformation as Record<string, boolean>) || {};
  const workAreaNotes     = (skillsPreferences?.workAreaNotes as Record<string, string>) || {};

  const workAreasOrder = ["Care of infants/children", "Care of elderly", "Care of disabled", "General housework", "Cooking", "Language abilities (spoken)", "Other skills, if any"] as const;
  type WorkAreaConfig = { willing?: boolean; experience?: boolean; evaluation?: string; yearsOfExperience?: string; rating?: number | null; note?: string };
  const normalizeWorkAreaKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
  const areaAliases: Record<(typeof workAreasOrder)[number], string[]> = {
    "Care of infants/children": ["Care of infants/children", "Care of infants", "Baby Care", "Infant Care", "Child Care", "Childcare", "Care of young children"],
    "Care of elderly": ["Care of elderly", "Elderly Care", "Elder Care"],
    "Care of disabled": ["Care of disabled", "Disabled Care", "Disability Care"],
    "General housework": ["General housework", "Housework", "Housekeeping", "General housekeeping"],
    Cooking: ["Cooking", "Cook"],
    "Language abilities (spoken)": ["Language abilities (spoken)", "Language Skill", "Language abilities", "Languages"],
    "Other skills, if any": ["Other skills, if any", "Other Skill", "Other skills"],
  };
  const maidSkills = (maid as MaidProfile & { skills?: unknown }).skills;
  const workAreaEntries: Array<[string, Record<string, unknown>]> = Array.isArray(maid.workAreas)
    ? (maid.workAreas as unknown[]).flatMap((value) => {
      if (!value || typeof value !== "object") return [];
      const item = value as Record<string, unknown>;
      const area = String(item.area ?? item.name ?? item.label ?? "").trim();
      return area ? [[area, item] as [string, Record<string, unknown>]] : [];
    })
    : Object.entries(maid.workAreas || {}).flatMap(([area, value]) =>
      value && typeof value === "object" ? [[area, value as Record<string, unknown>]] : [],
    );
  const legacySkillEntries: Array<[string, Record<string, unknown>]> = Array.isArray(maidSkills)
    ? maidSkills.flatMap((value) => {
      if (!value || typeof value !== "object") return [];
      const item = value as Record<string, unknown>;
      const area = String(item.area ?? item.name ?? item.label ?? "").trim();
      return area ? [[area, item] as [string, Record<string, unknown>]] : [];
    })
    : [];
  const skillSourceEntries = workAreaEntries.length > 0 ? workAreaEntries : legacySkillEntries;
  const toFlag = (value: unknown) => value === true || value === 1 || ["yes", "true", "1", "willing", "experienced"].includes(String(value ?? "").trim().toLowerCase());
  const normalizeWorkAreaConfig = (value: Record<string, unknown>): WorkAreaConfig => {
    const ratingValue = Number(value.rating);
    const rating = Number.isFinite(ratingValue) && ratingValue >= 0 && ratingValue <= 5 ? ratingValue : null;
    const note = String(value.note ?? value.subNote ?? "").trim();
    const rawEvaluation = String(value.evaluation ?? "").trim();
    const evaluation = rawEvaluation || (rating !== null ? `${rating}/5${note ? ` - ${note}` : ""}` : note);
    return {
      willing: toFlag(value.willing ?? value.isWilling ?? value.willingToWork),
      experience: toFlag(value.experience ?? value.experienced ?? value.hasExperience),
      evaluation,
      yearsOfExperience: String(value.yearsOfExperience ?? value.years ?? "").trim(),
      rating,
      note,
    };
  };
  const normalizedEntries = skillSourceEntries.map(([area, value]) => ({
    key: normalizeWorkAreaKey(area),
    label: area,
    config: normalizeWorkAreaConfig(value),
  }));
  const orderedWorkAreas: Array<[string, WorkAreaConfig]> = workAreasOrder.flatMap((area) => {
    const aliases = new Set(areaAliases[area].map(normalizeWorkAreaKey));
    const entry = normalizedEntries.find(({ key }) => [...aliases].some((alias) => key === alias || key.startsWith(alias)));
    return entry ? [[area, entry.config]] : [];
  });

  const fixedLanguages = fixedLanguageKeyMap
    .map((item) => {
      const level = item.keys.map((key) => (maid.languageSkills || {})[key]).find((val) => String(val || "").trim());
      const normalizedLevel = String(level ?? "").trim().toLowerCase();
      if (!normalizedLevel || normalizedLevel === "zero" || normalizedLevel === "0" || normalizedLevel === "poor") return null;
      return [item.label, String(level)] as const;
    })
    .filter(Boolean) as Array<[string, string]>;

  const passportOrTwoByTwoPhoto = displayPhotos[0] ?? "";
  const fullBodyPhoto           = displayPhotos[1] ?? "";
  const extraPhotos             = displayPhotos.slice(2);
  const mainProfilePhoto        = fullBodyPhoto || passportOrTwoByTwoPhoto;
  const alternateProfilePhotos  = extraPhotos.filter((photo) => Boolean(photo));
  const youtubeEmbedUrl         = getYouTubeEmbedUrl(maid.videoDataUrl);
  const hasVideoIntroduction    = Boolean(youtubeEmbedUrl || maid.videoDataUrl);

  const agencyName          = company?.company_name || company?.short_name || String(agencyContact?.companyName || "Agency");
  const agencyPhone         = company?.contact_phone || String(agencyContact?.phone || "");
  const agencyWhatsApp      = "6580730757";
  const openWhatsAppInterview = () => {
    const interviewPreference = whatsAppInterviewDate
      ? `Preferred interview: ${whatsAppInterviewDate}${whatsAppInterviewTime !== "Any time" ? ` at ${whatsAppInterviewTime}` : " (any time)"}.`
      : "Preferred interview: flexible (date not selected).";
    const message = `Hi, I'm interested in ${maid.fullName} (ref ${maid.referenceCode}). I would like to know more. ${interviewPreference}`;
    window.open(`https://wa.me/${agencyWhatsApp}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
    setIsWhatsAppInterviewOpen(false);
  };
  const agencyContactPerson = company?.contact_person || String(agencyContact?.contactPerson || "");
  const publicIntro         = getPublicIntro(maid);
  const maidAge             = getMaidAge(maid);
  const rawMaidFields = maid as MaidProfile & Record<string, unknown>;
  const firstAvailableText = (...values: unknown[]) => {
    for (const value of values) {
      const text = String(value ?? "").trim();
      if (text && !["undefined", "null", "n/a", "na", "—", "-"].includes(text.toLowerCase())) return text;
    }
    return "";
  };
  const firstMaidField = (records: Array<Record<string, unknown> | null | undefined>, aliases: string[]) => {
    const keys = new Set(aliases.map((key) => key.toLowerCase().replace(/[^a-z0-9]/g, "")));
    for (const record of records) {
      if (!record) continue;
      for (const [key, rawValue] of Object.entries(record)) {
        if (!keys.has(key.toLowerCase().replace(/[^a-z0-9]/g, ""))) continue;
        const value = firstAvailableText(rawValue);
        if (value) return value;
      }
    }
    return "";
  };
  // Match the agency profile's canonical field first. Older imported records
  // may still keep the date in the introduction or agency contact payload.
  const rawDateOfBirth = firstAvailableText(maid.dateOfBirth) || firstMaidField(
    [rawMaidFields, introduction, agencyContact],
    ["dateOfBirth", "date_of_birth", "dob", "birthDate", "birth_date", "Date of Birth", "Date of Birth *"],
  );
  const normalizeDateOfBirth = (value: string) => {
    const trimmed = value.trim();
    const dayFirst = trimmed.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
    if (dayFirst) {
      const [, day, month, year] = dayFirst;
      const parsedDay = Number(day);
      const parsedMonth = Number(month);
      const parsedYear = Number(year);
      const date = new Date(parsedYear, parsedMonth - 1, parsedDay);
      if (date.getFullYear() === parsedYear && date.getMonth() === parsedMonth - 1 && date.getDate() === parsedDay) {
        return `${String(parsedYear).padStart(4, "0")}-${String(parsedMonth).padStart(2, "0")}-${String(parsedDay).padStart(2, "0")}`;
      }
    }
    return trimmed;
  };
  const dateOfBirthDisplay  = formatDate(rawDateOfBirth ? normalizeDateOfBirth(rawDateOfBirth) : "");
  const placeOfBirthDisplay = firstMaidField([rawMaidFields, introduction, skillsPreferences, agencyContact], ["placeOfBirth", "place_of_birth", "Place of Birth"]);
  // Match the agency edit form's legacy defaults when older records do not
  // contain these fields yet (siblings defaults to 0 and monthly off-days to 2).
  const displaySiblingCount = firstMaidField([rawMaidFields, introduction, agencyContact, skillsPreferences], ["numberOfSiblings", "number_of_siblings", "siblings", "siblingCount", "Number of Siblings"]) || "0";
  const siblingBreakdown = [
    fdwIntake.numberOfBrothers !== undefined && fdwIntake.numberOfBrothers !== "" ? `${fdwIntake.numberOfBrothers} brothers` : "",
    fdwIntake.numberOfSisters !== undefined && fdwIntake.numberOfSisters !== "" ? `${fdwIntake.numberOfSisters} sisters` : "",
  ].filter(Boolean).join(", ");
  const displaySiblings = siblingBreakdown ? `${displaySiblingCount} (${siblingBreakdown})` : displaySiblingCount;
  const additionalFdwRows = ([
    ["Rank in the family", String(fdwIntake.familyBirthOrder ?? "").trim()],
    ["Can work in a landed house?", String(fdwIntake.canWorkInLandedHouse ?? "").trim()],
    ["Can work for an Indian family?", String(fdwIntake.canWorkForIndianFamily ?? "").trim()],
    ["Can work for a vegetarian family?", String(fdwIntake.canWorkForVegetarianFamily ?? "").trim()],
    ["Willing to work for a two-year contract?", String(fdwIntake.willingTwoYearContract ?? "").trim()],
    ["Children's ages when joining a Singapore household", String(fdwIntake.sgExperienceChildrenAgesAtJoining ?? "").trim()],
    ["Singapore household background", String(fdwIntake.sgExperienceFamilyType ?? "").trim()],
    ["Singapore household food preference", String(fdwIntake.sgExperienceFoodType ?? "").trim()],
  ] satisfies Array<[string, string]>).filter(([, value]) => value.length > 0);
  const offDaysRaw = firstMaidField([skillsPreferences, introduction, agencyContact, rawMaidFields], [
    "offDaysPerMonth", "off_days_per_month", "restDaysPerMonth", "restDayPreference", "offDays", "restDays", "Number of off-days per month", "Rest Days per Month",
  ]) || "2";
  const offDaysDisplay      = offDaysRaw
    ? /^\d+(?:\.\d+)?$/.test(offDaysRaw) ? `${offDaysRaw} per month` : offDaysRaw
    : "—";
  const interviewRequestHref = isLoggedIn
    ? `/client/support-chat?type=agency&agencyId=${encodeURIComponent(String(maid.agencyId ?? 1))}&agencyName=${encodeURIComponent(maid.agencyName || agencyName || "Agency")}&maidRef=${encodeURIComponent(maid.referenceCode)}&maidName=${encodeURIComponent(maid.fullName)}&intent=interview`
    : "/employer-login";

  // Only show skills with a real, positive star rating.
  const filteredWorkAreas = orderedWorkAreas.filter(([, config]) => {
    const ev = String(config.evaluation || "").trim();
    const rating = Number(ev.match(/^(\d+)\s*\/\s*5/)?.[1] || 0);
    return Number.isFinite(rating) && rating > 0;
  });

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="client-page-theme public-maid-profile min-h-screen bg-slate-100">
      {!embedded && (isLoggedIn ? <ClientPortalNavbar /> : <PublicSiteNavbar />)}

      {/* Lightbox */}
      {lightboxPhoto && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm" onClick={() => setLightboxPhoto(null)}>
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <img src={lightboxPhoto} alt="Full size" className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain" />
            <PhotoWatermark />
            <button type="button" aria-label="Close" className="absolute -top-3 -right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black text-base font-bold shadow" onClick={() => setLightboxPhoto(null)}>✕</button>
          </div>
        </div>
      )}

      {/* Tell Friend Modal */}
      {isTellFriendOpen && (
        <TellFriendModal
          maid={maid}
          agencyName={agencyName}
          agencyPhone={agencyPhone}
          agencyContactPerson={agencyContactPerson}
          onClose={() => setIsTellFriendOpen(false)}
        />
      )}

      <Dialog open={isBioDataModalOpen} onOpenChange={(open) => { if (!open) closeBioDataModal(); }}>
        <DialogContent className="max-w-[435px] rounded-[18px] border-0 bg-white p-6 text-black shadow-2xl sm:p-7">
          {isDownloadingBioData ? (
            <div className="flex min-h-[145px] flex-col items-center justify-center text-center">
              <LoaderCircle className="mb-4 h-11 w-11 animate-spin text-sky-600" strokeWidth={2.5} />
              <DialogTitle className="text-base font-bold text-slate-900">Preparing her bio-data PDF...</DialogTitle>
              <DialogDescription className="mt-2 text-sm text-slate-600">This takes a few seconds.</DialogDescription>
            </div>
          ) : (
            <div className="space-y-0">
              <DialogHeader className="mb-5 text-center">
                <DialogTitle className="px-4 text-lg font-bold leading-7 text-slate-900">{maid?.fullName}&apos;s bio-data is ready</DialogTitle>
                <DialogDescription className="sr-only">Open her bio-data PDF or send a message to the agency.</DialogDescription>
              </DialogHeader>
              {preparedBioDataUrl && (
                <a href={preparedBioDataUrl} target="_blank" rel="noreferrer" className="mx-auto flex h-13 w-fit items-center justify-center gap-2 rounded-full bg-sky-600 px-7 py-3 text-base font-bold text-white shadow-sm transition hover:bg-sky-700">
                  <ExternalLink className="h-4 w-4" /> Open bio-data (PDF)
                </a>
              )}
              <div className="my-5 border-t border-slate-200" />
              <label htmlFor="bio-data-agency-message" className="block text-sm font-bold text-slate-900">Message {agencyName} about her</label>
              <textarea
                id="bio-data-agency-message"
                value={bioDataMessage}
                onChange={(event) => setBioDataMessage(event.target.value)}
                disabled={bioDataMessageSent}
                rows={3}
                className="mt-2 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm leading-6 text-slate-900 outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-50"
              />
              <button type="button" onClick={() => void handleSendBioDataMessage()} disabled={isSendingBioDataMessage || bioDataMessageSent || !bioDataMessage.trim()} className="mt-2 inline-flex h-11 items-center justify-center rounded-full bg-orange-500 px-6 text-sm font-bold text-white shadow-md shadow-orange-100 transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">
                {isSendingBioDataMessage ? "Sending…" : bioDataMessageSent ? "Message sent" : "Send message"}
              </button>
              <p className="mt-2 text-sm leading-5 text-slate-600">
                {bioDataMessageSent ? "The agency's reply will appear in your " : "The agency has been notified in your "}
                <Link to={`/client/support-chat?type=agency&agencyId=${encodeURIComponent(String(maid?.agencyId ?? 1))}&agencyName=${encodeURIComponent(maid?.agencyName || agencyName || "Agency")}`} className="font-semibold text-sky-700 underline">Messages</Link>.
              </p>
              <button type="button" onClick={closeBioDataModal} className="mt-5 block w-full text-center text-sm font-medium text-slate-600 hover:text-slate-900">Close</button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <div className="mx-auto w-full max-w-[1480px] px-3 py-3 text-black sm:px-5 lg:px-6">
        <div className="sticky top-20 z-30 mb-2 w-fit">
          <Link
            to={allMaidsPath}
            className="group inline-flex items-center gap-2 rounded-full bg-sky-600 px-5 py-3 text-base font-semibold text-white shadow-lg shadow-sky-200 transition hover:bg-sky-700"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-sky-600"><ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" /></span>
            <span>Back to maid list</span>
          </Link>
        </div>

        <div className="animate-fade-in-up space-y-5">
          <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
            <section className="grid min-w-0 items-start gap-5 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm md:grid-cols-[300px_minmax(0,1fr)] sm:p-6">
                <div className="min-w-0">
                  <button type="button" disabled={!mainProfilePhoto || !isLoggedIn} onClick={() => void handleOpenProfilePhoto(fullBodyPhoto ? 1 : 0)} className={`group relative block aspect-[3/5] w-full overflow-hidden rounded-xl bg-slate-100 ${!isLoggedIn ? "blur-sm" : ""}`} aria-label="Open maid full-body photo">
                    {mainProfilePhoto ? <><img src={mainProfilePhoto} alt={`${maid.fullName} full-body photo`} className="h-full w-full object-contain" /><PhotoWatermark /></> : <span className="flex h-full items-center justify-center text-base text-black">{authenticatedPhotosLoading ? "Loading photo…" : "Photo unavailable"}</span>}
                    {mainProfilePhoto && isLoggedIn && <span className="absolute inset-x-0 bottom-0 bg-slate-950/55 py-2 text-center text-base font-semibold text-white opacity-0 transition group-hover:opacity-100">View full-body photo</span>}
                  </button>
                  {alternateProfilePhotos.length > 0 && <div className="mt-3 flex gap-2 overflow-x-auto">{alternateProfilePhotos.map((photo, index) => <button key={`${photo}-${index}`} type="button" disabled={!isLoggedIn} onClick={() => void handleOpenProfilePhoto(index + 2)} className="h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white"><img src={photo} alt={`${maid.fullName} alternate photo ${index + 1}`} className="h-full w-full object-cover" /></button>)}</div>}
                  {!isLoggedIn && <p className="mt-3 text-center text-base text-black">Sign in to view full photos and biodata.</p>}
                  <div className="mt-3 grid gap-2">
                    {isLoggedIn ? <Button type="button" disabled={isDownloadingBioData} onClick={() => void handleDownloadBioData()} className="h-12 rounded-full bg-sky-600 font-semibold text-white shadow-md shadow-sky-100 hover:bg-sky-700"><Download className="mr-2 h-4 w-4" />{isDownloadingBioData ? "Preparing PDF…" : "Download bio-data (PDF)"}</Button> : <Button asChild className="h-12 rounded-full bg-sky-600"><Link to="/employer-login"><Download className="mr-2 h-4 w-4" />Download bio-data (PDF)</Link></Button>}
                    <Button asChild className="h-12 rounded-full bg-orange-500 font-semibold text-white hover:bg-orange-600"><Link to={interviewRequestHref}><CalendarDays className="mr-2 h-4 w-4" />Request interview</Link></Button>
                    <Button type="button" variant="outline" onClick={() => handleToggleShortlist()} className="h-12 rounded-full border-slate-200 font-semibold text-black"><Heart className={`mr-2 h-4 w-4 ${isShortlisted ? "fill-rose-500 text-rose-500" : ""}`} />{isShortlisted ? "Shortlisted" : "Shortlist"}</Button>
                    <div className="rounded-2xl border border-sky-100 bg-sky-50/80 p-3.5">
                      <p className="text-base font-bold uppercase tracking-wide text-slate-600">Share this maid</p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <button type="button" aria-label="Share on WhatsApp" title="WhatsApp" onClick={() => void shareMaidProfile("whatsapp")} className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-white shadow-md transition hover:scale-105 hover:bg-emerald-600"><MessageCircle className="h-5 w-5" /></button>
                        <button type="button" aria-label="Share on Telegram" title="Telegram" onClick={() => void shareMaidProfile("telegram")} className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-500 text-white shadow-md transition hover:scale-105 hover:bg-sky-600"><Send className="h-5 w-5" /></button>
                        <button type="button" aria-label="Share on Facebook" title="Facebook" onClick={() => void shareMaidProfile("facebook")} className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white shadow-md transition hover:scale-105 hover:bg-blue-700"><Facebook className="h-5 w-5" /></button>
                        <button type="button" aria-label="Share by email" title="Email" onClick={() => void shareMaidProfile("email")} className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-600 text-white shadow-md transition hover:scale-105 hover:bg-slate-700"><Mail className="h-5 w-5" /></button>
                        <button type="button" aria-label="Copy maid profile link" title="Copy link" onClick={() => void shareMaidProfile("copy")} className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-600 text-white shadow-md transition hover:scale-105 hover:bg-slate-700"><Link2 className="h-5 w-5" /></button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-w-0 py-1">
                  <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-sky-600 px-3 py-1 text-base font-semibold text-white">{maid.type || "Maid profile"}</span>
                    {maid.nationality && <span className="rounded-full bg-sky-50 px-3 py-1 text-base font-semibold text-sky-700">{withMaidSuffix(maid.nationality)}</span>}
                    <span className={`rounded-full px-3 py-1 text-base font-semibold ${(maid.status || "available").toLowerCase() === "available" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-700"}`}>{(maid.status || "Available").replace(/_/g, " ")}</span>
                  </div>
                  <h1 className="mt-3 text-3xl font-bold tracking-tight text-black sm:text-4xl lg:text-5xl">{maid.fullName || "Maid profile"}</h1>
              <p className="mt-1 text-base text-black">Ref. {maid.referenceCode}<span className="mx-1.5">·</span>Updated {formatDate(maid.updatedAt)}</p>
                  <div className={`mt-5 grid grid-cols-1 gap-2.5 text-black sm:grid-cols-2 lg:grid-cols-3 ${!isLoggedIn ? "select-none blur-sm" : ""}`}>
                    <ProfileFact label="Type" value={maid.type || "—"} />
                    <ProfileFact label="Nationality" value={maid.nationality ? withMaidSuffix(maid.nationality) : "—"} />
                    <ProfileFact label="Age" value={maidAge !== null ? `${maidAge} yrs` : "—"} />
                    <ProfileFact label="Religion" value={maid.religion || "—"} />
                    <ProfileFact label="Marital status" value={maid.maritalStatus || "—"} />
                    <ProfileFact label="Education" value={maid.educationLevel || "—"} />
                    <ProfileFact label="Expected salary" value={String(introduction?.expectedSalary || "On enquiry")} highlight />
                    <div className="min-w-0 rounded-xl bg-slate-100 px-3.5 py-3 sm:col-span-2 lg:col-span-3">
                      <p className="text-base font-bold text-black">Languages:</p>
                      <div className="mt-1 space-y-1">
                        {fixedLanguages.length > 0
                          ? fixedLanguages.map(([language, level]) => (
                            <p key={language} className="break-words text-base text-black"><span className="font-bold">{language}:</span> {level}</p>
                          ))
                          : <p className="text-base text-black">Not listed</p>}
                      </div>
                    </div>
                    <ProfileFact label="Date of birth" value={dateOfBirthDisplay === "N/A" ? "—" : dateOfBirthDisplay} />
                    <ProfileFact label="Place of birth" value={placeOfBirthDisplay ? placeOfBirthDisplay.toUpperCase() : "—"} />
                    <ProfileFact label="Height & weight" value={`${Number(maid.height) > 0 ? `${maid.height} cm` : "—"} · ${Number(maid.weight) > 0 ? `${maid.weight} kg` : "—"}`} />
                    <ProfileFact label="Children" value={String(maid.numberOfChildren ?? "—")} />
                    <ProfileFact label="Siblings (total)" value={displaySiblings} />
                    <ProfileFact label="Off-days" value={offDaysDisplay} />
                  </div>
                  {!isLoggedIn && <div className="mt-4 rounded-xl border border-sky-100 bg-sky-50 p-4 text-base text-sky-900">Sign in as an employer to view the full profile and contact options. <Link to="/employer-login" className="font-semibold underline">Employer login</Link></div>}
                </div>
            </section>

            <aside className="rounded-2xl border border-orange-100 border-t-4 border-t-orange-500 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="flex items-center gap-3 text-xl font-bold text-black"><MessageCircle className="h-5 w-5 text-orange-500" />Ask about {maid.fullName}</h2>
              <p className="mt-4 text-base leading-6 text-black">Your enquiry will be linked to this maid profile.</p>
              <form className="mt-5 space-y-4" onSubmit={(event) => void handleSubmitMaidEnquiry(event)}>
                <label className="block text-base font-bold text-black">Your name:
                  <input required maxLength={200} value={maidEnquiryName} onChange={(event) => setMaidEnquiryName(event.target.value)} readOnly={!isLoggedIn} placeholder="Sign in to contact the agency" className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-base font-normal text-black outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 read-only:bg-slate-50" />
                </label>
                <label className="block text-base font-bold text-black">Phone:
                  <input required maxLength={50} type="tel" value={maidEnquiryPhone} onChange={(event) => setMaidEnquiryPhone(event.target.value)} readOnly={!isLoggedIn} placeholder="Add a phone number to your employer account" className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-base font-normal text-black outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 read-only:bg-slate-50" />
                </label>
                <label className="block text-base font-bold text-black">Email:
                  <input required maxLength={200} type="email" value={maidEnquiryEmail} onChange={(event) => setMaidEnquiryEmail(event.target.value)} readOnly={!isLoggedIn} placeholder="Employer account email" className="mt-2 h-12 w-full rounded-xl border border-slate-200 px-4 text-base font-normal text-black outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 read-only:bg-slate-50" />
                </label>
                <label className="block text-base font-bold text-black">Message:
                  <textarea required maxLength={5000} rows={4} value={maidEnquiryMessage} onChange={(event) => setMaidEnquiryMessage(event.target.value)} readOnly={!isLoggedIn} className="mt-2 min-h-28 w-full resize-y rounded-xl border border-slate-200 px-4 py-3 text-base font-normal leading-6 text-black outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 read-only:bg-slate-50" />
                </label>
                {!isLoggedIn && <p className="text-sm text-black">Please sign in as an employer to send this enquiry.</p>}
                {maidEnquirySubmitted && <p role="status" className="text-sm font-semibold text-emerald-700">Enquiry sent. The agency will see it in the Enquiries inbox.</p>}
                <Button type="submit" disabled={isSubmittingMaidEnquiry || maidEnquirySubmitted} className="h-12 w-full rounded-full bg-orange-500 font-semibold text-white shadow-md shadow-orange-100 hover:bg-orange-600 disabled:opacity-60">{isSubmittingMaidEnquiry ? "Sending…" : maidEnquirySubmitted ? "Enquiry sent" : "Send enquiry"}</Button>
                {agencyWhatsApp && <Button type="button" onClick={() => setIsWhatsAppInterviewOpen(true)} className="h-12 w-full rounded-full bg-emerald-600 font-semibold text-white shadow-md shadow-emerald-100 hover:bg-emerald-700"><svg aria-hidden="true" className="mr-2 h-5 w-5" viewBox="0 0 24 24" fill="currentColor"><path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.6 5.95L.06 24l6.3-1.65a11.9 11.9 0 0 0 5.69 1.45h.01c6.55 0 11.89-5.34 11.89-11.9a11.82 11.82 0 0 0-3.43-8.42ZM12.06 21.8h-.01a9.9 9.9 0 0 1-5.04-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.88 9.88 0 0 1-1.51-5.27c0-5.46 4.44-9.9 9.9-9.9a9.83 9.83 0 0 1 7 2.9 9.84 9.84 0 0 1 2.89 7c0 5.46-4.44 9.9-9.89 9.9Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.62-.91-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.06 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.7.63.71.23 1.36.19 1.87.12.57-.09 1.76-.72 2.01-1.42.25-.69.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" /></svg>WhatsApp the agency</Button>}
              </form>
              <Dialog open={isWhatsAppInterviewOpen} onOpenChange={setIsWhatsAppInterviewOpen}>
                <DialogContent className="max-w-md rounded-xl">
                  <DialogHeader>
                    <DialogTitle>WhatsApp interview request</DialogTitle>
                    <DialogDescription>Choose an optional preferred interview date and time. WhatsApp will open with your request ready to send.</DialogDescription>
                  </DialogHeader>
                  <div className="grid grid-cols-[1fr_1fr] gap-3 py-2">
                    <label className="text-sm font-medium text-slate-700">Preferred interview date (optional)
                      <input type="date" value={whatsAppInterviewDate} onChange={(event) => setWhatsAppInterviewDate(event.target.value)} className="mt-1 h-10 w-full rounded-md border border-slate-300 px-2 text-sm" />
                    </label>
                    <label className="text-sm font-medium text-slate-700">Time
                      <select value={whatsAppInterviewTime} onChange={(event) => setWhatsAppInterviewTime(event.target.value)} className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-2 text-sm">
                        <option>Any time</option><option>Morning</option><option>Afternoon</option><option>Evening</option>
                      </select>
                    </label>
                  </div>
                  <Button type="button" onClick={openWhatsAppInterview} className="h-11 w-full rounded-lg bg-emerald-600 font-semibold text-white hover:bg-emerald-700"><MessageCircle className="mr-2 h-4 w-4" />Continue to WhatsApp</Button>
                </DialogContent>
              </Dialog>
              {hasVideoIntroduction && <div className="relative mt-5 aspect-video overflow-hidden rounded-xl bg-slate-100">{youtubeEmbedUrl ? <iframe className="absolute inset-0 h-full w-full" src={youtubeEmbedUrl} title="Maid video introduction" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen /> : maid.videoDataUrl ? <video controls className="absolute inset-0 h-full w-full object-cover" src={maid.videoDataUrl} /> : null}</div>}
            </aside>
          </div>

          {/* ── Action toolbar ── */}
          <div className="hidden">
            <Link to="/client/maids/search" className="rounded px-2.5 py-1 text-base font-semibold text-black hover:bg-gray-100 transition-colors">All Maids</Link>
            <span className="mx-1 text-gray-300 select-none">|</span>

            <button
              onClick={() => handleToggleShortlist()}
              className={`flex items-center gap-1 rounded px-2.5 py-1 text-base font-semibold transition-colors hover:bg-gray-100 ${isShortlisted ? "text-rose-500" : "text-black"}`}
            >
              <Heart className={`h-3.5 w-3.5 ${isShortlisted ? "fill-rose-500" : ""}`} />
              {isShortlisted ? "Shortlisted" : "Shortlist"}
            </button>

            <button
              onClick={() => setIsTellFriendOpen(true)}
              className="flex items-center gap-1 rounded px-2.5 py-1 text-base font-semibold text-black hover:bg-gray-100 transition-colors"
            >
              <Share2 className="h-3.5 w-3.5" /> Tell Friend
            </button>

            <button
              onClick={() => setIsShortlistOpen(true)}
              className="flex items-center gap-1 rounded px-2.5 py-1 text-base font-semibold text-black hover:bg-gray-100 transition-colors"
            >
              <Eye className="h-3.5 w-3.5" /> My Shortlist ({shortlistRefs.length})
            </button>

            <span className="mx-1 text-gray-300 select-none">|</span>

            <Link
              to={
                isLoggedIn
                  ? `/client/support-chat?type=agency&agencyId=${encodeURIComponent(String(maid.agencyId ?? 1))}&agencyName=${encodeURIComponent(maid.agencyName || agencyName)}&maidRef=${encodeURIComponent(maid.referenceCode)}&maidName=${encodeURIComponent(maid.fullName)}`
                  : "/employer-login"
              }
              className="flex items-center gap-1 rounded px-2.5 py-1 text-base font-semibold text-black hover:bg-gray-100 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" /> Contact Agency
            </Link>
          </div>

          {/* Login prompt */}
          {!isLoggedIn && (
            <div className="hidden">
              <p className="text-base text-black font-medium">Photos and detailed biodata are blurred until employer login.</p>
              <div className="mt-3">
                <Button asChild><Link to="/employer-login">Employer Login</Link></Button>
              </div>
            </div>
          )}

          {/* ── Top grid: video / agency / photos ── */}
          <div className="hidden">

            {/* Video */}
            {hasVideoIntroduction && <div className={`relative aspect-video min-h-[140px] overflow-hidden rounded-xl border border-slate-200 bg-gray-50 shadow-sm ${!isLoggedIn ? "blur-md" : ""}`}>
              {youtubeEmbedUrl ? (
                <iframe className="absolute inset-0 h-full w-full" src={youtubeEmbedUrl} title="YouTube video"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
              ) : maid.videoDataUrl ? (
                <video controls className="absolute inset-0 h-full w-full object-cover" src={maid.videoDataUrl} />
              ) : null}
            </div>}

            {/* Agency card */}
            <div className="h-full rounded-xl border border-slate-200 bg-gray-50 p-4 shadow-sm space-y-1 text-base">
              <p className="text-base font-bold uppercase tracking-widest text-black mb-2">Agency</p>
              <p className="font-bold text-black text-base leading-snug">{agencyName}</p>
              <p className="text-black">Lic. No.: {company?.license_no || String(agencyContact?.licenseNo || "N/A")}</p>
              <p className="text-base text-black">
                Please call: <span className="font-bold">{String(agencyContact.contactPerson || "Bala/Ricky")}</span>
              </p>
              <p className="text-black">Phone: <span className="font-semibold text-primary">{agencyPhone || "N/A"}</span></p>
              <div className="pt-2 mt-1 border-t">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-base font-semibold ${(maid.status || "available") === "available" ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-black"}`}>
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {maid.status || "available"}
                </span>
              </div>
            </div>

            {/* Photos */}
            <div className={`flex min-h-full flex-col items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 shadow-sm ${!isLoggedIn ? "select-none blur-sm" : ""}`}>
              <div className="flex items-start justify-center gap-3">
                <div className="flex flex-col items-center gap-1">
                  <span className="text-base font-semibold text-black uppercase tracking-wide">Passport</span>
                  <button type="button" disabled={!passportOrTwoByTwoPhoto || !isLoggedIn}
                    onClick={() => passportOrTwoByTwoPhoto && setLightboxPhoto(passportOrTwoByTwoPhoto)}
                    className="group relative flex h-40 w-32 items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 transition hover:border-primary/40 disabled:cursor-default">
                    {passportOrTwoByTwoPhoto ? (
                      <>
                        <img src={passportOrTwoByTwoPhoto} alt="passport" className="h-full w-full object-contain" />
                        <PhotoWatermark />
                        <span className="absolute inset-0 flex items-end justify-center bg-black/20 pb-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <span className="rounded bg-black/60 px-1.5 py-0.5 text-base text-white">View</span>
                        </span>
                      </>
                    ) : <span className="text-base text-black" aria-live="polite">{authenticatedPhotosLoading ? "Loading photo…" : "No photo"}</span>}
                  </button>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <span className="text-base font-semibold text-black uppercase tracking-wide">Full body</span>
                  <button type="button" disabled={!fullBodyPhoto || !isLoggedIn}
                    onClick={() => fullBodyPhoto && setLightboxPhoto(fullBodyPhoto)}
                    className="group relative flex h-56 w-32 items-center justify-center overflow-hidden rounded-lg border-2 border-dashed border-gray-200 bg-gray-50 transition hover:border-primary/40 disabled:cursor-default">
                    {fullBodyPhoto ? (
                      <>
                        <img src={fullBodyPhoto} alt="full body" className="h-full w-full object-contain" />
                        <PhotoWatermark />
                        <span className="absolute inset-0 flex items-end justify-center bg-black/20 pb-1 opacity-0 transition-opacity group-hover:opacity-100">
                          <span className="rounded bg-black/60 px-1.5 py-0.5 text-base text-white">View</span>
                        </span>
                      </>
                    ) : <span className="text-base text-black" aria-live="polite">{authenticatedPhotosLoading ? "Loading photo…" : "No photo"}</span>}
                  </button>
                </div>
              </div>
              {extraPhotos.length > 0 && (
                <div className="flex gap-1.5">
                  {extraPhotos.map((photo, index) => (
                    <button key={`${photo}-${index}`} type="button" disabled={!isLoggedIn}
                      onClick={() => setLightboxPhoto(photo)}
                      className="group relative h-16 w-16 overflow-hidden rounded-md border border-gray-200 bg-gray-50 transition hover:border-primary/40 disabled:cursor-default">
                      <img src={photo} alt={`extra ${index + 1}`} className="h-full w-full object-contain" />
                      <PhotoWatermark />
                      <span className="absolute inset-0 bg-black/20 opacity-0 transition-opacity group-hover:opacity-100" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Other Information */}
          <section className={`rounded-2xl border border-slate-100 bg-white p-4 text-black shadow-sm sm:p-5 ${!isLoggedIn ? "select-none blur-sm" : ""}`}>
            <SectionHeader>Other Information</SectionHeader>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {availabilityRemarkItems.map((item) => {
                const yes = item.keys.some((key) => Boolean(otherInformation[key]));
                return (
                  <div key={item.label} className="flex min-h-12 items-center gap-2 rounded-xl bg-slate-100 px-3 py-2.5 text-base text-black">
                    {yes
                      ? <Check className="h-5 w-5 shrink-0 text-emerald-700" strokeWidth={3} />
                      : <X className="h-5 w-5 shrink-0 text-slate-600" strokeWidth={3} />}
                    <span>{item.label}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {additionalFdwRows.length > 0 && (
            <section className={`rounded-2xl border border-slate-100 bg-white p-4 text-black shadow-sm sm:p-5 ${!isLoggedIn ? "select-none blur-sm" : ""}`}>
              <SectionHeader>Additional FDW Intake Details</SectionHeader>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {additionalFdwRows.map(([label, value]) => (
                  <ProfileFact key={label} label={label} value={value} />
                ))}
              </div>
            </section>
          )}

          {/* Maid Skills */}
          <section className={`rounded-2xl border border-slate-100 bg-white p-5 text-black shadow-sm sm:p-6 ${!isLoggedIn ? "select-none blur-sm" : ""}`}>
            <h2 className="mb-4 text-xl font-bold text-black">Maid Skills</h2>
            <div className="divide-y divide-slate-200">
              {filteredWorkAreas.length === 0 && <p className="py-4 text-base text-black">Skill details have not been added to this maid profile yet.</p>}
              {filteredWorkAreas.map(([area, config]) => {
                const rawAge = String(workAreaNotes["Care of infants/children"] || "").trim();
                const formattedAge = rawAge ? rawAge.replace(/\s*-\s*/g, "–") : "";
                const needsYears = formattedAge && !/year/i.test(formattedAge);
                const areaLabel = area === "Care of infants/children" && formattedAge
                  ? `Care of infants / children (${formattedAge}${needsYears ? " years" : ""})`
                  : area.replace(/\//g, " / ");
                const years = String(config.yearsOfExperience || "").trim();
                const experienceText = config.experience
                  ? `Experienced${years ? ` · ${years} ${Number(years) === 1 ? "year" : "years"}` : ""}`
                  : "No experience yet";
                return (
                  <div key={area} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 py-3.5 sm:gap-6 sm:py-4">
                    <div className="min-w-0">
                      <h3 className="text-base font-bold leading-5 text-black">{areaLabel}</h3>
                      <p className="mt-1 text-base leading-5 text-black">{experienceText}</p>
                    </div>
                    <span className={`whitespace-nowrap rounded-full px-3 py-1 text-base font-semibold ${config.willing ? "bg-emerald-50 text-black" : "bg-slate-100 text-black"}`}>{config.willing ? "Willing" : "Not willing"}</span>
                    <div className="min-w-[5.25rem] text-right"><StarDisplay evaluation={config.evaluation} /></div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Employment Record */}
          {employment.length > 0 && (
            <section className={`rounded-2xl border border-slate-100 bg-white p-4 text-black shadow-sm sm:p-5 ${!isLoggedIn ? "select-none blur-sm" : ""}`}>
              <SectionHeader>Employment Record</SectionHeader>
              <div className="mt-2 divide-y divide-slate-100">
                {employment.map((item, index) => {
                  const row = item as Record<string, string>;
                  const from = formatDate(row.from) === "N/A" ? "—" : formatDate(row.from);
                  const to = formatDate(row.to) === "N/A" ? "Present" : formatDate(row.to);
                  const description = [row.duties, row.remarks].filter((value) => value && value !== "—").join(" ");
                  return (
                    <div key={`${maid.referenceCode}-${index}`} className="flex gap-3 py-3.5 sm:py-4">
                      <span className="mt-1.5 h-3 w-3 shrink-0 rounded-full bg-sky-600 ring-4 ring-sky-50" />
                      <div className="min-w-0">
                        <p className="text-base font-bold text-black sm:text-lg">{from} – {to}{row.country ? ` · ${row.country}` : ""}</p>
                        {row.employer && <p className="mt-1 text-base font-medium text-black sm:text-base">{row.employer}</p>}
                        {description && <p className="mt-1 text-base leading-5 text-black sm:text-base">{description}</p>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Maid Introduction */}
          <section className="rounded-2xl border border-slate-100 bg-white p-4 text-black shadow-sm sm:p-5">
            <SectionHeader>Maid Introduction</SectionHeader>
            <p className="whitespace-pre-wrap p-3 text-base leading-6 text-black sm:p-4 sm:text-base">
              {publicIntro || "No public introduction added yet."}
            </p>
          </section>

          {/* Footer */}
          <div className="flex items-center justify-between border-t pt-3 text-base font-medium text-black">
            <span>Last updated: {formatDate(maid.updatedAt)}</span>
            <span className={!isLoggedIn ? "blur-sm select-none" : ""}>Ref: {maid.referenceCode}</span>
          </div>
        </div>

        {/* ── Shortlist dialog ── */}
        <Dialog open={isShortlistOpen} onOpenChange={setIsShortlistOpen}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-black">
                <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                My Shortlist
                {shortlistRefs.length > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-amber-100 px-1.5 text-base font-bold text-amber-700">
                    {shortlistRefs.length}
                  </span>
                )}
              </DialogTitle>
              <DialogDescription className="text-base text-black">
                Click any profile to view full details. Tap the star to remove from shortlist.
              </DialogDescription>
            </DialogHeader>

            {shortlistRefs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-50">
                  <Star className="h-7 w-7 text-amber-300" />
                </div>
                <p className="text-base font-semibold text-black">No maids shortlisted yet</p>
                <p className="mt-1 max-w-xs text-base text-black">
                  Tap the star that appears on any profile card to add it to your shortlist.
                </p>
              </div>
            ) : (
              <div className="max-h-[68vh] overflow-y-auto pr-1">
                {isShortlistLoading ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {Array.from({ length: 10 }).map((_, i) => (
                      <div key={i} className="overflow-hidden rounded-xl border border-border bg-muted animate-pulse">
                        <div className="aspect-[3/4] bg-muted-foreground/10" />
                        <div className="space-y-1.5 p-2">
                          <div className="h-2 w-3/4 rounded-full bg-muted-foreground/15" />
                          <div className="h-2 w-1/2 rounded-full bg-muted-foreground/10" />
                          <div className="h-2 w-2/3 rounded-full bg-muted-foreground/10" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {shortlistMaids.map((shortlistedMaid) => (
                      <ShortlistMaidCard
                        key={`sl-${shortlistedMaid.referenceCode}`}
                        maid={shortlistedMaid}
                        isShortlisted={shortlistRefs.includes(shortlistedMaid.referenceCode)}
                        onToggleShortlist={handleToggleShortlist}
                        onNavigate={() => setIsShortlistOpen(false)}
                      />
                    ))}
                    {missingShortlistRefs.map((ref) => (
                      <div
                        key={`missing-${ref}`}
                        className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 p-3 text-center"
                        style={{ aspectRatio: "3/4" }}
                      >
                        <svg className="h-6 w-6 text-gray-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                          <circle cx="12" cy="12" r="10" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" />
                        </svg>
                        <p className="break-all font-mono text-base text-black">{ref}</p>
                        <p className="text-base text-black">Profile not found</p>
                        <button
                          type="button"
                          onClick={() => handleToggleShortlist(ref)}
                          className="text-base font-semibold text-destructive hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex items-center justify-between border-t border-border/60 pt-3">
                  <p className="text-base text-black">
                    <span className="font-semibold">{shortlistMaids.length}</span>{" "}
                    {shortlistMaids.length === 1 ? "profile" : "profiles"} shortlisted
                    {missingShortlistRefs.length > 0 && (
                      <span className="ml-1 text-black"> · {missingShortlistRefs.length} not found</span>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => shortlistRefs.forEach((ref) => handleToggleShortlist(ref))}
                    className="text-base font-semibold text-destructive hover:underline"
                  >
                    Clear all
                  </button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default PublicMaidProfile;
