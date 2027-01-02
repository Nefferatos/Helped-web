import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
  Download,
  Eye,
  Check,
  AlertTriangle,
  Star,
  Search,
  RotateCcw,
  Camera,
  Sparkles,
  X,
  Plus,
  HeartPulse,
  Baby,
  Accessibility,
  Stethoscope,
  Soup,
  PawPrint,
  House,
  Globe2,
  Languages,
  BookOpen,
  LockKeyhole,
  CheckCircle2,
  ArrowLeftRight,
} from "lucide-react";
import { MaidProfile, formatDate } from "@/lib/maids";
import { toast } from "@/components/ui/sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getClientToken, getStoredClient } from "@/lib/clientAuth";
import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { adminPath } from "@/lib/routes";
import { createMaidProfilePdf } from "@/lib/maidExport";
import SendMaidToClientDialog from "@/components/SendMaidToClientDialog";
import MaidPhotoCropDialog from "@/components/MaidPhotoCropDialog";
import {
  PASSPORT_BACKGROUNDS,
  PASSPORT_FRAME_ASPECT_RATIO,
  PASSPORT_FRAME_LABEL_HEIGHT_RATIO,
  type PassportBgId as PassportBgIdType,
} from "@/lib/maidPassportFrame";
import { preloadMaidPhotoVision } from "@/lib/maidPhotoVision";

type LocationState = { fromView?: "public" | "hidden"; maid?: MaidProfile };

type MaidTag = {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const MAID_TAG_GROUPS: Array<{ label: string; tags: MaidTag[] }> = [
  {
    label: "CARE",
    tags: [
      { label: "Caregiver", icon: HeartPulse },
      { label: "Child care", icon: Baby },
      { label: "Infant care", icon: Baby },
      { label: "Elderly care", icon: Accessibility },
      { label: "Disabled care", icon: Accessibility },
      { label: "Nurse aide", icon: Stethoscope },
    ],
  },
  {
    label: "SKILLS",
    tags: [
      { label: "Cooking", icon: Soup },
      { label: "Care for pets", icon: PawPrint },
      { label: "General household", icon: House },
    ],
  },
  {
    label: "WORKED IN",
    tags: [
      { label: "Ex Hong Kong", icon: Globe2 },
      { label: "Ex Malaysia", icon: Globe2 },
      { label: "Ex Singapore", icon: Globe2 },
      { label: "Ex Taiwan", icon: Globe2 },
      { label: "Ex Middle East", icon: Globe2 },
    ],
  },
  {
    label: "HELPER TYPE",
    tags: [
      { label: "Finished contract", icon: CheckCircle2 },
      { label: "Transfer", icon: ArrowLeftRight },
    ],
  },
  {
    label: "LANGUAGE",
    tags: [
      { label: "Hokkien", icon: Languages },
      { label: "Cantonese", icon: Languages },
      { label: "Mandarin", icon: Languages },
      { label: "Tamil", icon: Languages },
      { label: "Punjabi", icon: Languages },
      { label: "Mizoram", icon: Languages },
    ],
  },
  {
    label: "RELIGION",
    tags: [
      { label: "Buddhist", icon: BookOpen },
      { label: "Christian", icon: BookOpen },
      { label: "Muslim", icon: BookOpen },
    ],
  },
  {
    label: "STATUS",
    tags: [{ label: "Taken", icon: LockKeyhole }],
  },
];

// ── Passport background presets ──────────────────────────────────────────────
type PassportBgId = PassportBgIdType;

// Proportions for the frame compositor — also used (in reverse) by
// stripPassportFrame() to recover the original photo, so keep these in sync.
const FRAME_BORDER_RATIO = 0.03;        // narrow colored edge matching the reference cards
const FRAME_LABEL_RATIO = 0.16;         // white caption strip at the bottom
const FRAME_LABEL_BORDER_RATIO = 0.006; // label border thickness relative to photo width

/**
 * Composites a passport photo to match the agency's physical frame:
 * solid colored background with the photo inset (5% mat on sides/top)
 * and a white label strip at the bottom. For white frames the outer edge
 * gets a purple stroke so the card is still visible on white backgrounds.
 * Returns a compressed JPEG data-URL to keep the upload small.
 */
const applyPassportBackground = (
  photoDataUrl: string,
  frameColor: string,
  frameLabel: string
): Promise<string> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const sourceW = img.naturalWidth || 400;
      const sourceH = img.naturalHeight || 500;
      // The Manage Photos passport slot is displayed at roughly 100×125 CSS
      // pixels. Cap the raster to 8× that size so huge phone photos don't
      // force a multi-megapixel canvas encode just to draw the small preview.
      const scale = Math.min(1, 800 / sourceW, 1000 / sourceH);
      const imgW = Math.max(1, Math.round(sourceW * scale));
      const imgH = Math.max(1, Math.round(sourceH * scale));

      const BORDER_W = Math.round(imgW * FRAME_BORDER_RATIO);
      const LABEL_H = Math.round(imgH * FRAME_LABEL_RATIO);
      const LABEL_BORDER_W = Math.max(2, Math.round(imgW * FRAME_LABEL_BORDER_RATIO));

      // Canvas: left/right mat + photo + label at bottom (no mat below photo)
      const FRAME_W = imgW + BORDER_W * 2;
      const FRAME_H = BORDER_W + imgH + LABEL_H;

      const canvas = document.createElement("canvas");
      canvas.width = FRAME_W;
      canvas.height = FRAME_H;
      const ctx = canvas.getContext("2d");
      if (!ctx) { reject(new Error("Canvas not supported")); return; }

      // 1. Solid color fill — the entire card background is the frame color
      ctx.fillStyle = frameColor;
      ctx.fillRect(0, 0, FRAME_W, FRAME_H);

      // 2. Purple outer stroke for white frames so the card edge is visible
      if (frameColor === "#FFFFFF") {
        const outerW = Math.max(3, Math.round(imgW * 0.008));
        ctx.strokeStyle = "#9333ea";
        ctx.lineWidth = outerW;
        ctx.strokeRect(outerW / 2, outerW / 2, FRAME_W - outerW, FRAME_H - outerW);
      }

      // 3. Match any transparent pixels around the photo to the frame color.
      ctx.fillStyle = frameColor;
      ctx.fillRect(BORDER_W, BORDER_W, imgW, imgH);
      ctx.drawImage(img, BORDER_W, BORDER_W, imgW, imgH);

      // 4. White label box at the very bottom, full width
      const labelY = BORDER_W + imgH;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, labelY, FRAME_W, LABEL_H);
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = LABEL_BORDER_W;
      ctx.strokeRect(LABEL_BORDER_W / 2, labelY + LABEL_BORDER_W / 2, FRAME_W - LABEL_BORDER_W, LABEL_H - LABEL_BORDER_W);

      // 5. Bold centered label text
      const fontSize = LABEL_H * 0.50;
      ctx.fillStyle = "#000000";
      ctx.font = `bold ${Math.round(fontSize)}px Georgia, "Times New Roman", serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const maxLabelWidth = FRAME_W - LABEL_BORDER_W * 2 - 8;
      ctx.fillText(frameLabel.toUpperCase(), FRAME_W / 2, labelY + LABEL_H / 2, maxLabelWidth);

      try {
        canvas.toBlob((blob) => {
          if (!blob) { reject(new Error("Failed to encode framed photo")); return; }
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => reject(new Error("Failed to read framed photo"));
          reader.readAsDataURL(blob);
        }, "image/jpeg", 0.92);
      } catch (error) {
        reject(error instanceof Error ? error : new Error("Failed to encode framed photo"));
      }
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    // Cross-origin storage images must use CORS before drawing to canvas.
    img.crossOrigin = "anonymous";
    img.src = photoDataUrl;
  });

type FramePreset = typeof PASSPORT_BACKGROUNDS[number];

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.substring(0, 2), 16),
    parseInt(clean.substring(2, 4), 16),
    parseInt(clean.substring(4, 6), 16),
  ];
};

const colorDistance = (a: [number, number, number], b: [number, number, number]) =>
  Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);

const FRAME_COLOR_TOLERANCE = 28;

/**
 * Inspects a photo for the solid-color margin + matching border stroke that
 * applyPassportBackground() burns in, and reports which preset (if any) is
 * currently applied. Pure pixel inspection — works even on photos that were
 * framed before this detector existed, since it needs no stored metadata.
 */
const detectPassportFrame = (dataUrl: string): Promise<FramePreset | null> =>
  new Promise((resolve) => {
    if (!dataUrl) { resolve(null); return; }
    const img = new Image();
    img.onload = () => {
      try {
        const FW = img.naturalWidth;
        const FH = img.naturalHeight;
        const canvas = document.createElement("canvas");
        canvas.width = FW; canvas.height = FH;
        const ctx = canvas.getContext("2d");
        if (!ctx) { resolve(null); return; }
        ctx.drawImage(img, 0, 0);

        const sample = (xFrac: number, yFrac: number): [number, number, number] => {
          const x = Math.min(FW - 1, Math.max(0, Math.round(FW * xFrac)));
          const y = Math.min(FH - 1, Math.max(0, Math.round(FH * yFrac)));
          const d = ctx.getImageData(x, y, 1, 1).data;
          return [d[0], d[1], d[2]];
        };

        // New design: solid fill mat (BORDER_W = 4.5 % of FW).
        // mat1/mat2 are inside the left mat at 2.5 % — well within the solid fill.
        // edge is at 0.3 % — inside the purple outer stroke for white frames.
        const edge = sample(0.003, 0.5);

        for (const preset of PASSPORT_BACKGROUNDS) {
          const fillColors = preset.id === "manipur-new"
            ? [hexToRgb(preset.color), hexToRgb("#FFFFFF")]
            : [hexToRgb(preset.color)];
          // For white frames the outer stroke is purple; use that for the edge check.
          const strokeColors = preset.id === "manipur-new"
            ? [hexToRgb(preset.color), hexToRgb("#9333ea")]
            : [hexToRgb(preset.color)];
          for (const matX of [0.0075, 0.011, 0.025]) {
            const mat1 = sample(matX, 0.25);
            const mat2 = sample(matX, 0.75);
            if (
              fillColors.some((fillRgb) => colorDistance(mat1, fillRgb) < FRAME_COLOR_TOLERANCE
                && colorDistance(mat2, fillRgb) < FRAME_COLOR_TOLERANCE) &&
              strokeColors.some((strokeRgb) => colorDistance(edge, strokeRgb) < FRAME_COLOR_TOLERANCE)
            ) {
              resolve(preset);
              return;
            }
          }
        }
        resolve(null);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.crossOrigin = "anonymous";
    img.src = dataUrl;
  });

/**
 * Crops a frame burned in by applyPassportBackground() back off, recovering
 * the original photo using the exact same proportions the compositor used
 * (5% side/top padding, 9% bottom label strip). Returns the input unchanged
 * if no frame is detected, so it's always safe to call.
 */
const stripOnePassportFrame = async (dataUrl: string, knownPreset?: FramePreset | null): Promise<string> => {
  const preset = knownPreset === undefined ? await detectPassportFrame(dataUrl) : knownPreset;
  if (!preset) return dataUrl;
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const FW = img.naturalWidth;
        const FH = img.naturalHeight;
        const sampleCanvas = document.createElement("canvas");
        sampleCanvas.width = FW;
        sampleCanvas.height = FH;
        const sampleCtx = sampleCanvas.getContext("2d");
        if (!sampleCtx) { reject(new Error("Canvas not supported")); return; }
        sampleCtx.drawImage(img, 0, 0);
        // Invert applyPassportBackground:
        //   FRAME_W = imgW*(1+2*BORDER_RATIO)  →  imgW = FW/(1+2*ratio)
        //   FRAME_H = BORDER_W + imgH*(1+LABEL_RATIO)  →  imgH = (FH-BORDER_W)/(1+LABEL_RATIO)
        // Keep legacy photos framed with the previous 5% mat removable too.
        const fillColors = preset.id === "manipur-new"
          ? [hexToRgb(preset.color), hexToRgb("#FFFFFF")]
          : [hexToRgb(preset.color)];
        const isMatAt = (x: number) => {
          const samples = [0.25, 0.5, 0.75].map((yFrac) => {
            const pixel = sampleCtx.getImageData(x, Math.round(FH * yFrac), 1, 1).data;
            return [pixel[0], pixel[1], pixel[2]] as [number, number, number];
          });
          return fillColors.some((fillRgb) => samples.every((pixel) => colorDistance(pixel, fillRgb) < FRAME_COLOR_TOLERANCE));
        };
        let firstPhotoX = Math.round(FW * 0.011);
        const maxMatScanX = Math.round(FW * 0.12);
        while (firstPhotoX < maxMatScanX && isMatAt(firstPhotoX)) firstPhotoX += 1;
        if (firstPhotoX >= maxMatScanX) { resolve(dataUrl); return; }
        const edgeFraction = firstPhotoX / FW;
        const borderRatio = edgeFraction / (1 - 2 * edgeFraction);
        const imgW = FW / (1 + 2 * borderRatio);
        const BORDER_W = imgW * borderRatio;
        const sampleLabel = (xFrac: number, y: number) => {
          const pixel = sampleCtx.getImageData(Math.round(FW * xFrac), y, 1, 1).data;
          return pixel[0] > 220 && pixel[1] > 220 && pixel[2] > 220;
        };
        let labelTop = FH - Math.max(4, Math.round(FH * 0.01));
        while (labelTop > FH * 0.55 && sampleLabel(0.06, labelTop) && sampleLabel(0.94, labelTop)) labelTop -= 1;
        const imgH = labelTop - BORDER_W;
        const PAD = BORDER_W;
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(imgW);
        canvas.height = Math.round(imgH);
        const ctx = canvas.getContext("2d");
        if (!ctx) { reject(new Error("Canvas not supported")); return; }
        ctx.drawImage(img, PAD, PAD, imgW, imgH, 0, 0, imgW, imgH);
        resolve(canvas.toDataURL("image/png"));
      } catch (e) {
        reject(e instanceof Error ? e : new Error("Failed to strip frame"));
      }
    };
    img.onerror = () => reject(new Error("Failed to load image"));
    img.crossOrigin = "anonymous";
    img.src = dataUrl;
  });
};

// Photos may already contain stacked frames from earlier replacements. Strip
// each detectable outer layer before applying or previewing another preset.
const stripPassportFrame = async (dataUrl: string, knownPreset?: FramePreset | null): Promise<string> => {
  let current = dataUrl;
  let preset = knownPreset === undefined ? await detectPassportFrame(current) : knownPreset;
  let layersRemoved = 0;
  while (preset && layersRemoved < 8) {
    const stripped = await stripOnePassportFrame(current, preset);
    if (stripped === current) break;
    current = stripped;
    layersRemoved += 1;
    preset = await detectPassportFrame(current);
  }
  return current;
};

const availabilityRemarkItems = [
  { label: "Able to handle pork", keys: ["Able to handle pork?"] },
  { label: "Able to eat pork", keys: ["Able to eat pork?"] },
  { label: "Able to care for pets", keys: ["Able to care for dog/cat?"] },
  { label: "Able to do sewing", keys: ["Able to do simple sewing?"] },
  { label: "Able to do gardening", keys: ["Able to do gardening work?"] },
  { label: "Willing to wash car", keys: ["Willing to wash car?"] },
  {
    label: "Can work on off-days",
    keys: [
      "Can work on off-days with compensation?",
      "Willing to work on off-days with compensation?",
      "Willing to work on off-days with  compensation?",
    ],
  },
] as const;

const pastIllnessDisplayName: Record<string, string> = {
  mentalIllness: "(I) Mental illness", epilepsy: "(II) Epilepsy", asthma: "(III) Asthma",
  diabetes: "(IV) Diabetes", hypertension: "(V) Hypertension", tuberculosis: "(VI) Tuberculosis",
  heartDisease: "(VII) Heart disease", malaria: "(VIII) Malaria", operations: "(IX) Operations",
};

const fixedLanguageKeyMap = [
  { label: "ENGLISH", keys: ["English"] },
  { label: "MANDARIN/CHINESE dialect", keys: ["Mandarin/Chinese-Dialect", "Mandarin / Chinese Dialect", "Mandarin/Chinese Dialect", "Mandarin"] },
  { label: "Hindi", keys: ["Hindi"] },
  { label: "Tamil", keys: ["Tamil"] },
  { label: "Malayalam", keys: ["Malayalam"] },
  { label: "Telugu", keys: ["Telugu", "Telegu"] },
  { label: "Karnataka", keys: ["Karnataka"] },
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
      if (url.pathname.startsWith("/watch")) { const id = url.searchParams.get("v"); return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null; }
      if (url.pathname.startsWith("/embed/")) { const id = url.pathname.split("/embed/")[1]?.split("/")[0]; return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null; }
      if (url.pathname.startsWith("/shorts/")) { const id = url.pathname.split("/shorts/")[1]?.split("/")[0]; return id ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}` : null; }
    }
  } catch { /* ignore */ }
  return null;
};

const fileToDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });

// Sentinel used to "reserve" a cleared fixed slot (Slot 1 / Slot 2) so the
// position survives a save round-trip even if the backend strips plain
// empty strings ("") from the photos array — which is what was causing
// Slot 2's photo to slide into Slot 1 after Slot 1 was deleted.
const EMPTY_SLOT = "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";
const isEmptySlot = (value?: string) => !value || value === EMPTY_SLOT;

const prepareMaidPhotosForPdf = async (maid: MaidProfile): Promise<MaidProfile> => {
  const photos = Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0
    ? maid.photoDataUrls
    : maid.photoDataUrl
      ? [maid.photoDataUrl]
      : [];
  const pdfPhotos = await Promise.all(photos.slice(0, 2).map(async (photo) => {
    if (isEmptySlot(photo)) return "";
    if (photo.startsWith("data:")) return photo;
    try {
      const response = await fetch(photo, {
        headers: getAgencyAdminAuthHeaders(),
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) return photo;
      return await fileToDataUrl(await response.blob());
    } catch {
      // Keep rendering the biodata when a protected photo endpoint is slow;
      // the PDF renderer will use its existing image timeout/fallback.
      return photo;
    }
  }));

  return {
    ...maid,
    photoDataUrl: pdfPhotos[0] ?? "",
    photoDataUrls: pdfPhotos,
  };
};

const SectionHeader = ({ children }: { children: React.ReactNode }) => (
  <div className="border-b border-slate-100 bg-slate-50 px-5 py-3">
    <p className="text-sm font-bold uppercase tracking-widest text-slate-700">{children}</p>
  </div>
);

const YesNoBadge = ({ yes }: { yes: boolean }) => (
  <span className={`inline-flex rounded-full px-2 py-0.5 text-sm font-semibold ${yes ? "bg-emerald-50 text-emerald-700" : "bg-muted text-black"}`}>
    {yes ? "Yes" : "No"}
  </span>
);

const KVRow = ({ label, value }: { label: string; value: string }) => (
  <div className="contents">
    <p className="py-1.5 pr-3 text-sm font-bold text-black border-b border-dashed border-muted/60 leading-snug">{label}</p>
    <p className="py-1.5 text-sm text-black border-b border-dashed border-muted/60 leading-snug">{value || "—"}</p>
  </div>
);

const StarDisplay = ({ evaluation }: { evaluation?: string }) => {
  const raw = String(evaluation || "").trim();
  if (!raw || raw === "—" || raw === "N.A." || raw === "-") {
    return <span className="text-black text-sm">N.A.</span>;
  }
  const match = raw.match(/^(\d+)\/5/);
  const rating = match ? parseInt(match[1], 10) : null;
  const note = raw.replace(/^\d+\/5\s*[-–]?\s*/, "").trim();
  if (rating === null) {
    return <span className="text-sm text-black">{raw}</span>;
  }
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex items-center gap-0.5">
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} className={`h-5 w-5 ${i < rating ? "fill-yellow-400 text-yellow-500" : "text-muted-foreground/30"}`} />
        ))}
      </div>
      {note && <span className="text-sm text-black leading-tight text-center">{note}</span>}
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
    return <span className="text-sm text-black">{String(level || "N.A.")}</span>;
  }
  return (
    <div className="flex items-center gap-0.5" title={String(level)}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={`h-4 w-4 ${i < rating ? "fill-yellow-400 text-yellow-500" : "text-muted-foreground/30"}`} />
      ))}
    </div>
  );
};

const MaidProfilePage = () => {
  const location = useLocation();
  const fromView = (location.state as LocationState | null)?.fromView;
  const { refCode } = useParams();
  const navigate = useNavigate();

  const [maid, setMaid] = useState<MaidProfile | null>(() => {
    const cached = (location.state as LocationState | null)?.maid;
    return cached?.referenceCode === refCode ? cached : null;
  });
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isThroughAgencyDialogOpen, setIsThroughAgencyDialogOpen] = useState(false);
  const [isDirectHireDialogOpen, setIsDirectHireDialogOpen] = useState(false);
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false);
  const [isManagePhotosOpen, setIsManagePhotosOpen] = useState(false);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [isPreparingPdf, setIsPreparingPdf] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [isVideoModalOpen, setIsVideoModalOpen] = useState(false);
  const [isMediaSaving, setIsMediaSaving] = useState(false);
  const [photoCropRequest, setPhotoCropRequest] = useState<{ file: File; index: number } | null>(null);
  const [videoLinkDraft, setVideoLinkDraft] = useState("");
  const [showOtherLanguages, setShowOtherLanguages] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [isBringingToTop, setIsBringingToTop] = useState(false);
  const [showTagsPanel, setShowTagsPanel] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [isSavingTags, setIsSavingTags] = useState(false);

  useEffect(() => {
    const storedTags = maid?.skillsPreferences?.profileTags;
    const tags = Array.isArray(storedTags)
      ? storedTags.filter((tag): tag is string => typeof tag === "string")
      : [];
    if (maid?.status?.trim().toLowerCase() === "taken" && !tags.includes("Taken")) {
      tags.push("Taken");
    }
    setSelectedTags(Array.from(new Set(tags)));
  }, [maid?.referenceCode, maid?.skillsPreferences?.profileTags, maid?.status]);

  useEffect(() => () => {
    if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
  }, [pdfPreviewUrl]);

  // ── Passport background state ──
  const [selectedPassportBg, setSelectedPassportBg] = useState<PassportBgId | null>(null);
  const [passportFramePreview, setPassportFramePreview] = useState("");
  const [passportFramePreviewFor, setPassportFramePreviewFor] = useState<PassportBgId | null>(null);
  const [isPreparingFramePreview, setIsPreparingFramePreview] = useState(false);
  const [isApplyingBg, setIsApplyingBg] = useState(false);
  const [detectedFramePreset, setDetectedFramePreset] = useState<FramePreset | null>(null);
  const [isDetectingFrame, setIsDetectingFrame] = useState(false);

  const currentPassportPhoto = useMemo(() => {
    const list = Array.isArray(maid?.photoDataUrls) && maid!.photoDataUrls.length > 0
      ? maid!.photoDataUrls
      : maid?.photoDataUrl ? [maid.photoDataUrl] : [];
    const first = list[0] ?? "";
    return isEmptySlot(first) ? "" : first;
  }, [maid]);

  useEffect(() => {
    let cancelled = false;
    if (!currentPassportPhoto) { setDetectedFramePreset(null); return; }
    setIsDetectingFrame(true);
    detectPassportFrame(currentPassportPhoto)
      .then((preset) => { if (!cancelled) setDetectedFramePreset(preset); })
      .catch(() => { if (!cancelled) setDetectedFramePreset(null); })
      .finally(() => { if (!cancelled) setIsDetectingFrame(false); });
    return () => { cancelled = true; };
  }, [currentPassportPhoto]);

  useEffect(() => {
    let cancelled = false;
    const preset = PASSPORT_BACKGROUNDS.find((item) => item.id === selectedPassportBg);
    if (!preset || !currentPassportPhoto) {
      setPassportFramePreview("");
      setPassportFramePreviewFor(null);
      setIsPreparingFramePreview(false);
      return;
    }
    setPassportFramePreview("");
    setPassportFramePreviewFor(null);
    setIsPreparingFramePreview(true);
    void (async () => {
      const cleanPhoto = detectedFramePreset
        ? await stripPassportFrame(currentPassportPhoto, detectedFramePreset)
        : await stripPassportFrame(currentPassportPhoto);
      const preview = await applyPassportBackground(cleanPhoto, preset.color, preset.label);
      if (!cancelled) {
        setPassportFramePreview(preview);
        setPassportFramePreviewFor(preset.id);
      }
    })().catch(() => {
      if (!cancelled) setPassportFramePreview("");
    }).finally(() => {
      if (!cancelled) setIsPreparingFramePreview(false);
    });
    return () => { cancelled = true; };
  }, [selectedPassportBg, currentPassportPhoto, detectedFramePreset]);

  // ── Inline switch-maid search ──
  const [replaceSearch, setReplaceSearch] = useState("");
  const [replaceResults, setReplaceResults] = useState<MaidProfile[]>([]);
  const [isReplaceSearching, setIsReplaceSearching] = useState(false);
  const [showReplaceResults, setShowReplaceResults] = useState(false);
  const replaceRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (replaceRef.current && !replaceRef.current.contains(e.target as Node)) {
        setShowReplaceResults(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleReplaceSearch = async () => {
    const q = replaceSearch.trim();
    if (!q) return;
    try {
      setIsReplaceSearching(true);
      setShowReplaceResults(true);
      const response = await fetch(`/api/maids?search=${encodeURIComponent(q)}`);
      const data = (await response.json()) as { maids?: MaidProfile[]; error?: string };
      if (!response.ok) throw new Error(data.error || "Search failed");
      setReplaceResults((data.maids || []).filter((m) => m.referenceCode !== maid?.referenceCode));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Search failed");
    } finally {
      setIsReplaceSearching(false);
    }
  };

  const handleSelectReplace = (targetRefCode: string) => {
    setShowReplaceResults(false);
    setReplaceSearch("");
    setReplaceResults([]);
    navigate(adminPath(`/maid/${encodeURIComponent(targetRefCode)}`), { replace: true });
  };

  const otherLanguages = useMemo(() => {
    const allowedKeys = new Set<string>(fixedLanguageKeyMap.flatMap((item) => item.keys).map(String));
    return Object.entries(maid?.languageSkills || {})
      .map(([language, level]) => [language, String(level || "")] as const)
      .filter(([language, level]) => !allowedKeys.has(language) && level.trim());
  }, [maid?.languageSkills]);

  useEffect(() => { setShowOtherLanguages(false); }, [maid?.referenceCode]);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") setLightboxPhoto(null); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [lightboxPhoto]);

  const handleBack = () => {
    if (fromView) navigate(adminPath("/edit-maids"), { state: { fromView } });
    else navigate(adminPath("/edit-maids"));
  };

  const handleOpenEditWindow = () => {
    if (!maid) return;
    const width = Math.min(1180, Math.max(860, window.outerWidth - 120));
    const height = Math.min(900, Math.max(680, window.outerHeight - 100));
    const left = Math.max(0, Math.round((window.screen.availWidth - width) / 2));
    const top = Math.max(0, Math.round((window.screen.availHeight - height) / 2));
    const editWindow = window.open(
      adminPath(`/maid/${encodeURIComponent(maid.referenceCode)}/edit-popup`),
      `edit-maid-${maid.referenceCode}`,
      `popup=yes,width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`,
    );
    editWindow?.focus();
  };

  const handleOpenManagePhotos = () => {
    setIsManagePhotosOpen(true);
    void preloadMaidPhotoVision().catch((error: unknown) => {
      toast.error(error instanceof Error ? `AI crop preparation failed: ${error.message}` : "AI crop preparation failed");
    });
  };

  const handleBringToTop = async () => {
    if (!maid || isBringingToTop) return;
    try {
      setIsBringingToTop(true);
      const response = await fetch(`/api/maids/${encodeURIComponent(maid.referenceCode)}/bring-to-top`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
      });
      if (response.status === 404) {
        const putResponse = await fetch(`/api/maids/${encodeURIComponent(maid.referenceCode)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
          body: JSON.stringify({ ...maid, updatedAt: new Date().toISOString() }),
        });
        const putData = (await putResponse.json().catch(() => ({}))) as { error?: string; maid?: MaidProfile };
        if (!putResponse.ok || !putData.maid) throw new Error(putData.error || "Failed to bring to top");
        setMaid(putData.maid);
      } else {
        const data = (await response.json().catch(() => ({}))) as { error?: string; maid?: MaidProfile };
        if (!response.ok) throw new Error(data.error || "Failed to bring to top");
        if (data.maid) setMaid(data.maid);
      }
      toast.success(`"${maid.fullName}" brought to the top of listings`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to bring maid to top");
    } finally {
      setIsBringingToTop(false);
    }
  };

  const toggleTag = (label: string) => {
    setSelectedTags((current) => (
      current.includes(label)
        ? current.filter((tag) => tag !== label)
        : [...current, label]
    ));
  };

  const handleSaveTags = async () => {
    if (!maid || isSavingTags) return;
    try {
      setIsSavingTags(true);
      const nextStatus = selectedTags.includes("Taken")
        ? "taken"
        : maid.status?.trim().toLowerCase() === "taken"
          ? "available"
          : maid.status || "available";
      const payload = {
        ...maid,
        status: nextStatus,
        skillsPreferences: {
          ...maid.skillsPreferences,
          profileTags: selectedTags,
        },
      };
      const response = await fetch(`/api/maids/${encodeURIComponent(maid.referenceCode)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; maid?: MaidProfile };
      if (!response.ok || !data.maid) throw new Error(data.error || "Failed to save tags");
      setMaid(data.maid);
      toast.success("Maid tags saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save tags");
    } finally {
      setIsSavingTags(false);
    }
  };

  useEffect(() => {
    const cached = (location.state as LocationState | null)?.maid;
    if (cached?.referenceCode === refCode) setMaid(cached);
    else setMaid(null);
    const loadMaid = async () => {
      if (!refCode) return;
      try {
        const maidQuery = cached?.id
          ? `?id=${encodeURIComponent(String(cached.id))}&isPublic=${encodeURIComponent(String(Boolean(cached.isPublic)))}`
          : "";
        const response = await fetch(`/api/maids/${encodeURIComponent(refCode)}${maidQuery}`, {
          headers: { ...getAgencyAdminAuthHeaders() },
        });
        const data = (await response.json()) as { error?: string; maid?: MaidProfile };
        if (!response.ok || !data.maid) throw new Error(data.error || "Failed to load maid");
        setMaid(data.maid);
        setVideoLinkDraft(data.maid.videoDataUrl || "");
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load maid");
        navigate(adminPath("/edit-maids"));
      }
    };
    void loadMaid();
  }, [location.state, navigate, refCode]);

  const handleDelete = async () => {
    if (!maid) return;
    try {
      setIsDeleting(true);
      const response = await fetch("/api/maids/bulk", {
        method: "DELETE",
        headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
        body: JSON.stringify({
          maids: [{ id: maid.id, referenceCode: maid.referenceCode, isPublic: Boolean(maid.isPublic) }],
        }),
      });
      const data = (await response.json()) as { error?: string; deleted?: number };
      if (!response.ok) throw new Error(data.error || "Failed to delete maid");
      if (data.deleted !== 1) throw new Error("Maid was not deleted. Refresh and try again.");
      toast.success("Maid profile deleted successfully");
      navigate(adminPath("/edit-maids"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to delete maid");
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  const handleOpenPdfPreview = async () => {
    if (!maid || isPreparingPdf) return;
    setIsPreparingPdf(true);
    try {
      const exportMaid = await prepareMaidPhotosForPdf(maid);
      const pdfBlob = await createMaidProfilePdf(exportMaid);
      setPdfPreviewUrl(URL.createObjectURL(pdfBlob));
      setIsPdfPreviewOpen(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Export failed");
    } finally {
      setIsPreparingPdf(false);
    }
  };

  const closePdfPreview = () => {
    setIsPdfPreviewOpen(false);
    setPdfPreviewUrl(null);
  };

  if (!maid) {
    return (
      <div className="page-container">
        <div className="content-card py-10 text-center text-black text-base">Loading maid profile…</div>
      </div>
    );
  }

  const agencyContact = maid.agencyContact as Record<string, unknown>;
  const introduction = maid.introduction as Record<string, unknown>;
  const skillsPreferences = maid.skillsPreferences as Record<string, unknown>;
  const fdwIntake = (skillsPreferences.fdwIntake as Record<string, unknown>) || {};
  const otherInformation = (skillsPreferences.otherInformation as Record<string, boolean>) || {};
  const workAreaNotes = (skillsPreferences.workAreaNotes as Record<string, string>) || {};
  const pastIllnesses = (introduction.pastIllnesses as Record<string, boolean>) || {};
  const workAreasOrder = ["Care of infants/children","Care of elderly","Care of disabled","General housework","Cooking","Language abilities (spoken)","Other skills, if any"] as const;
  const rawWorkAreas = Object.entries(maid.workAreas || {}) as Array<[string, { willing?: boolean; experience?: boolean; evaluation?: string; yearsOfExperience?: string; rating?: number; note?: string }]>;
  const workAreas = workAreasOrder.map((area) => rawWorkAreas.find(([key]) => key === area) ?? null).filter(Boolean) as Array<[string, { willing?: boolean; experience?: boolean; evaluation?: string; yearsOfExperience?: string; rating?: number; note?: string }]>;
  const employment = Array.isArray(maid.employmentHistory) ? maid.employmentHistory : [];

  const fixedLanguages = fixedLanguageKeyMap
    .map((item) => { const level = item.keys.map((key) => (maid.languageSkills || {})[key]).find((val) => String(val || "").trim()); return level ? [item.label, String(level)] as const : null; })
    .filter(Boolean) as Array<[string, string]>;

  const photos = Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0 ? maid.photoDataUrls : maid.photoDataUrl ? [maid.photoDataUrl] : [];
  const passportOrTwoByTwoPhoto = isEmptySlot(photos[0]) ? "" : photos[0];
  const fullBodyPhoto = isEmptySlot(photos[1]) ? "" : photos[1];
  const youtubeEmbedUrl = getYouTubeEmbedUrl(maid.videoDataUrl);
  const storedClient = getStoredClient() as (ReturnType<typeof getStoredClient> & { emailVerified?: boolean }) | null;
  const canViewPrivateIntro = Boolean(getClientToken() && storedClient?.emailVerified === true);

  // ── The raw, un-framed passport photo. Frames are always composited from
  //    THIS, never from the previously-framed result — otherwise swapping
  //    frames keeps stacking labels on top of each other. Falls back to the
  //    current slot-1 photo for legacy maids that don't have this field yet
  //    (their very next frame swap will still stack once, then self-heal).
  const hasAppliedFrame = Boolean(detectedFramePreset);

  const savePhotos = async (nextPhotos: string[]) => {
    // Preserve slot positions — only trim trailing empty/sentinel entries so
    // fixed slots (1 & 2) stay where they are when another slot is cleared.
    let arr = nextPhotos.slice(0, 5);
    while (arr.length > 0 && isEmptySlot(arr[arr.length - 1])) arr = arr.slice(0, arr.length - 1);
    const cleaned = arr;
    const filledCount = cleaned.filter((p) => !isEmptySlot(p)).length;
    try {
      setIsMediaSaving(true);
      const payload: Record<string, unknown> = {
        ...maid,
        photoDataUrls: cleaned,
        photoDataUrl: isEmptySlot(cleaned[0]) ? "" : cleaned[0],
        hasPhoto: filledCount > 0,
      };
      const response = await fetch(`/api/maids/${encodeURIComponent(maid.referenceCode)}`, {
        method: "PUT", headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; maid?: MaidProfile };
      if (!response.ok || !data.maid) throw new Error(data.error || "Failed to update photos");
      setMaid(data.maid); toast.success("Photos updated");
      return true;
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update photos");
      return false;
    }
    finally { setIsMediaSaving(false); }
  };

  const saveCroppedPhoto = async (index: number, file?: File) => {
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      const next = [...photos];
      // Pad any earlier missing slots with the sentinel (not a real "hole")
      // so e.g. uploading Slot 2 first never leaves Slot 1 as `undefined`/
      // `null`, which would otherwise get stripped and let Slot 2's photo
      // collapse into Slot 1's position.
      while (next.length < index) next.push(EMPTY_SLOT);
      next[index] = dataUrl;
      await savePhotos(next);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  };
  const saveCroppedPhotos = async (passportFile: File, fullBodyFile: File) => {
    try {
      const [passportDataUrl, fullBodyDataUrl] = await Promise.all([
        fileToDataUrl(passportFile),
        fileToDataUrl(fullBodyFile),
      ]);
      const next = [...photos];
      while (next.length < 2) next.push(EMPTY_SLOT);
      next[0] = passportDataUrl;
      next[1] = fullBodyDataUrl;
      await savePhotos(next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to prepare cropped photos");
    }
  };
  const replacePhotoAt = (index: number, file?: File) => {
    if (!file || isMediaSaving) return;
    setPhotoCropRequest({ file, index });
  };
  const removePhotoAt = async (index: number) => {
    let next: string[];
    if (index <= 1) {
      // Fixed slots: reserve with a sentinel placeholder (not "") so the
      // position survives the save round-trip and Slot 2 never slides
      // into Slot 1 just because Slot 1 was cleared.
      next = [...photos];
      while (next.length <= index) next.push(EMPTY_SLOT);
      next[index] = EMPTY_SLOT;
    } else {
      // Extra slots: compact so there are no gaps within the extras section
      next = photos.filter((_, i) => i !== index);
    }
    await savePhotos(next);
  };

  // ── Apply passport background ──────────────────────────────────────────────
  const handleApplyPassportBg = async () => {
    if (!selectedPassportBg || !passportOrTwoByTwoPhoto) return;
    const preset = PASSPORT_BACKGROUNDS.find((b) => b.id === selectedPassportBg);
    if (!preset) return;
    try {
      setIsApplyingBg(true);
      // Always strip any existing frame first (a safe no-op if the photo
      // isn't currently framed) so the new frame replaces cleanly instead
      // of stacking on top of whatever was already there.
      // Frame detection already runs when the photo loads. Reuse its result
      // instead of decoding and scanning the same full image again.
      const composited = passportFramePreviewFor === selectedPassportBg && passportFramePreview
        ? passportFramePreview
        : await (async () => {
        const cleanBase = detectedFramePreset
          ? await stripPassportFrame(passportOrTwoByTwoPhoto, detectedFramePreset)
          : await stripPassportFrame(passportOrTwoByTwoPhoto);
        return applyPassportBackground(cleanBase, preset.color, preset.label);
      })();
      const optimisticPhotos = [...photos];
      optimisticPhotos[0] = composited;
      const saved = await savePhotos(optimisticPhotos);
      if (!saved) return;
      setSelectedPassportBg(null);
      toast.success(`Frame color set to "${preset.label}"`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to apply background");
    } finally {
      setIsApplyingBg(false);
    }
  };

  // ── Strip whatever frame is currently detected on slot 1 ──
  const handleResetPassportFrame = async () => {
    if (!passportOrTwoByTwoPhoto) return;
    try {
      setIsApplyingBg(true);
      const stripped = await stripPassportFrame(passportOrTwoByTwoPhoto);
      if (stripped === passportOrTwoByTwoPhoto) {
        toast("No frame detected on this photo");
        return;
      }
      const next = [...photos];
      next[0] = stripped;
      const saved = await savePhotos(next);
      if (!saved) return;
      setSelectedPassportBg(null);
      setPassportFramePreview("");
      setPassportFramePreviewFor(null);
      toast.success("Frame removed");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to remove frame");
    } finally {
      setIsApplyingBg(false);
    }
  };

  const saveVideoLink = async () => {
    try {
      setIsMediaSaving(true);
      const response = await fetch(`/api/maids/${encodeURIComponent(maid.referenceCode)}/video`, {
        method: "PATCH", headers: { "Content-Type": "application/json", ...getAgencyAdminAuthHeaders() },
        body: JSON.stringify({ videoDataUrl: videoLinkDraft.trim() }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string; maid?: MaidProfile };
      if (!response.ok || !data.maid) throw new Error(data.error || "Failed to update video link");
      setMaid(data.maid); toast.success("Video link updated"); setIsVideoModalOpen(false);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Failed to update video link"); }
    finally { setIsMediaSaving(false); }
  };

  const detailRows: Array<[string, string]> = [
    ["Maid Name", maid.fullName],
    ["Ref. Code", maid.referenceCode],
    ["Type", maid.type],
    ["Nationality", maid.nationality],
    ["Category", String((agencyContact["indianMaidCategory"] ?? introduction["indianMaidCategory"] ?? skillsPreferences["indianMaidCategory"] ?? "N/A") as string | number | boolean)],
    ["Date of Birth", formatDate(maid.dateOfBirth)],
    ["Place of Birth", maid.placeOfBirth],
    ["Height / Weight", `${maid.height}cm / ${maid.weight}kg`],
    ["Religion", maid.religion],
    ["Marital Status", maid.maritalStatus],
    ["Children", String(maid.numberOfChildren)],
    ["Siblings (total)", String(maid.numberOfSiblings)],
    ["Brothers", String(fdwIntake.numberOfBrothers ?? "N/A")],
    ["Sisters", String(fdwIntake.numberOfSisters ?? "N/A")],
    ["Rank in family", String(fdwIntake.familyBirthOrder ?? "N/A")],
    ["Home Address", maid.homeAddress],
    ["Repatriation Airport", maid.airportRepatriation],
    ["Education", maid.educationLevel],
    ["Home Contact No.", String(agencyContact.homeCountryContactNumber || "N/A")],
  ];

  const medicalRows: Array<[string, string]> = [
    ["Allergies", String(introduction.allergies || "N/A")],
    ["Disabilities", String(introduction.physicalDisabilities || "N/A")],
    ["Dietary", String(introduction.dietaryRestrictions || "N/A")],
    ["Food Handling", String(introduction.foodHandlingPreferences || "N/A")],
    ["Other Illnesses", String(introduction.otherIllnesses || "N/A")],
    ["Remarks", String(introduction.otherRemarks || "N/A")],
  ];

  const availabilityRows: Array<[string, string]> = [
    ["Available From", String(introduction.availability || "N/A")],
    ["Contract Ends", String(introduction.contractEnds || "N/A")],
    ["Present Salary", String(introduction.presentSalary || "N/A")],
    ["Expected Salary", String(introduction.expectedSalary || "N/A")],
    ["Offday Comp.", String(introduction.offdayCompensation || "N/A")],
    ["Off-days/Month", String(skillsPreferences.offDaysPerMonth || "N/A")],
    ["Avail. Remark", String(skillsPreferences.availabilityRemark || "N/A")],
  ];

  const privateRows: Array<[string, string]> = [
    ["Passport No.", String(agencyContact.passportNo || "N/A")],
    ["Ages of Children", String(introduction.agesOfChildren || "N/A")],
    ["Maid Loan", String(introduction.maidLoan || "N/A")],
    ["Private Info", String(skillsPreferences.privateInfo || "N/A")],
  ];

  const additionalFdwRows = ([
    ["Landed house", String(fdwIntake.canWorkInLandedHouse ?? "")],
    ["Indian family", String(fdwIntake.canWorkForIndianFamily ?? "")],
    ["Vegetarian family", String(fdwIntake.canWorkForVegetarianFamily ?? "")],
    ["Two-year contract", String(fdwIntake.willingTwoYearContract ?? "")],
    ["Children's ages when joining in Singapore", String(fdwIntake.sgExperienceChildrenAgesAtJoining ?? "")],
    ["Singapore household background", String(fdwIntake.sgExperienceFamilyType ?? "")],
    ["Singapore household food preference", String(fdwIntake.sgExperienceFoodType ?? "")],
  ] satisfies Array<[string, string]>).filter(([, value]) => value.trim());

  /* ── nav link styles ── */
  const navLink = "text-blue-700 underline text-sm font-medium cursor-pointer hover:text-blue-900 transition-colors whitespace-nowrap";
  const navSep = <span className="text-black select-none mx-1.5 text-sm">|</span>;

  return (
    <div className="page-container max-w-[1100px] text-black">

      {/* ── Lightbox ── */}
      {lightboxPhoto && (
        <div role="dialog" aria-modal="true" aria-label="Photo viewer" className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm" onClick={() => setLightboxPhoto(null)}>
          <div className="relative" onClick={(e) => e.stopPropagation()}>
            <img src={lightboxPhoto} alt="Full size" className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain" />
            <button type="button" aria-label="Close" className="absolute -top-3 -right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black text-xs font-bold shadow" onClick={() => setLightboxPhoto(null)}>✕</button>
          </div>
        </div>
      )}

      {/* ── Edit/Delete Maid header + Search Bar ── */}
      <div className="mb-4">
        {/* Header row: icon + title */}
        <div className="flex items-center justify-center gap-3 mb-3">
          <div className="relative shrink-0 w-14 h-14">
            <svg viewBox="0 0 56 56" xmlns="http://www.w3.org/2000/svg" className="absolute inset-0 w-full h-full">
              <circle cx="22" cy="14" r="10" fill="#5a3e2b" />
              <ellipse cx="22" cy="36" rx="14" ry="12" fill="#5a3e2b" />
              <circle cx="36" cy="36" r="10" fill="none" stroke="#cc2200" strokeWidth="3.5" />
              <line x1="43" y1="43" x2="51" y2="51" stroke="#cc2200" strokeWidth="4" strokeLinecap="round" />
              <circle cx="33" cy="33" r="2.5" fill="white" fillOpacity="0.4" />
            </svg>
          </div>
          <h1
            className="text-2xl font-bold text-black"
            style={{ fontFamily: "Tahoma, MS Sans Serif, sans-serif" }}
          >
            Edit/Delete Maid
          </h1>
        </div>

        {/* Search row */}
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1" ref={replaceRef}>
          <label
            className="text-sm text-black select-none"
            style={{ fontFamily: "Tahoma, MS Sans Serif, sans-serif" }}
          >
            Maid name or Code:
          </label>
          <div className="relative flex items-center">
            <Search className="absolute left-1.5 h-3.5 w-3.5 text-gray-500 pointer-events-none" />
            <input
              type="text"
              value={replaceSearch}
              onChange={(e) => {
                setReplaceSearch(e.target.value);
                if (!e.target.value.trim()) setShowReplaceResults(false);
              }}
              onKeyDown={(e) => { if (e.key === "Enter") void handleReplaceSearch(); }}
              className="text-sm text-black pl-6 pr-1.5 py-[2px] w-52 bg-white focus:outline-none"
              style={{
                border: "2px inset #808080",
                boxShadow: "inset 1px 1px 2px rgba(0,0,0,0.2)",
                fontFamily: "Tahoma, MS Sans Serif, sans-serif",
              }}
            />

            {/* Results dropdown */}
            {showReplaceResults && (
              <div className="absolute left-0 top-full z-50 w-80 border border-gray-400 bg-white shadow-lg max-h-72 overflow-y-auto"
                style={{ borderColor: "#808080" }}
              >
                {isReplaceSearching ? (
                  <div className="px-3 py-2 text-sm text-black">Searching…</div>
                ) : replaceResults.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-black">No results found.</div>
                ) : (
                  replaceResults.map((result) => {
                    const thumb =
                      Array.isArray(result.photoDataUrls) && result.photoDataUrls.length > 0
                        ? result.photoDataUrls[0]
                        : result.photoDataUrl ?? null;
                    return (
                      <button
                        key={result.referenceCode}
                        type="button"
                        onClick={() => handleSelectReplace(result.referenceCode)}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#0a246a] hover:text-white border-b border-gray-100 last:border-b-0 group"
                      >
                        <div className="h-10 w-8 shrink-0 overflow-hidden border border-gray-200 bg-gray-100 flex items-center justify-center">
                          {thumb
                            ? <img src={thumb} alt={result.fullName} className="h-full w-full object-contain" />
                            : <span className="text-[9px] text-gray-400 text-center leading-tight">No photo</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold truncate">{result.fullName}</p>
                          <p className="text-xs opacity-70">
                            {result.referenceCode}
                            {result.nationality ? ` · ${result.nationality}` : ""}
                            {result.type ? ` · ${result.type}` : ""}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* Classic Windows "Search" button */}
          <button
            type="button"
            onClick={() => void handleReplaceSearch()}
            disabled={isReplaceSearching || !replaceSearch.trim()}
            className="text-black text-sm px-4 py-[2px] disabled:opacity-50 disabled:cursor-not-allowed active:translate-y-px select-none"
            style={{
              fontFamily: "Tahoma, MS Sans Serif, sans-serif",
              background: "linear-gradient(to bottom, #f5f5f5, #e0e0e0)",
              border: "1px solid #808080",
              boxShadow: "inset 1px 1px 0 #ffffff, inset -1px -1px 0 #7a7a7a, 1px 1px 0 #000000",
              minWidth: 64,
            }}
          >
            {isReplaceSearching ? "Searching…" : "Search"}
          </button>
        </div>
      </div>

      {/* ══════════════════════════════════════════════
          PROFILE CONTENT
      ══════════════════════════════════════════════ */}
      <div
        className="mx-auto w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:p-7 [&_.text-sm]:text-base [&_.text-xs]:text-base"
        style={{
          boxShadow: "0 8px 28px rgba(15, 23, 42, 0.06)",
          maxWidth: "100%",
        }}
      >
        {/* ── Top Navigation Bar ── */}
        <div className="mb-6 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="flex flex-wrap items-center gap-y-1.5 md:flex-nowrap md:gap-y-0">
            <button
              type="button"
              onClick={() => void handleBringToTop()}
              className={`${navLink} ${isBringingToTop ? "opacity-60 cursor-wait" : ""}`}
            >
              {isBringingToTop ? "Moving to Top…" : "Bring this Maid to Top"}
            </button>
            {navSep}
            <button type="button" onClick={handleBack} className={navLink}>View All Maids</button>
            {navSep}
            <button type="button" onClick={handleOpenEditWindow} className={navLink}>Edit This Maid</button>
            {navSep}
            {navSep}
            <button type="button" onClick={handleOpenManagePhotos} className={navLink}>Manage Photos</button>
            {navSep}
            <button type="button" onClick={() => setIsVideoModalOpen(true)} className={navLink}>YouTube Video</button>
            {navSep}
            <button
              type="button"
              onClick={() => setShowTagsPanel((current) => !current)}
              className={`${navLink} ${showTagsPanel ? "text-blue-700" : ""}`}
            >
              Tags
            </button>
            {navSep}
            <button
              type="button"
              onClick={() => setIsDeleteDialogOpen(true)}
              className="text-red-600 underline text-sm font-medium cursor-pointer hover:text-red-800 transition-colors whitespace-nowrap"
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </button>
          </div>
        </div>

        {showTagsPanel && (
          <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
              <p className="font-bold text-emerald-700">Make this maid stand out</p>
              <p className="mt-1 text-sm text-slate-700">
                Tick tags that apply — saved tags help agencies search and promote this profile.
              </p>
            </div>

            <div className="space-y-5">
              {MAID_TAG_GROUPS.map((group) => (
                <div key={group.label}>
                  <p className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500">
                    {group.label}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {group.tags.map((tag) => {
                      const Icon = tag.icon;
                      const active = selectedTags.includes(tag.label);
                      return (
                        <button
                          key={tag.label}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleTag(tag.label)}
                          className={`inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-semibold transition ${
                            active
                              ? "border-emerald-500 bg-emerald-100 text-emerald-800"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                          }`}
                        >
                          <Icon className={`h-4 w-4 ${active ? "text-emerald-600" : "text-slate-500"}`} />
                          {tag.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <Button
                type="button"
                onClick={() => void handleSaveTags()}
                disabled={isSavingTags}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                {isSavingTags ? "Saving…" : "Save tags"}
              </Button>
            </div>
          </div>
        )}

        {/* ── Profile media and contact ── */}
        <div className="mb-6 grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
          <div className="space-y-4">
          {/* Video */}
          <div className={`relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50 ${youtubeEmbedUrl || maid.videoDataUrl ? "aspect-video shadow-sm" : ""}`}>
            {youtubeEmbedUrl ? (
              <iframe className="absolute inset-0 h-full w-full" src={youtubeEmbedUrl} title="YouTube video"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
            ) : maid.videoDataUrl ? (
              <video controls className="absolute inset-0 h-full w-full object-cover" src={maid.videoDataUrl} />
            ) : (
              <div className="flex flex-col items-start gap-3 p-4">
                <p className="text-base text-black leading-relaxed">
                  It appears that you do not have a video on-line for this maid. You can upload a video file to accompany this maid.
                </p>
                <button
                  onClick={() => setIsVideoModalOpen(true)}
                  className="text-blue-700 underline text-base font-medium hover:text-blue-900 transition-colors"
                >
                  Click here to upload the video file for this maid.
                </button>
              </div>
            )}
          </div>

          {/* Agency contact */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-2 flex items-start justify-between gap-4">
              <p className="text-base font-bold text-slate-900 leading-snug">Agency contact</p>
              <img
                src={String(agencyContact.logoUrl || "/maid_agency_logo_81.jpg")}
                alt={`${String(agencyContact.companyName || "Agency")} logo`}
                className="h-12 max-w-36 shrink-0 object-contain"
              />
            </div>
            <p className="text-sm font-semibold text-slate-800 leading-snug">
              {String(agencyContact.companyName || "At The Agency (formerly Rinzin Agency Pte. Ltd)")}
            </p>
            <p className="text-sm text-slate-600">License No.: {String(agencyContact.licenseNo || "25C3114")}</p>
            <p className="mt-2 text-sm text-slate-700">
              Please call <span className="font-bold">{String(agencyContact.contactPerson || "Bala/Ricky")}</span>
            </p>
            <p className="text-sm text-slate-700">
              <a href={`tel:${String(agencyContact.phone || "+65 8073 0757").replace(/[^+\d]/g, "")}`} className="font-bold text-blue-700 hover:underline">{String(agencyContact.phone || "+65 8073 0757")}</a>
            </p>
          </div>
          </div>

          {/* Photos and PDF download */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Maid photos</h2>
            <div className="flex flex-wrap items-start gap-3">

              {/* Slot 1: Passport Size */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  disabled={!passportOrTwoByTwoPhoto}
                  onClick={() => passportOrTwoByTwoPhoto && setLightboxPhoto(passportOrTwoByTwoPhoto)}
                  className="group relative flex h-44 w-32 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 transition hover:border-blue-400 disabled:cursor-default"
                >
                  {passportOrTwoByTwoPhoto ? (
                    <>
                      <img src={passportOrTwoByTwoPhoto} alt="passport" className="h-full w-full object-contain" />
                      <span className="absolute inset-0 flex items-end justify-center bg-black/20 pb-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="rounded bg-black/60 px-1.5 py-0.5 text-xs text-white">View</span>
                      </span>
                    </>
                  ) : (
                    <span className="text-sm text-black">No photo</span>
                  )}
                </button>
              </div>

              {/* Slot 2: Full body */}
              <div className="flex flex-col items-center gap-1">
                <button
                  type="button"
                  disabled={!fullBodyPhoto}
                  onClick={() => fullBodyPhoto && setLightboxPhoto(fullBodyPhoto)}
                  className="group relative flex h-60 w-32 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 transition hover:border-blue-400 disabled:cursor-default"
                >
                  {fullBodyPhoto ? (
                    <>
                      <img src={fullBodyPhoto} alt="full body" className="h-full w-full object-contain" />
                      <span className="absolute inset-0 flex items-end justify-center bg-black/20 pb-1 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="rounded bg-black/60 px-1.5 py-0.5 text-xs text-white">View</span>
                      </span>
                    </>
                  ) : (
                    <span className="text-sm text-black">No photo</span>
                  )}
                </button>
              </div>
            </div>
            {/* ── end photo pair ── */}

            <button
              type="button"
              onClick={() => void handleOpenPdfPreview()}
              disabled={isPreparingPdf}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-base font-semibold text-white transition hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
            >
              {isPreparingPdf ? <span className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Eye className="h-5 w-5 shrink-0" />}
              {isPreparingPdf ? "Preparing PDF preview…" : "View Maid Bio-data PDF"}
            </button>
          </div>
        </div>

        {/* ── Personal Details + Other Info ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)] mb-5">
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <SectionHeader>Personal Details</SectionHeader>
            <div className="grid grid-cols-[minmax(110px,0.45fr)_minmax(0,1fr)] p-4">
              {detailRows.map(([label, value]) => <KVRow key={label} label={label} value={value} />)}
              <p className="py-1.5 pr-3 text-sm font-bold text-black border-b border-dashed border-muted/60">Languages</p>
              <div className="py-1.5 text-sm text-black border-b border-dashed border-muted/60 space-y-1">
                {fixedLanguages.map(([lang, level]) => (
                  <div key={lang} className="flex items-center justify-between gap-3">
                    <span className="font-medium">{lang}</span>
                    <LanguageRating level={level} />
                  </div>
                ))}
                {otherLanguages.length > 0 && (
                  <button type="button" className="text-blue-700 underline text-sm hover:text-blue-900" onClick={() => setShowOtherLanguages((p) => !p)}>
                    {showOtherLanguages ? "Hide others" : `+${otherLanguages.length} more`}
                  </button>
                )}
                {showOtherLanguages && otherLanguages.map(([lang, level]) => (
                  <div key={lang} className="flex items-center justify-between gap-3">
                    <span>{lang}</span>
                    <LanguageRating level={level} />
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <SectionHeader>Other Information</SectionHeader>
              <div className="p-3 space-y-2">
                {availabilityRemarkItems.map((item) => {
                  const yes = item.keys.some((key) => Boolean(otherInformation[key]));
                  return (
                    <div key={item.label} className="flex items-center justify-between gap-2">
                      <span className="text-sm text-black">{item.label}</span>
                      <YesNoBadge yes={yes} />
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
              <SectionHeader>Availability</SectionHeader>
              <div className="grid grid-cols-[auto_1fr] p-3">
                {availabilityRows.map(([label, value]) => <KVRow key={label} label={label} value={value} />)}
              </div>
            </div>
          </div>
        </div>

        {/* ── Skills Table ── */}
        {additionalFdwRows.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden mb-5">
            <SectionHeader>Additional FDW Intake Details</SectionHeader>
            <div className="grid grid-cols-[minmax(160px,0.45fr)_minmax(0,1fr)] p-4">
              {additionalFdwRows.map(([label, value]) => <KVRow key={label} label={label} value={value} />)}
            </div>
          </div>
        )}

        <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden mb-5">
          <SectionHeader>Maid Skills</SectionHeader>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/30 text-sm font-bold uppercase tracking-wide text-black">
                  <th className="px-4 py-3 text-left">Area of Work</th>
                  <th className="px-4 py-3 text-center w-24">Willing</th>
                  <th className="px-4 py-3 text-center w-40">
                    Experience<br />
                    <span className="font-normal normal-case text-sm text-black">If yes, no. of years</span>
                  </th>
                  <th className="px-4 py-3 text-center w-44">
                    Evaluation<br />
                    <span className="font-normal normal-case text-sm text-black">Stars out of 5</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y text-sm">
                {workAreas
                  .filter(([, config]) => {
                    const ev = String(config.evaluation || "").trim();
                    return Boolean(config.willing || config.experience || (ev && ev !== "-" && ev !== "N.A."));
                  })
                  .map(([area, config]) => {
                    const rawAge = String(workAreaNotes["Care of infants/children"] || "").trim();
                    const formattedAge = rawAge ? rawAge.replace(/\s*-\s*/g, "–") : "";
                    const needsYears = formattedAge && !/year/i.test(formattedAge);
                    const areaLabel = area === "Care of infants/children" && formattedAge
                      ? `Care of infants/children (${formattedAge}${needsYears ? " years" : ""})`
                      : area;
                    const yrs = String(config.yearsOfExperience || "").trim();
                    return (
                      <tr key={area} className="hover:bg-gray-50">
                        <td className="px-4 py-2.5 text-black">{areaLabel}</td>
                        <td className="px-4 py-2.5 text-center"><YesNoBadge yes={Boolean(config.willing)} /></td>
                        <td className="px-4 py-2.5 text-center">
                          <div className="flex flex-col items-center gap-1">
                            <YesNoBadge yes={Boolean(config.experience)} />
                            {config.experience && yrs && (
                              <span className="text-sm text-black">{yrs} {Number(yrs) === 1 ? "year" : "years"}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-center">
                          <StarDisplay evaluation={config.evaluation} />
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── Cooking / Other Skill Notes ── */}
        {(workAreaNotes["Cooking"] || workAreaNotes["Other Skill"]) && (
          <div className="grid gap-3 sm:grid-cols-2 mb-4">
            {workAreaNotes["Cooking"] && (
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <SectionHeader>Cooking Notes</SectionHeader>
                <p className="p-3 text-sm whitespace-pre-wrap text-black">{workAreaNotes["Cooking"]}</p>
              </div>
            )}
            {workAreaNotes["Other Skill"] && (
              <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                <SectionHeader>Other Skill Notes</SectionHeader>
                <p className="p-3 text-sm whitespace-pre-wrap text-black">{workAreaNotes["Other Skill"]}</p>
              </div>
            )}
          </div>
        )}

        {/* ── Employment History ── */}
        {employment.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden mb-5">
            <SectionHeader>Employment History</SectionHeader>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/30 text-sm font-bold uppercase tracking-wide text-black">
                    {["From","To","Country","Employer","Duties","Remarks"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y text-sm">
                  {employment.map((e, i) => {
                    const row = e as Record<string, string>;
                    const displayEmploymentYear = (value?: string) => {
                      const trimmed = value?.trim() ?? "";
                      if (!trimmed) return "\u2014";
                      const year = trimmed.match(/^(?:\d{1,2}\/\d{1,2}\/)?(\d{4})$/)?.[1] ?? trimmed.match(/^(\d{4})(?:-\d{2}-\d{2})$/)?.[1];
                      if (year) return year;
                      const parsed = new Date(trimmed);
                      return Number.isNaN(parsed.getTime()) ? trimmed : String(parsed.getFullYear());
                    };
                    return (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-4 py-2 whitespace-nowrap text-black">{displayEmploymentYear(row.from)}</td>
                        <td className="px-4 py-2 whitespace-nowrap text-black">{displayEmploymentYear(row.to)}</td>
                        <td className="px-4 py-2 text-black">{row.country || "—"}</td>
                        <td className="px-4 py-2 text-black">{row.employer || "—"}</td>
                        <td className="px-4 py-2 text-black">{row.duties || "—"}</td>
                        <td className="px-4 py-2 text-black">{row.remarks || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ── Medical / Private ── */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-5">
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <SectionHeader>Medical / Dietary</SectionHeader>
            <div className="grid grid-cols-[minmax(110px,0.45fr)_minmax(0,1fr)] p-4">
              {medicalRows.map(([label, value]) => <KVRow key={label} label={label} value={value} />)}
            </div>
            {Object.keys(pastIllnesses).length > 0 && (
              <div className="border-t p-3">
                <p className="text-sm font-bold uppercase tracking-widest text-black mb-2">Past Illnesses</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(pastIllnesses).map(([illness, value]) => (
                    <div key={illness} className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-black">{pastIllnessDisplayName[illness] ?? illness}</span>
                      <YesNoBadge yes={Boolean(value)} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/30 shadow-sm overflow-hidden">
            <SectionHeader>Private Information</SectionHeader>
            <div className="grid grid-cols-[minmax(110px,0.45fr)_minmax(0,1fr)] p-4">
              {privateRows.map(([label, value]) => <KVRow key={label} label={label} value={value} />)}
            </div>
          </div>
        </div>

        {/* ── Introductions ── */}
        <div className={`grid grid-cols-1 gap-4 mb-5 ${canViewPrivateIntro ? "lg:grid-cols-2" : ""}`}>
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <SectionHeader>Public Introduction</SectionHeader>
            <p className="p-4 text-sm whitespace-pre-wrap text-black leading-relaxed">
              {String(introduction.publicIntro || "No public introduction added yet.")}
            </p>
          </div>
          {canViewPrivateIntro && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/30 shadow-sm overflow-hidden">
              <SectionHeader>Private Introduction</SectionHeader>
              <p className="p-4 text-sm whitespace-pre-wrap text-black leading-relaxed">
                {String(introduction.intro || "—")}
              </p>
            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm text-slate-500">
          <span>Last updated: {formatDate(maid.updatedAt)}</span>
          <span>Hits: 1</span>
        </div>

      </div>
      {/* ══ end bond paper ══ */}

      {/* ── Delete Dialog ── */}
      <Dialog open={isPdfPreviewOpen} onOpenChange={(open) => { if (!open) closePdfPreview(); }}>
        <DialogContent className="max-w-6xl gap-0 overflow-hidden p-0" style={{ width: "min(96vw, 1100px)" }}>
          <DialogHeader className="flex flex-row items-center justify-between gap-4 border-b px-5 py-4 pr-14 text-left sm:px-6 sm:pr-16">
            <div>
              <DialogTitle className="text-lg font-bold text-slate-900">Bio-data PDF preview</DialogTitle>
              <DialogDescription className="mt-1 text-sm text-slate-600">
                Review {maid.fullName}’s bio-data before downloading.
              </DialogDescription>
            </div>
            {pdfPreviewUrl && (
              <Button asChild className="shrink-0">
                <a
                  href={pdfPreviewUrl}
                  download={`${(maid.referenceCode || maid.fullName || "maid").replace(/[^\w.-]+/g, "-")}-bio-data.pdf`}
                >
                  <Download className="mr-2 h-4 w-4" />Download PDF
                </a>
              </Button>
            )}
          </DialogHeader>
          <div className="bg-slate-100 p-2 sm:p-4">
            {pdfPreviewUrl ? (
              <iframe
                src={pdfPreviewUrl}
                title={`Bio-data PDF preview for ${maid.fullName}`}
                className="h-[72vh] min-h-[420px] w-full rounded-md border border-slate-300 bg-white"
              />
            ) : (
              <div className="flex h-[50vh] items-center justify-center text-sm text-slate-600">Preparing PDF preview…</div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isDeleteDialogOpen} onOpenChange={(open) => { if (!isDeleting) setIsDeleteDialogOpen(open); }}>
        <DialogContent className="max-w-sm p-0 overflow-hidden">
          <div className="bg-red-50 px-6 pt-6 pb-4 text-center border-b border-red-200">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-red-100 ring-4 ring-red-50">
              <AlertTriangle className="h-5 w-5 text-red-600" />
            </div>
            <DialogTitle className="text-base font-bold text-black">Delete this profile?</DialogTitle>
            <DialogDescription className="mt-1 text-sm text-black">
              <span className="font-bold">{maid.fullName}</span>{" "}
              <span className="font-mono text-sm">({maid.referenceCode})</span>
            </DialogDescription>
          </div>
          <div className="px-6 py-4 space-y-3">
            <p className="text-sm font-bold uppercase tracking-widest text-red-600">This will permanently remove:</p>
            <div className="space-y-1.5">
              {["All bio-data and personal information","Uploaded photos and video link","Employment history and skill records","This action cannot be undone"].map((item, i) => (
                <div key={item} className="flex items-start gap-2.5 text-sm text-black">
                  <span className={`mt-1.5 h-1.5 w-1.5 rounded-full shrink-0 ${i === 3 ? "bg-red-600" : "bg-red-300"}`} />
                  <span className={i === 3 ? "font-bold text-red-600" : ""}>{item}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex gap-2 border-t bg-gray-50 px-6 py-4">
            <Button variant="outline" className="flex-1 text-sm font-medium" onClick={() => setIsDeleteDialogOpen(false)} disabled={isDeleting}>Cancel</Button>
            <Button variant="destructive" className="flex-1 text-sm font-medium" disabled={isDeleting} onClick={() => void handleDelete()}>
              {isDeleting
                ? <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />Deleting…</span>
                : "Yes, delete permanently"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <SendMaidToClientDialog maid={maid} open={isThroughAgencyDialogOpen} onOpenChange={setIsThroughAgencyDialogOpen} actionType="interested" onSuccess={(u) => setMaid(u)} />
      <SendMaidToClientDialog maid={maid} open={isDirectHireDialogOpen} onOpenChange={setIsDirectHireDialogOpen} actionType="direct_hire" onSuccess={(u) => setMaid(u)} />
      <SendMaidToClientDialog maid={maid} open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen} actionType="rejected" onSuccess={(u) => setMaid(u)} />

      {/* ══════════════════════════════════════════════════════════════════════
          MANAGE PHOTOS DIALOG — redesigned
          - wider canvas, two-column working area on desktop
          - image containers hug the photo's own aspect ratio (no dead box space)
          - dark, readable text throughout (slate-800/900 instead of light grays)
          - punchier header + frame-picker cards with a teal/amber accent
      ══════════════════════════════════════════════════════════════════════ */}
      <Dialog open={isManagePhotosOpen} onOpenChange={setIsManagePhotosOpen}>
        <DialogContent
          className="p-0 overflow-hidden gap-0 [&>button]:hidden"
          style={{ borderRadius: 16, maxWidth: "min(96vw, 1100px)", width: "96vw" }}
        >
          {/* Custom close button — high contrast, always visible against the
              dark gradient header (the default Radix close button is hidden
              above via [&>button]:hidden since it was low-contrast here). */}
          <button
            type="button"
            onClick={() => setIsManagePhotosOpen(false)}
            aria-label="Close manage photos dialog"
            className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-900 shadow-lg ring-2 ring-white/40 transition-transform hover:scale-105 hover:bg-amber-300 active:scale-95"
          >
            <X className="h-5 w-5" strokeWidth={2.75} />
          </button>

          {/* Header */}
          <div
            className="flex items-center justify-between gap-4 px-7 py-5 pr-16"
            style={{ background: "linear-gradient(120deg, #0E4E5E 0%, #115a6b 55%, #0a3c48 100%)" }}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
                <Camera className="h-5.5 w-5.5 text-amber-300" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
                  Manage Photos
                  <Sparkles className="h-4 w-4 text-amber-300" />
                </DialogTitle>
                <DialogDescription className="text-[12px] text-teal-50/90 mt-0.5 font-medium">
                  Upload a passport-size photo and a full-body photo.
                </DialogDescription>
              </div>
            </div>

            {/* photo count pill */}
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="text-[11px] font-bold text-white/90 tabular-nums">
                {photos.slice(0, 2).filter((p) => !isEmptySlot(p)).length}/2 photos
              </span>
              <div className="flex gap-1 items-center">
                {Array.from({ length: 2 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-2 w-6 rounded-full transition-colors"
                    style={{ background: i < photos.filter((p) => !isEmptySlot(p)).length ? "#FCD34D" : "rgba(255,255,255,0.18)" }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-y-auto bg-slate-50" style={{ maxHeight: "calc(90vh - 88px)" }}>
            <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-5 p-6">

              {/* ══ LEFT COLUMN: fixed photo slots (passport + full body) ══ */}
              <div className="flex flex-col gap-5">

                {/* Slot 1 — Passport preview */}
                <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-widest text-teal-700 mb-3">
                    Slot 1 · Passport Size
                  </p>
                  <div className="flex items-center gap-4">
                    {/* Image container hugs the photo's own aspect ratio */}
                    <div
                      className="group relative shrink-0 overflow-hidden rounded-xl bg-slate-900/5"
                      style={{
                        width: 128,
                        aspectRatio: passportOrTwoByTwoPhoto ? undefined : "100 / 125",
                        border: passportOrTwoByTwoPhoto ? "1px solid #e2e8f0" : "2px dashed #cbd5e1",
                        boxShadow: passportOrTwoByTwoPhoto ? "0 2px 8px rgba(15,23,42,0.10)" : "none",
                      }}
                    >
                      {passportOrTwoByTwoPhoto ? (
                        <>
                          <img src={passportFramePreview || passportOrTwoByTwoPhoto} alt="passport frame preview" className="block h-auto w-full" />
                          {selectedPassportBg && isPreparingFramePreview && (
                            <span className="absolute inset-x-1 bottom-1 rounded bg-slate-950/75 px-1 py-1 text-center text-[9px] font-bold text-white">Preparing preview…</span>
                          )}
                          <button
                            type="button"
                            disabled={isMediaSaving}
                            onClick={() => void removePhotoAt(0)}
                            className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-slate-900/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                            aria-label="Remove passport photo"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-slate-400">
                          <Camera className="h-7 w-7" />
                          <span className="text-[10px] font-bold">No photo</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 flex-1 min-w-0">
                      <label className="cursor-pointer">
                        <span
                          className={`flex items-center justify-center gap-1.5 text-[12px] font-bold py-2 rounded-lg transition-colors ${
                            passportOrTwoByTwoPhoto
                              ? "bg-slate-100 text-slate-800 hover:bg-slate-200"
                              : "bg-amber-400 text-slate-900 hover:bg-amber-500"
                          }`}
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                          </svg>
                          {passportOrTwoByTwoPhoto ? "Replace photo" : "Upload photo"}
                        </span>
                        <input type="file" accept="image/*" className="sr-only" disabled={isMediaSaving} onChange={(e) => { const file = e.target.files?.[0]; e.currentTarget.value = ""; replacePhotoAt(0, file); }} />
                      </label>
                      <span className="text-[11px] font-medium text-slate-500">240 × 300 px · JPG/PNG</span>
                      {selectedPassportBg ? (
                        <span className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-800">
                          <Eye className="h-3 w-3" /> {PASSPORT_BACKGROUNDS.find((item) => item.id === selectedPassportBg)?.label} preview
                        </span>
                      ) : detectedFramePreset && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-1 w-fit">
                          <Check className="h-3 w-3" /> {detectedFramePreset.label} applied
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Slot 2 — Full body preview */}
                <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-4">
                  <p className="text-[11px] font-extrabold uppercase tracking-widest text-teal-700 mb-3">
                    Slot 2 · Full Body
                  </p>
                  <div className="flex items-center gap-4">
                    <div
                      className="group relative shrink-0 overflow-hidden rounded-xl bg-slate-900/5"
                      style={{
                        width: 100,
                        aspectRatio: "240 / 400",
                        border: fullBodyPhoto ? "1px solid #e2e8f0" : "2px dashed #cbd5e1",
                        boxShadow: fullBodyPhoto ? "0 2px 8px rgba(15,23,42,0.10)" : "none",
                      }}
                    >
                      {fullBodyPhoto ? (
                        <>
                          <img src={fullBodyPhoto} alt="full body" className="absolute inset-0 h-full w-full object-contain" />
                          <button
                            type="button"
                            disabled={isMediaSaving}
                            onClick={() => void removePhotoAt(1)}
                            className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-slate-900/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
                            aria-label="Remove full body photo"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 text-slate-400">
                          <Camera className="h-7 w-7" />
                          <span className="text-[10px] font-bold">No photo</span>
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 flex-1 min-w-0">
                      <label className="cursor-pointer">
                        <span
                          className={`flex items-center justify-center gap-1.5 text-[12px] font-bold py-2 rounded-lg transition-colors ${
                            fullBodyPhoto
                              ? "bg-slate-100 text-slate-800 hover:bg-slate-200"
                              : "bg-amber-400 text-slate-900 hover:bg-amber-500"
                          }`}
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                          </svg>
                          {fullBodyPhoto ? "Replace photo" : "Upload photo"}
                        </span>
                        <input type="file" accept="image/*" className="sr-only" disabled={isMediaSaving} onChange={(e) => { const file = e.target.files?.[0]; e.currentTarget.value = ""; replacePhotoAt(1, file); }} />
                      </label>
                      <span className="text-[11px] font-medium text-slate-500">240×400 px · JPG/PNG</span>
                    </div>
                  </div>
                </div>

              </div>

              {/* ══ RIGHT COLUMN: frame picker, maximized ══ */}
              <div className="rounded-2xl bg-white border border-slate-200 shadow-sm p-5 flex flex-col">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[13px] font-extrabold text-slate-900">Passport Frame</p>
                  {!passportOrTwoByTwoPhoto && (
                    <span className="text-[11px] font-semibold text-amber-600 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5">
                      Upload a passport photo first
                    </span>
                  )}
                </div>
                <p className="text-[12px] font-medium text-slate-500 mb-4">
                  Pick a frame color to composite onto the passport photo, matching the agency's physical card.
                </p>

                {/* Frame cards — larger, punchier grid */}
                <div className="grid gap-4 mb-5 overflow-y-auto pr-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", maxHeight: "min(48vh, 420px)" }}>
                  {PASSPORT_BACKGROUNDS.map((bg) => {
                    const isSelected = selectedPassportBg === bg.id;
                    const isCurrentlyApplied = detectedFramePreset?.id === bg.id;
                    const textColor = "#111111";
                    return (
                      <button
                        key={bg.id}
                        type="button"
                        disabled={!passportOrTwoByTwoPhoto || isApplyingBg || isMediaSaving}
                        onClick={() => setSelectedPassportBg(isSelected ? null : bg.id)}
                        className="flex flex-col items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed group"
                        title={bg.label}
                      >
                        <div
                          style={{
                            width: "100%",
                            aspectRatio: PASSPORT_FRAME_ASPECT_RATIO,
                            background: bg.color,
                            border: isSelected ? "3px solid #0E4E5E" : "1.5px solid #cbd5e1",
                            outline: isSelected ? "3px solid #FCD34D" : "none",
                            outlineOffset: "2px",
                            position: "relative",
                            borderRadius: 10,
                            boxShadow: isSelected
                              ? "0 6px 16px rgba(14,78,94,0.25)"
                              : "0 1px 3px rgba(0,0,0,0.12)",
                            transition: "all 0.15s",
                            overflow: "hidden",
                          }}
                          className="group-hover:-translate-y-0.5 group-hover:shadow-lg"
                        >
                          <div
                            style={{
                              position: "absolute",
                              bottom: 0,
                              left: 0,
                              right: 0,
                              height: PASSPORT_FRAME_LABEL_HEIGHT_RATIO,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              background: "#ffffff",
                              border: "1px solid #111111",
                              boxSizing: "border-box",
                            }}
                          >
                            <span
                              style={{
                                fontSize: bg.label.length > 12 ? 6 : bg.label.length > 9 ? 8 : 10,
                                fontWeight: 800,
                                textTransform: "uppercase",
                                letterSpacing: "0.03em",
                                color: textColor,
                                whiteSpace: "nowrap",
                                overflow: "visible",
                                maxWidth: "100%",
                                textAlign: "center",
                                fontFamily: 'Georgia, "Times New Roman", serif',
                                lineHeight: 1,
                                padding: "0 4px",
                              }}
                            >
                              {bg.label}
                            </span>
                          </div>
                          {isSelected && (
                            <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-teal-700 flex items-center justify-center shadow">
                              <Check className="w-3 h-3 text-white" />
                            </div>
                          )}
                          {isCurrentlyApplied && !isSelected && (
                            <div className="absolute top-1.5 right-1.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                          )}
                        </div>
                        <span className={`text-[11px] font-bold text-center leading-tight ${isSelected ? "text-teal-700" : "text-slate-700 group-hover:text-slate-900"}`}>
                          {bg.id}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Apply / Remove + status */}
                <div className="mt-auto flex flex-col gap-3 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                      type="button"
      disabled={!selectedPassportBg || passportFramePreviewFor !== selectedPassportBg || !passportFramePreview || isPreparingFramePreview || !passportOrTwoByTwoPhoto || isApplyingBg || isMediaSaving || isDetectingFrame}
                      onClick={() => void handleApplyPassportBg()}
                      className="inline-flex items-center gap-2 text-[13px] font-bold px-5 py-2.5 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                      style={{
                        background: selectedPassportBg ? "#0E4E5E" : "#e2e8f0",
                        color: selectedPassportBg ? "#fff" : "#94a3b8",
                        boxShadow: selectedPassportBg ? "0 4px 12px rgba(14,78,94,0.3)" : "none",
                        minWidth: 140,
                      }}
                    >
                      {isApplyingBg || isMediaSaving ? (
                        <><span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />{isApplyingBg ? "Applying…" : "Saving…"}</>
                      ) : (
                        <><Check className="w-4 h-4" />Apply Frame</>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={!hasAppliedFrame || isApplyingBg || isMediaSaving || isDetectingFrame}
                      onClick={() => void handleResetPassportFrame()}
                      className="inline-flex items-center gap-2 text-[13px] font-bold px-5 py-2.5 rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed border-2"
                      style={{
                        background: "#fff",
                        borderColor: hasAppliedFrame ? "#dc2626" : "#e2e8f0",
                        color: hasAppliedFrame ? "#dc2626" : "#94a3b8",
                        minWidth: 140,
                      }}
                    >
                      <RotateCcw className="w-4 h-4" />
                      Remove Frame
                    </button>
                  </div>

                  {selectedPassportBg && (
                    <p className="text-[12px] font-semibold text-slate-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      Will apply the{" "}
                      <span className="font-extrabold text-teal-700">
                        {PASSPORT_BACKGROUNDS.find((b) => b.id === selectedPassportBg)?.label}
                      </span>{" "}
                      frame and save automatically.
                    </p>
                  )}
                  {!selectedPassportBg && hasAppliedFrame && (
                    <p className="text-[12px] font-medium text-slate-500">
                      Currently applied:{" "}
                      <span className="font-bold text-emerald-700">{detectedFramePreset?.label}</span>.
                      Picking another frame replaces it — frames never stack.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-white border-t border-slate-200 flex justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsManagePhotosOpen(false)}
              disabled={isMediaSaving || isApplyingBg}
              className="text-sm font-bold text-slate-800 border-slate-300 hover:bg-slate-100 px-7 rounded-xl"
            >
              {isMediaSaving || isApplyingBg ? "Saving…" : "Close"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <MaidPhotoCropDialog
        file={photoCropRequest?.file ?? null}
        manualSlot={photoCropRequest?.index ?? 0}
        onCancel={() => setPhotoCropRequest(null)}
        onSave={(passportFile, fullBodyFile) => {
          const request = photoCropRequest;
          setPhotoCropRequest(null);
          if (request) void saveCroppedPhotos(passportFile, fullBodyFile);
        }}
        onManualUpload={(originalFile, slot) => {
          setPhotoCropRequest(null);
          void saveCroppedPhoto(slot, originalFile);
        }}
      />

      {/* ── Video Dialog ── */}
      <Dialog open={isVideoModalOpen} onOpenChange={(next) => { setIsVideoModalOpen(next); if (next) setVideoLinkDraft(maid.videoDataUrl || ""); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-black">Video Link</DialogTitle>
            <DialogDescription className="text-sm text-black">Paste a YouTube or direct video URL.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input value={videoLinkDraft} onChange={(e) => setVideoLinkDraft(e.target.value)} placeholder="https://youtube.com/watch?v=..." className="flex-1 text-sm text-black" />
              <Button type="button" onClick={() => void saveVideoLink()} disabled={isMediaSaving}>{isMediaSaving ? "Saving…" : "Save"}</Button>
              {videoLinkDraft.trim() && !getYouTubeEmbedUrl(videoLinkDraft) && (
                <a className="inline-flex h-10 items-center justify-center rounded-md border px-3 text-sm text-black hover:bg-muted" href={videoLinkDraft.trim()} download target="_blank" rel="noreferrer">Download</a>
              )}
            </div>
            <div className="relative min-h-[200px] overflow-hidden rounded border bg-gray-50">
              {getYouTubeEmbedUrl(videoLinkDraft) ? (
                <iframe className="absolute inset-0 h-full w-full" src={getYouTubeEmbedUrl(videoLinkDraft) ?? undefined} title="YouTube video"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
              ) : videoLinkDraft.trim() ? (
                <video controls className="absolute inset-0 h-full w-full object-cover" src={videoLinkDraft.trim()} />
              ) : (
                <div className="flex min-h-[200px] items-center justify-center text-sm text-black">No video link yet.</div>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsVideoModalOpen(false)} disabled={isMediaSaving}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};

export default MaidProfilePage;

