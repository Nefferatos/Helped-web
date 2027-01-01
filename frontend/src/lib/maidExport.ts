import { MaidProfile } from "@/lib/maids";

let pdfLibLoader: Promise<typeof import("pdf-lib")> | null = null;

const loadPdfLib = async () => {
  pdfLibLoader ??= import("pdf-lib");
  return await pdfLibLoader;
};

// ── html2canvas + jsPDF loaders (lazy, fully typed) ────────────────────────
type Html2CanvasFn = (element: HTMLElement, options?: Record<string, unknown>) => Promise<HTMLCanvasElement>;
export type JsPDFConstructor = new (options?: { orientation?: string; unit?: string; format?: string }) => {
  addPage: () => void;
  addImage: (data: string, format: string, x: number, y: number, w: number, h: number) => void;
  setProperties: (props: { title?: string; subject?: string; author?: string; creator?: string }) => void;
  setFont: (fontName?: string, fontStyle?: string) => void;
  setFontSize: (size: number) => void;
  setTextColor: (r: number, g?: number, b?: number) => void;
  text: (text: string, x: number, y: number, options?: { align?: "left" | "center" | "right" }) => void;
  output: (type: "blob") => Blob;
  save: (filename: string) => void;
};

let html2canvasLoader: Promise<Html2CanvasFn> | null = null;
let jsPdfLoader: Promise<JsPDFConstructor> | null = null;

const loadHtml2Canvas = async (): Promise<Html2CanvasFn> => {
  if (!html2canvasLoader) {
    html2canvasLoader = import(
      /* webpackChunkName: "html2canvas" */ "html2canvas"
    ).then((mod) => (mod.default ?? mod) as Html2CanvasFn);
  }
  return html2canvasLoader;
};

const loadJsPdf = async (): Promise<JsPDFConstructor> => {
  if (!jsPdfLoader) {
    jsPdfLoader = import(
      /* webpackChunkName: "jspdf" */ "jspdf"
    ).then((mod) => ((mod as { default?: unknown }).default ?? (mod as { jsPDF?: unknown }).jsPDF ?? mod) as JsPDFConstructor);
  }
  return jsPdfLoader;
};

// ── Helpers ────────────────────────────────────────────────────────────────
const esc = (v: unknown) =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Used inside the DOM injection step — plain text lines need HTML escaping
const escHtml = (line: string) =>
  line
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

const fmtDate = (v?: string) => {
  if (!v) return "N/A";
  const d = new Date(v);
  return isNaN(d.getTime()) ? v : d.toLocaleDateString("en-SG");
};

const calcAge = (dob?: string) => {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) age--;
  return age;
};

const getBiodataDateOfBirth = (maid: MaidProfile) => {
  const intro = (maid.introduction ?? {}) as Record<string, unknown>;
  const agency = (maid.agencyContact ?? {}) as Record<string, unknown>;
  const candidates = [maid.dateOfBirth, intro.dateOfBirth, intro.date_of_birth, agency.dateOfBirth, agency.date_of_birth];
  const value = candidates.find((candidate) => {
    const text = String(candidate ?? "").trim();
    return text && !/^(?:n\/?a|unknown|not available|not provided|-)$/i.test(text);
  });
  return value == null ? "" : String(value).trim();
};

const getBiodataAge = (maid: MaidProfile, dateOfBirth: string) => {
  const savedAge = Number(maid.age);
  return Number.isFinite(savedAge) && savedAge > 0 ? savedAge : calcAge(dateOfBirth);
};

const yesNo = (v: boolean) => (v ? "Yes" : "No");

const encodeBase64Utf8 = (value: string) => {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((b) => { binary += String.fromCharCode(b); });
  return btoa(binary);
};

const toCsvCell = (value: unknown) => {
  const str = String(value ?? "");
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
};

const buildImportPayload = (maid: MaidProfile) => {
  const { id, createdAt, updatedAt, photoDataUrl, photoDataUrls, videoDataUrl, ...rest } = maid;
  return { ...rest, photoDataUrl: "", photoDataUrls: [], videoDataUrl: "" } satisfies MaidProfile;
};

// Single-profile export includes photos so they survive the import round-trip.
const buildImportPayloadWithPhoto = (maid: MaidProfile) => {
  const { id, createdAt, updatedAt, videoDataUrl, ...rest } = maid;
  return { ...rest, videoDataUrl: "" } satisfies MaidProfile;
};

const buildMaidsCsv = (maids: MaidProfile[]) => {
  const columns = [
    "referenceCode",
    "fullName",
    "type",
    "nationality",
    "dateOfBirth",
    "placeOfBirth",
    "height",
    "weight",
    "religion",
    "maritalStatus",
    "numberOfChildren",
    "numberOfSiblings",
    "homeAddress",
    "airportRepatriation",
    "educationLevel",
    "isPublic",
    "hasPhoto",
  ] as const;

  const rows = maids.map((maid) =>
    columns
      .map((column) => toCsvCell(maid[column]))
      .join(",")
  );

  return [columns.join(","), ...rows].join("\n");
};

const normalizeText = (value: unknown) =>
  String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();

const dataUrlToBytes = (dataUrl: string) => {
  const parts = dataUrl.split(",", 2);
  if (parts.length !== 2) throw new Error("Invalid image data");
  const mimeMatch = parts[0].match(/^data:(.*?);base64$/i);
  const mimeType = mimeMatch?.[1]?.toLowerCase() ?? "";
  const binary = atob(parts[1]);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return { bytes, mimeType };
};

const getPrimaryPhoto = (maid: MaidProfile) =>
  Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0
    ? maid.photoDataUrls[0]
    : maid.photoDataUrl || "";

const getSectionRows = (maid: MaidProfile) => {
  const dateOfBirth = getBiodataDateOfBirth(maid);
  const age = getBiodataAge(maid, dateOfBirth);
  const skills = (maid.skillsPreferences as Record<string, unknown>) || {};
  const intro = (maid.introduction as Record<string, unknown>) || {};
  const workAreas = (maid.workAreas as Record<string, unknown>) || {};
  const agencyContact = (maid.agencyContact as Record<string, unknown>) || {};
  const employment = Array.isArray(maid.employmentHistory) ? maid.employmentHistory : [];

  return [
    {
      title: "Profile",
      rows: [
        ["Reference Code", maid.referenceCode],
        ["Full Name", maid.fullName],
        ["Status", maid.status || "available"],
        ["Type", maid.type],
        ["Nationality", maid.nationality],
        ["Date of Birth", fmtDate(dateOfBirth)],
        ["Age", age === null ? "N/A" : `${age}`],
        ["Place of Birth", maid.placeOfBirth],
        ["Religion", maid.religion],
        ["Marital Status", maid.maritalStatus],
        ["Children", maid.numberOfChildren],
        ["Siblings", maid.numberOfSiblings],
        ["Height / Weight", `${maid.height ?? ""} cm / ${maid.weight ?? ""} kg`],
        ["Education", maid.educationLevel],
      ],
    },
    {
      title: "Contact & Availability",
      rows: [
        ["Home Address", maid.homeAddress],
        ["Repatriation Airport", maid.airportRepatriation],
        ["Agency Contact", agencyContact.contactPerson],
        ["Agency Phone", agencyContact.phone],
        ["Passport No", agencyContact.passportNo],
        ["Rest Days / Month", skills.offDaysPerMonth],
        ["Interview Options", Array.isArray(skills.availabilityInterviewOptions) ? skills.availabilityInterviewOptions.join(", ") : ""],
        ["Availability Remark", skills.availabilityRemark],
      ],
    },
    {
      title: "Skills & Introduction",
      rows: [
        ["Languages", Object.entries(maid.languageSkills || {}).map(([name, level]) => `${name}: ${level}`).join(", ")],
        ["Work Areas", Object.entries(workAreas).filter(([, value]) => Boolean(value)).map(([name]) => name).join(", ")],
        ["Public Intro", intro.publicIntro],
        ["Private Intro", intro.intro],
        ["Food Handling", intro.foodHandlingPreferences],
        ["Dietary Restrictions", intro.dietaryRestrictions],
        ["Allergies", intro.allergies],
        ["Physical Disabilities", intro.physicalDisabilities],
      ],
    },
    {
      title: "Employment History",
      rows: employment.length > 0
        ? employment.map((entry, index) => {
            const row = entry as Record<string, unknown>;
            const years = [row.from, row.to].filter(Boolean).join(" - ");
            const description = [
              years,
              row.country,
              row.employer,
              row.duties,
              row.remarks,
            ]
              .filter(Boolean)
              .join(" | ");
            return [`Employer ${index + 1}`, description];
          })
        : [["History", "No employment history recorded"]],
    },
  ];
};

const downloadBytes = (filename: string, bytes: Uint8Array, mimeType: string) => {
  const blob = new Blob([bytes as BlobPart], { type: mimeType });
  downloadBlob(filename, blob);
};

/** Renders a checkbox cell with the tick centred inside the border box.
 *  The inner <span> forces text-align:center so Times New Roman's natural
 *  left bearing on the checkmark does not push the glyph left in html2canvas. */
const cbTick = (checked: boolean) =>
  checked
    ? `<span class="cb checked"><span>&#10003;</span></span>`
    : `<span class="cb"><span></span></span>`;

// ── MOM A4 Bio-data HTML builder ───────────────────────────────────────────
const buildMomBiodataHtml = (maid: MaidProfile): string => {
  const agencyContact = (maid.agencyContact ?? {}) as Record<string, unknown>;
  const introduction  = (maid.introduction  ?? {}) as Record<string, unknown>;
  const skillsPref    = (maid.skillsPreferences ?? {}) as Record<string, unknown>;
  const pastIllnesses = ((introduction.pastIllnesses ?? {}) as Record<string, boolean>);
  const workAreaMap = (maid.workAreas ?? {}) as Record<string, { willing?: boolean; experience?: boolean; evaluation?: string; yearsOfExperience?: string }>;
  const workAreaOrder = [
    "Care of infants/children",
    "Care of elderly",
    "Care of disabled",
    "General housework",
    "Cooking",
    "Language abilities (spoken)",
    "Other skills, if any",
  ];
  const workAreas = workAreaOrder.map((name) => {
    const match = Object.entries(workAreaMap).find(([key]) => key.trim().toLowerCase() === name.toLowerCase());
    return [name, match?.[1] ?? {}] as [string, { willing?: boolean; experience?: boolean; evaluation?: string; yearsOfExperience?: string }];
  });
  const employment    = Array.isArray(maid.employmentHistory) ? maid.employmentHistory : [];

  const photos =
    Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0
      ? maid.photoDataUrls
      : maid.photoDataUrl
      ? [maid.photoDataUrl]
      : [];

  const photoSrc = photos[1] || photos[0] || "";

  const dateOfBirth = getBiodataDateOfBirth(maid);
  const age = getBiodataAge(maid, dateOfBirth);
  const importPayloadBase64 = encodeBase64Utf8(JSON.stringify(buildImportPayloadWithPhoto(maid)));
  const agencyAddress = String(agencyContact.address || "118 ALJUNIED AVENCE 2 #03-104, SINGAPORE. Singapore 380118");
  const agencyPhone = String(agencyContact.phone || "8073-0757");
  const agencyLicense = String(agencyContact.licenseNo || "25C3114");
  const agencyName = String(agencyContact.companyName || "At The Agency (formerly Rinzin Agency Pte. Ltd)");
  const agencyWebsite = String(agencyContact.website || "www.rinzinagency.com").replace(/rinzinmaid\.com/gi, "rinzinagency.com");
  const agencyLogo = String(agencyContact.logoUrl || "/maid_agency_logo_81.jpg");
  const agencyHeader = `<div class="agency-header">
    <img class="agency-logo" src="${esc(agencyLogo)}" alt="At The Agency logo" />
    <div class="agency-header-copy"><strong>${esc(agencyName)} (MOM Lic No. ${esc(agencyLicense)})</strong><br/>${esc(agencyAddress)}<br/>Tel: ${esc(agencyPhone)}</div>
  </div>`;
  const formattedDobParts = fmtDate(dateOfBirth).split(/[/-]/).map((part) => part.trim());
  const dobDigits = formattedDobParts.length === 3
    ? `${formattedDobParts[0].padStart(2, "0")}${formattedDobParts[1].padStart(2, "0")}${formattedDobParts[2].slice(-2)}`
    : "";
  const dobBoxes = dobDigits
    ? [...dobDigits].map((digit, index) => `<span class="date-digit${index === 2 || index === 4 ? " date-gap" : ""}">${esc(digit)}</span>`).join("")
    : "";
  const measurementBoxes = (value: unknown) => [...String(value ?? "").replace(/\D/g, "")]
    .map((digit) => `<span class="date-digit">${esc(digit)}</span>`).join("");
  const heightBoxes = measurementBoxes(maid.height);
  const weightBoxes = measurementBoxes(maid.weight);
  const profileType = String(maid.type || "").replace(/\s*maid$/i, "").trim();
  const profileNationality = String(maid.nationality || "").replace(/\s*maid$/i, "").trim();
  const profileCategoryLine = [profileType, profileNationality].filter(Boolean).map((part) => `${part} Helper`).join(" / ");
  const workAreaNotes = (skillsPref.workAreaNotes ?? {}) as Record<string, string>;
  const evaluationMethods = Array.isArray(skillsPref.evaluationMethods)
    ? skillsPref.evaluationMethods.map(String)
    : [];
  const interviewOptions = Array.isArray(skillsPref.availabilityInterviewOptions)
    ? skillsPref.availabilityInterviewOptions.map(String)
    : [];
  const hasSingaporeExperience = employment.some((item) =>
    String(item.country ?? "").toLowerCase().includes("singapore")
  );
  const agencyDetails = [
    ["License No.", agencyLicense],
    ["E-mail", String(agencyContact.email || agencyContact.contactEmail || "enquiries.j1@gmail.com")],
    ["Website", agencyWebsite],
    ["Address", agencyAddress],
    ["Tel", agencyPhone],
    ["Contact", String(agencyContact.contactPerson || "Bala")],
    ["Handphone", String(agencyContact.handphone || agencyContact.phone || "80730757")],
    ["EA Personnel", String(agencyContact.eaPersonnel || "")],
    ["Opening Hour", String(agencyContact.openingHours || "Mon to Sun: 11:00am to 11:00pm, Other hours: by Mobile")],
  ];
  const agencyDetailRows = agencyDetails.map(([label, value]) => {
    const isLink = label === "E-mail" || label === "Website";
    const href = label === "E-mail" ? `mailto:${value}` : `https://${value.replace(/^https?:\/\//, "")}`;
    const renderedValue = isLink ? `<a href="${esc(href)}">${esc(value)}</a>` : esc(value);
    return `<div class="agency-contact-row"><span>${esc(label)}</span><span>${renderedValue}</span></div>`;
  }).join("");

  // â”€â”€ Work-area rows â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const workAreaRows = (workAreas as Array<[string, { willing?: boolean; experience?: boolean; evaluation?: string; yearsOfExperience?: string }]>)
    .map(([area, cfg], idx) => {
      const rating = cfg.evaluation ? String(cfg.evaluation) : "N.A";
      const ratingValue = Number(rating.match(/^(\d)/)?.[1] || 0);
      const dots = [1,2,3,4,5].map(n => {
        const active = n <= ratingValue;
        return `<span class="dot${active ? " active" : ""}">${n}</span>`;
      }).join("");
      const noteKey = area === "Care of infants/children" ? "Care of infants/children" : area;
      const noteLabel = area === "Care of infants/children" ? "Please specify age range:" : area === "Cooking" ? "Please specify cuisines:" : area === "Language abilities (spoken)" ? "Please specify:" : area === "Other skills, if any" ? "Please specify:" : "";
      const note = String(workAreaNotes[noteKey] || (area === "Other skills, if any" ? workAreaNotes["Other Skill"] : "") || "");
      return `<tr>
        <td class="sn">${idx + 1}</td>
        <td class="area-label">${esc(area)}${noteLabel ? `<div class="area-note">${esc(noteLabel)} ${note ? `<span class="area-note-value">${esc(note)}</span>` : "<span class=\"area-note-line\"></span>"}</div>` : ""}</td>
        <td class="center">${esc(yesNo(cfg.willing ?? false))}</td>
        <td class="center">${esc(yesNo(cfg.experience ?? false))}${cfg.experience && cfg.yearsOfExperience ? `<br/><span style="font-size:8.5pt;">${esc(String(cfg.yearsOfExperience))} yr${String(cfg.yearsOfExperience) === "1" ? "" : "s"}</span>` : ""}</td>
        <td class="assess">${dots} &nbsp;${esc(cfg.evaluation ? "\u2013 " + cfg.evaluation : "N.A")}</td>
      </tr>`;
    }).join("") || `<tr><td colspan="5" style="text-align:center;color:#888;">No skill records available.</td></tr>`;

  // â”€â”€ Employment rows â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const empRows = (employment as Record<string, string>[]).map(e => `<tr>
    <td>${esc(e.from ?? "")}</td>
    <td>${esc(e.to   ?? "")}</td>
    <td>${esc(e.country  ?? "")}</td>
    <td>${esc(e.employer ?? "")}</td>
    <td>${esc(e.duties   ?? "")}</td>
    <td>${esc(e.remarks  ?? "")}</td>
  </tr>`).join("") || `<tr><td colspan="6" style="text-align:center;color:#888;">No employment history recorded.</td></tr>`;

  // â”€â”€ Remarks â€” deduplicate publicIntro vs intro â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const publicIntro  = String(introduction.publicIntro  ?? "").trim();
  const privateIntro = String(introduction.intro ?? "").trim();
  // Deduplicate: only include privateIntro if it differs from publicIntro
  const remarksText  = publicIntro === privateIntro
    ? publicIntro
    : [publicIntro, privateIntro].filter(Boolean).join("\n\n") ||
      String(introduction.otherRemarks ?? "");

  // â”€â”€ CSS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const css = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Arial, Helvetica, sans-serif;
      font-size: 11pt;
      color: #000;
      background: #fff;
      padding: 2mm 10mm 10mm;
      line-height: 1.45;
    }

    /* â”€â”€ Agency header â”€â”€ */
    .agency-header { display: grid; grid-template-columns: 110px 1fr; align-items: center; gap: 12px; margin: 0 -20px 31px; padding: 0 0 6px; border-bottom: 1px solid #111; min-height: 54px; }
    .agency-header.continuation-header { margin-bottom:32px; }
    .agency-logo { height: 46px; width: 110px; object-fit: contain; display: block; }
    .agency-header-copy { font: 8.5pt/1.3 Arial, Helvetica, sans-serif; }
    .agency-header-copy strong { font-size: 9pt; }
    .agency-contact-sheet { min-height: 270mm; padding-top: 8mm; font: 11pt Arial, Helvetica, sans-serif; }
    .agency-contact-sheet .agency-logo { width: 480px; height: auto; max-width: 100%; object-fit: contain; margin-bottom: 18px; }
    .agency-contact-row { display: grid; grid-template-columns: 130px 1fr; gap: 12px; line-height: 1.4; }
    .agency-contact-row a { color: #00e; text-decoration: underline; }
    .profile-heading-row { position:relative; }
    .photo-meta { position:absolute; top:16px; left:calc(100% - 282px); width:270px; font: 10pt/1.25 Arial, Helvetica, sans-serif; }
    .contact-break { display: block; height: 0; margin: 0; padding: 0; }
    .agency-license { font-size: 9pt; text-align: right; color: #444; }

    /* â”€â”€ Main title â”€â”€ */
    .doc-title {
      text-align: center;
      font-weight: bold;
      font-family: "Times New Roman", Times, serif;
      font-size: 11pt;
      text-decoration: underline;
      margin-bottom: 4px;
    }
    .doc-note {
      font-size: 8.5pt;
      margin-bottom: 14px;
      font-style: italic;
    }

    /* â”€â”€ Section labels â”€â”€ */
    .sec-label {
      display:grid;
      grid-template-columns:46px minmax(0,1fr);
      font-weight: bold;
      font-size: 11pt;
      margin: 12px 0 18px;
    }
    .sec-label span:last-child { text-decoration:underline; }
    .sub-label {
      display:grid;
      grid-template-columns:46px minmax(0,1fr);
      font-weight: bold;
      margin: 6px 0 4px;
    }
    .sec-label, .sub-label { padding-left:8px; }
    .skills-section-label { margin:28px 0 9px; }
    .skills-method-label { margin:6px 0 14px; }
    .skills-method-intro { margin-bottom:14px !important; }
    .skills-methods .checkbox-row { margin:2px 0; }
    .a3-label { margin:0 0 9px; }
    .rest-day-row { margin-bottom:9px; }
    .a3-remarks-row { margin-bottom:12px; }

    /* â”€â”€ Profile hero: fields left, photo right â”€â”€ */
    .profile-hero {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 270px;
      gap: 12px;
      align-items: start;
    }
    .photo-box img {
      width: 269px;
      height: 430px;
      border: 1px solid #aaa;
      display: block;
      object-fit: cover;
    }
    .photo-box .no-photo {
      width: 269px;
      height: 430px;
      border: 1px solid #aaa;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 9pt;
      color: #999;
    }
    .profile-hero .photo-box { margin-top:-4px; }

    /* â”€â”€ Field lines â”€â”€ */
    .field-row {
      display: flex;
      align-items: baseline;
      margin-bottom: 7px;
      font-size: 10.5pt;
      flex-wrap: wrap;
    }
    .field-row.dob-row { flex-wrap: nowrap; align-items:center; }
    .field-row.dob-row .field-label { min-width: 0; }
    .fields .field-row { flex-wrap:nowrap; }
    .date-boxes { display:inline-flex; flex:0 0 auto; align-items:center; gap:2px; white-space:nowrap; }
    .measurement-boxes { display:inline-flex; align-items:center; gap:2px; vertical-align:middle; }
    .dob-age-label { flex:0 0 auto; white-space:nowrap; margin:0 8px; }
    .field-num { min-width: 22px; }
    .field-label { min-width: 0; white-space: nowrap; margin-right: 4px; }
    .fields { margin-left:8px; }
    .field-value {
      border-bottom: 1px solid #555;
      flex: 1;
      padding-bottom: 1px;
      min-height: 16px;
      min-width: 60px;
    }
    .date-digit { display:flex; flex:0 0 17px; box-sizing:border-box; width:17px; min-width:17px; height:18px; align-items:center; justify-content:center; border:1px solid #555; margin:0; padding:0; font:10pt/1 Arial, Helvetica, sans-serif; }
    .date-digit.date-gap { margin-right:14px; }
    .area-note { margin-top:10px; font-size:8.5pt; }
    .area-note-line { display:inline-block; width:75px; border-bottom:1px solid #555; }
    .area-note-value { text-decoration:underline; }

    /* â”€â”€ Illness grid â”€â”€ */
    table.illness {
      width: 100%;
      border-collapse: collapse;
      font-size: 10pt;
      margin: 6px 0;
    }
    table.illness td { padding: 2px 5px; vertical-align: middle; }
    .ill-label { width: 36%; }
    .ill-box, .ill-box-header {
      width: 28px;
      text-align: center;
      border: 1px solid #555;
      font-weight: bold;
    }
    .ill-spacer { width: 20px; }

    /* â”€â”€ Skills table â”€â”€ */
    table.skills {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.5pt;
      margin: 4px 0;
    }
    table.skills th, table.skills td {
      border: 1px solid #555;
      padding: 4px 6px;
      vertical-align: top;
    }
    table.skills thead th { background: #d9d9d9; text-align: center; font-size: 9pt; }
    .sn { width: 26px; text-align: center; }
    .area-label { width: 26%; }
    .center { text-align: center; width: 60px; }
    .assess { font-size: 9pt; }
    .dot { margin: 0 2px; font-size: 9pt; color: #aaa; }
    .dot.active { color: #000; font-weight: bold; text-decoration: underline; }

    /* â”€â”€ Employment table â”€â”€ */
    table.emp {
      width: 100%;
      border-collapse: collapse;
      font-size: 9pt;
      margin: 4px 0;
    }
    table.emp th, table.emp td {
      border: 1px solid #555;
      padding: 4px 6px;
      vertical-align: top;
    }
    table.emp thead th { background: #d9d9d9; text-align: center; }

    /* â”€â”€ Checkbox row â”€â”€ */
    .checkbox-row { display: flex; align-items: center; gap: 8px; margin: 3px 0; font-size: 10pt; }
    .cb {
      width: 14px; height: 14px;
      border: 1px solid #555;
      display: inline-flex;
      align-items: center; justify-content: center;
      font-size: 9pt; font-weight: bold;
      flex-shrink: 0;
      text-align: center;
      line-height: 14px;
      overflow: hidden;
    }
    /* Inner centering span â€” overrides Times New Roman left bearing on âœ“ */
    .cb > span {
      display: block;
      width: 100%;
      text-align: center;
      line-height: 1;
    }

    /* â”€â”€ Remarks block â”€â”€ */
    .remarks-box {
      border: 1px solid #555;
      padding: 8px;
      font-size: 10pt;
      white-space: pre-wrap;
      margin: 4px 0 12px;
      /* No min-height â€” let content dictate height so overflow becomes extra pages */
      page-break-inside: auto;
      break-inside: auto;
    }

    /* Continuation block on overflow pages â€” no top border (looks like same box) */
    .remarks-continued {
      border-left: 1px solid #555;
      border-right: 1px solid #555;
      border-bottom: 1px solid #555;
      padding: 8px;
      font-size: 10pt;
      white-space: pre-wrap;
      margin: 0 0 12px;
    }

    /* â”€â”€ Signature section â”€â”€ */
    .sig-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 14px; }
    .sig-line { border-top: 1px solid #555; margin-top: 28px; font-size: 9pt; padding-top: 2px; }

    /* â”€â”€ Footer notes â”€â”€ */
    .foot-title { font-weight: bold; text-decoration: underline; margin: 12px 0 4px; font-size: 10.5pt; }
    .foot-item { display: flex; gap: 6px; margin: 4px 0; font-size: 9.5pt; }
    .foot-bullet { min-width: 12px; }

    /* â”€â”€ Page break sections â”€â”€ */
    .page-break { display:block; height:0; line-height:0; overflow:hidden; font-size:0; padding:0; margin:0; }

    @media print {
      body { padding: 10mm 12mm; }
      .page-break {
        page-break-before: always;
        break-before: page;
        padding-top: 0;
      }
      .page-break:first-of-type {
        page-break-before: avoid;
        break-before: avoid;
      }
    }
  `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>${esc(maid.fullName)} - MOM Bio-data</title>
  <style>${css}</style>
</head>
<body>
<!--MAID_PROFILE_JSON_BASE64:${importPayloadBase64}-->

<!-- â•â•â• AGENCY HEADER WITH LOGO â•â•â• -->
${agencyHeader}

<div class="page-break">A-1</div>

<div class="doc-title">BIO-DATA OF FOREIGN DOMESTIC WORKER (FDW)</div>
<div class="doc-note">*Please ensure that you run through the information within the biodata as it is an important document to help you select a suitable FDW</div>

<!-- â•â•â• (A) PROFILE â•â•â• -->
<div class="profile-heading-row">
  <div class="sec-label"><span>(A)</span><span>PROFILE OF FDW</span></div>
  <div class="photo-meta">Ref. Code: ${esc(maid.referenceCode)}<br/>${esc(profileCategoryLine)}</div>
</div>
<div class="sub-label"><span>A1</span><span>Personal Information</span></div>

<div class="profile-hero">
  <div class="fields">
    <div class="field-row"><span class="field-num">1.</span><span class="field-label">Name:</span><span class="field-value">${esc(maid.fullName)}</span></div>
    <div class="field-row dob-row"><span class="field-num">2.</span><span class="field-label">Date of birth:</span><span class="date-boxes">${dobBoxes}</span><span class="dob-age-label">Age:</span><span class="date-boxes age-boxes"><span class="date-digit">${age == null ? "" : String(age).padStart(2, "0")[0]}</span><span class="date-digit">${age == null ? "" : String(age).padStart(2, "0")[1]}</span></span></div>
    <div class="field-row"><span class="field-num">3.</span><span class="field-label">Place of birth:</span><span class="field-value">${esc(maid.placeOfBirth ?? "")}</span></div>
    <div class="field-row"><span class="field-num">4.</span><span class="field-label">Height &amp; weight:</span><span class="measurement-boxes">${heightBoxes}</span><span style="margin:0 4px;">cm</span><span class="measurement-boxes">${weightBoxes}</span><span style="margin-left:4px;">kg</span></div>
    <div class="field-row"><span class="field-num">5.</span><span class="field-label">Nationality:</span><span class="field-value">${esc((maid.nationality ?? "").replace(/\s*maid$/i, ""))}</span></div>
    <div class="field-row"><span class="field-num">6.</span><span class="field-label">Residential address in home country:</span><span class="field-value">${esc(maid.homeAddress ?? "")}</span></div>
    <div class="field-row"><span class="field-num">7.</span><span class="field-label">Name of port / airport to be repatriated to:</span><span class="field-value">${esc(maid.airportRepatriation ?? "")}</span></div>
    <div class="field-row"><span class="field-num">8.</span><span class="field-label">Contact number in home country:</span><span class="field-value">${esc(String(agencyContact.homeCountryContactNumber ?? ""))}</span></div>
    <div class="field-row"><span class="field-num">9.</span><span class="field-label">Religion:</span><span class="field-value">${esc(maid.religion ?? "")}</span></div>
    <div class="field-row"><span class="field-num">10.</span><span class="field-label">Education level:</span><span class="field-value">${esc(maid.educationLevel ?? "")}</span></div>
    <div class="field-row"><span class="field-num">11.</span><span class="field-label">Number of siblings:</span><span class="field-value">${esc(String(maid.numberOfSiblings ?? ""))}</span></div>
    <div class="field-row"><span class="field-num">12.</span><span class="field-label">Marital status:</span><span class="field-value">${esc(maid.maritalStatus ?? "")}</span></div>
    <div class="field-row"><span class="field-num">13.</span><span class="field-label">Number of children:</span><span class="field-value">${esc(String(maid.numberOfChildren ?? ""))}</span></div>
    <div class="field-row"><span class="field-num">&nbsp;</span><span class="field-label">&#8211; Age(s) of children (if any):</span><span class="field-value">${esc(String(introduction.agesOfChildren ?? ""))}</span></div>
  </div>
  <div class="photo-box">
    ${photoSrc
      ? `<img src="${photoSrc}" alt="${esc(maid.fullName)}" />`
      : `<div class="no-photo">No Photo</div>`}
  </div>
</div>

<!-- â”€â”€ A2 Medical â”€â”€ -->
<div class="sub-label" style="margin-top:12px;"><span>A2</span><span>Medical History/Dietary Restrictions</span></div>
<div class="field-row"><span class="field-num">14.</span><span class="field-label">Allergies (if any):</span><span class="field-value">${esc(String(introduction.allergies ?? ""))}</span></div>
<div class="field-row" style="margin-bottom:4px;"><span class="field-num">15.</span><span>Past and existing illnesses (including chronic ailments and illnesses requiring medication):</span></div>

<table class="illness">
  <thead>
    <tr>
      <td class="ill-label"></td>
      <td class="ill-box-header">Yes</td>
      <td class="ill-box-header">No</td>
      <td class="ill-spacer"></td>
      <td class="ill-label"></td>
      <td class="ill-box-header">Yes</td>
      <td class="ill-box-header">No</td>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td class="ill-label">i.&nbsp; Mental illness</td>
      <td class="ill-box">${pastIllnesses["mentalIllness"] ? "&#10003;" : ""}</td>
      <td class="ill-box">${!pastIllnesses["mentalIllness"] ? "&#10003;" : ""}</td>
      <td class="ill-spacer"></td>
      <td class="ill-label">vi.&nbsp; Tuberculosis</td>
      <td class="ill-box">${pastIllnesses["tuberculosis"] ? "&#10003;" : ""}</td>
      <td class="ill-box">${!pastIllnesses["tuberculosis"] ? "&#10003;" : ""}</td>
    </tr>
    <tr>
      <td class="ill-label">ii.&nbsp; Epilepsy</td>
      <td class="ill-box">${pastIllnesses["epilepsy"] ? "&#10003;" : ""}</td>
      <td class="ill-box">${!pastIllnesses["epilepsy"] ? "&#10003;" : ""}</td>
      <td class="ill-spacer"></td>
      <td class="ill-label">vii.&nbsp; Heart disease</td>
      <td class="ill-box">${pastIllnesses["heartDisease"] ? "&#10003;" : ""}</td>
      <td class="ill-box">${!pastIllnesses["heartDisease"] ? "&#10003;" : ""}</td>
    </tr>
    <tr>
      <td class="ill-label">iii.&nbsp; Asthma</td>
      <td class="ill-box">${pastIllnesses["asthma"] ? "&#10003;" : ""}</td>
      <td class="ill-box">${!pastIllnesses["asthma"] ? "&#10003;" : ""}</td>
      <td class="ill-spacer"></td>
      <td class="ill-label">viii.&nbsp; Malaria</td>
      <td class="ill-box">${pastIllnesses["malaria"] ? "&#10003;" : ""}</td>
      <td class="ill-box">${!pastIllnesses["malaria"] ? "&#10003;" : ""}</td>
    </tr>
    <tr>
      <td class="ill-label">iv.&nbsp; Diabetes</td>
      <td class="ill-box">${pastIllnesses["diabetes"] ? "&#10003;" : ""}</td>
      <td class="ill-box">${!pastIllnesses["diabetes"] ? "&#10003;" : ""}</td>
      <td class="ill-spacer"></td>
      <td class="ill-label">ix.&nbsp; Operations</td>
      <td class="ill-box">${pastIllnesses["operations"] ? "&#10003;" : ""}</td>
      <td class="ill-box">${!pastIllnesses["operations"] ? "&#10003;" : ""}</td>
    </tr>
    <tr>
      <td class="ill-label">v.&nbsp; Hypertension</td>
      <td class="ill-box">${pastIllnesses["hypertension"] ? "&#10003;" : ""}</td>
      <td class="ill-box">${!pastIllnesses["hypertension"] ? "&#10003;" : ""}</td>
      <td class="ill-spacer"></td>
      <td class="ill-label" colspan="3">x.&nbsp; Others:&nbsp;<span style="border-bottom:1px solid #555;display:inline-block;width:110px;">${esc(String(introduction.otherIllnesses ?? ""))}</span></td>
    </tr>
  </tbody>
</table>

<div class="field-row"><span class="field-num">16.</span><span class="field-label">Physical disabilities:</span><span class="field-value">${esc(String(introduction.physicalDisabilities ?? ""))}</span></div>
<div class="field-row"><span class="field-num">17.</span><span class="field-label">Dietary restrictions:</span><span class="field-value">${esc(String(introduction.dietaryRestrictions ?? ""))}</span></div>
<div class="field-row" style="align-items:center;">
  <span class="field-num">18.</span>
  <span class="field-label">Food handling preferences:</span>
  ${cbTick(String(introduction.foodHandlingPreferences ?? "").toLowerCase().includes("pork"))}&nbsp;No pork&nbsp;&nbsp;
  ${cbTick(String(introduction.foodHandlingPreferences ?? "").toLowerCase().includes("beef"))}&nbsp;No beef&nbsp;&nbsp;
  Others:&nbsp;<span class="field-value">${esc(String(introduction.foodHandlingPreferences ?? ""))}</span>
</div>

<!-- â•â•â• PAGE BREAK â†’ A-2 â•â•â• -->
<div class="page-break">A-2</div>

<div class="sub-label a3-label" style="margin-top:0;"><span>A3</span><span>Others</span></div>
<div class="field-row rest-day-row">
  <span class="field-num">19.</span>
  <span>Preference for rest day:&nbsp;<span style="border-bottom:1px solid #555;display:inline-block;min-width:40px;text-align:center;">${esc(String(skillsPref.offDaysPerMonth ?? ""))}</span>&nbsp;rest day(s) per month.</span>
</div>
<div class="field-row a3-remarks-row"><span class="field-num">20.</span><span class="field-label">Any other remarks:</span><span class="field-value">${esc(String(skillsPref.availabilityRemark ?? ""))}</span></div>

<!-- â•â•â• (B) SKILLS â•â•â• -->
<div class="sec-label skills-section-label"><span>(B)</span><span>SKILLS OF FDW</span></div>
<div class="sub-label skills-method-label"><span>B1</span><span>Method of Evaluation of Skills</span></div>
<p class="skills-method-intro" style="font-size:10pt;margin-bottom:6px;">Please indicate the method(s) used to evaluate the FDW's skills (can tick more than one):</p>
<div class="skills-methods">
<div class="checkbox-row">${cbTick(evaluationMethods.includes("Based on FDW's declaration, no evaluation/observation by Singapore EA or overseas training centre/EA"))}&nbsp;Based on FDW's declaration, no evaluation/observation by Singapore EA or overseas training centre/EA</div>
<div class="checkbox-row">${cbTick(evaluationMethods.includes("Interviewed by Singapore EA"))}&nbsp;Interviewed by Singapore EA</div>
<div style="padding-left:22px;">
  <div class="checkbox-row">${cbTick(evaluationMethods.includes("Interviewed via telephone/teleconference"))}&nbsp;Interviewed via telephone/teleconference</div>
  <div class="checkbox-row">${cbTick(evaluationMethods.includes("Interviewed via videoconference"))}&nbsp;Interviewed via videoconference</div>
  <div class="checkbox-row">${cbTick(evaluationMethods.includes("Interviewed in person"))}&nbsp;Interviewed in person</div>
  <div class="checkbox-row">${cbTick(evaluationMethods.includes("Interviewed in person and also made observation of FDW in the areas of work listed in table"))}&nbsp;Interviewed in person and also made observation of FDW in the areas of work listed in table</div>
</div>
</div>

<table class="skills" style="margin-top:8px;">
  <thead>
    <tr>
      <th class="sn">S/No</th>
      <th>Areas of Work</th>
      <th class="center">Willingness<br/>Yes/No</th>
      <th class="center">Experience<br/>Yes/No<br/><span style="font-weight:normal;font-size:8pt;">If yes, state<br/>the no. of years</span></th>
      <th>Assessment/Observation<br/><span style="font-weight:normal;font-size:8pt;">Please state qualitative observations of FDW and/or rate the FDW<br/>(indicate N.A. if no evaluation was done) Poor .................... Excellent ... N.A &nbsp;1 2 3 4 5 N.A</span></th>
    </tr>
  </thead>
  <tbody>${workAreaRows}</tbody>
</table>

<!-- â•â•â• PAGE BREAK â†’ A-3 â•â•â• -->
<div class="page-break">A-3</div>

<!-- â•â•â• (C) EMPLOYMENT â•â•â• -->
<div class="sec-label"><span>(C)</span><span>EMPLOYMENT HISTORY OF THE FDW</span></div>
<div class="sub-label"><span>C1</span><span>Employment History Overseas</span></div>

<table class="emp">
  <thead>
    <tr>
      <th colspan="2">Date</th>
      <th>Country<br/>(including FDW's home country)</th>
      <th>Employer</th>
      <th>Work Duties</th>
      <th>Remarks</th>
    </tr>
    <tr>
      <th style="width:50px;">From</th>
      <th style="width:50px;">To</th>
      <th></th><th></th><th></th><th></th>
    </tr>
  </thead>
  <tbody>${empRows}</tbody>
</table>

<div class="sub-label" style="margin-top:10px;"><span>C2</span><span>Employment History in Singapore</span></div>
<div class="field-row">
  <span>Previous working experience in Singapore&nbsp;&nbsp;</span>
  ${cbTick(hasSingaporeExperience)}&nbsp;Yes&nbsp;&nbsp;&nbsp;
  ${cbTick(!hasSingaporeExperience)}&nbsp;No
</div>
<p style="font-size:8.5pt;margin:4px 0 10px;">(The EA is required to obtain the FDW's employment history from MOM and furnish the employer with the employment history of the FDW. The employer may also verify the FDW's employment history in Singapore through WPOL using SingPass)</p>

<div class="sub-label"><span>C3</span><span>Feedback from previous employers in Singapore</span></div>
<p style="font-size:10pt;margin-bottom:4px;">Feedback was/was not obtained by the EA from the previous employers. If feedback was obtained (attach testimonial if possible), please indicate the feedback in the table below:</p>
<table class="emp">
  <thead><tr><th style="width:90px;">&nbsp;</th><th>Feedback</th></tr></thead>
  <tbody>
    <tr style="height:48px;"><td style="padding:4px 6px;">Employer 1</td><td>&nbsp;</td></tr>
    <tr style="height:48px;"><td style="padding:4px 6px;">Employer 2</td><td>&nbsp;</td></tr>
  </tbody>
</table>

<div class="sec-label" style="margin-top:10px;"><span>(D)</span><span>AVAILABILITY OF FDW TO BE INTERVIEWED BY PROSPECTIVE EMPLOYER</span></div>
<div class="checkbox-row">${cbTick(interviewOptions.includes("FDW is not available for interview"))}&nbsp;FDW is not available for interview</div>
<div class="checkbox-row">${cbTick(interviewOptions.includes("FDW can be interviewed by phone"))}&nbsp;FDW can be interviewed by phone</div>
<div class="checkbox-row">${cbTick(interviewOptions.includes("FDW can be interviewed by video-conference"))}&nbsp;FDW can be interviewed by video-conference</div>
<div class="checkbox-row">${cbTick(interviewOptions.includes("FDW can be interviewed in person"))}&nbsp;FDW can be interviewed in person</div>

<!-- â•â•â• (E) OTHER REMARKS â•â•â• -->
<div class="page-break">A-4</div>

<div class="sec-label"><span>(E)</span><span>OTHER REMARKS</span></div>
<div class="remarks-box" id="remarks-box">${esc(remarksText)}</div>

<!-- â”€â”€ Signatures â”€â”€ -->
<div class="sig-grid">
  <div>
    <div class="sig-line">${esc(maid.fullName)}<br/>FDW Name and Signature</div>
    <div style="margin-top:8px;font-size:9pt;">Date:</div>
  </div>
  <div>
    <div class="sig-line">${esc(String(agencyContact.contactPerson ?? ""))}<br/>EA Personnel Name and Registration Number</div>
    <div style="margin-top:8px;font-size:9pt;">Date:</div>
  </div>
</div>

<div style="margin-top:20px;font-size:10pt;">I have gone through the page biodata of this FDW and confirm that I would like to employ her</div>
<div style="margin-top:32px;">
  <div class="sig-line">&nbsp;<br/>Employer Name and NRIC No.</div>
  <div style="margin-top:8px;font-size:9pt;">Date:</div>
</div>

<div style="text-align:center;margin:16px 0;font-size:10pt;">***************</div>

<div class="foot-title">IMPORTANT NOTES FOR EMPLOYERS WHEN USING THE SERVICES OF AN EA</div>
<div class="foot-item"><span class="foot-bullet">&#9632;</span><span>Do consider asking for an FDW who is able to communicate in a language you require, and interview her (in person/phone/videoconference) to ensure that she can communicate adequately.</span></div>
<div class="foot-item"><span class="foot-bullet">&#9632;</span><span>Do consider requesting for an FDW who has a proven ability to perform the chores you require, for example, performing household chores (especially if she is required to hang laundry from a high-rise unit), cooking and caring for young children or the elderly.</span></div>
<div class="foot-item"><span class="foot-bullet">&#9632;</span><span>Do work together with the EA to ensure that a suitable FDW is matched to you according to your needs and requirements.</span></div>
<div class="foot-item"><span class="foot-bullet">&#9632;</span><span>You may wish to pay special attention to your prospective FDW's employment history and feedback from the FDW's previous employer(s) before employing her.</span></div>

<div class="contact-break"></div>
<div class="agency-contact-sheet">
  <img class="agency-logo" src="${esc(agencyLogo)}" alt="At The Agency logo" />
  ${agencyDetailRows}
</div>

</body>
</html>`;
};

// ── Download helpers ───────────────────────────────────────────────────────
const downloadBlob = (filename: string, blob: Blob) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Keep the object URL alive long enough for the browser to begin the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

const getMaidExportFilename = (maid: MaidProfile, extension: "doc" | "xls" | "pdf") => {
  const safePart = (value: unknown) => String(value ?? "")
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[. ]+$/g, "");
  const nameAndOrigin = [safePart(maid.fullName || maid.referenceCode), safePart(maid.placeOfBirth) ? `from ${safePart(maid.placeOfBirth)}` : ""]
    .filter(Boolean)
    .join(" ");
  const type = safePart(maid.type).replace(/\s+maid$/i, "").trim();
  const details = [nameAndOrigin, type, safePart(maid.maritalStatus)].filter(Boolean).join(" - ");
  return `${details || safePart(maid.referenceCode) || "maid-biodata"}.${extension}`;
};

export const exportMaidProfileToWord = (maid: MaidProfile) => {
  const html = buildMomBiodataHtml(maid);
  const blob = new Blob([html], { type: "application/msword;charset=utf-8" });
  downloadBlob(getMaidExportFilename(maid, "doc"), blob);
};

export const exportMaidProfileToExcel = (maid: MaidProfile) => {
  const html = buildMomBiodataHtml(maid);
  const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" });
  downloadBlob(getMaidExportFilename(maid, "xls"), blob);
};

// ── A4 dimensions ───────────────────────────────────────────────────────────
const A4_W_MM = 210;
const A4_H_MM = 297;
const A4_W_PX = 794; // ~96 dpi A4 width

// ~297mm at 96 dpi — used to determine when to inject extra page breaks
// We use 90% of that to be conservative and avoid cutting mid-line
const A4_H_PX = Math.round(1122 * 0.90);

// ── Inject extra .page-break markers into the remarks section if it's too tall
// This runs INSIDE the rendered iframe after layout is complete, so offsetTop
// values are accurate. It splits the remarks text into chunks that each fit
// within one A4 page, inserting a .page-break div between them.
const injectRemarksPageBreaks = (
  iframeDoc: Document,
  iframe: HTMLIFrameElement,
  lastStaticBreakOffsetTop: number,
  extraPageIndexStart: number,
) => {
  const remarksBox = iframeDoc.getElementById("remarks-box");
  if (!remarksBox) return;

  const remarksTop    = remarksBox.offsetTop;
  const remarksHeight = remarksBox.offsetHeight;

  // Height of content between the last static page-break label and the remarks box
  // (section heading "(E) OTHER REMARKS" lives here)
  const headerHeight = remarksTop - lastStaticBreakOffsetTop;

  // Usable pixel height on the FIRST remarks page (rest of A4 after the header)
  const firstPageUsable = A4_H_PX - headerHeight;

  // Nothing to do if remarks fit on the first page
  if (remarksHeight <= firstPageUsable) return;

  // ── Approximate line height: font-size 11pt at 96dpi ≈ 18.5px
  const lineHeightPx = 18.5;

  // Split the raw text on newlines, preserving blank lines
  const rawText = remarksBox.innerText || remarksBox.textContent || "";
  const lines   = rawText.split("\n");

  // How many lines fit per page
  const linesPerFirstPage      = Math.max(1, Math.floor(firstPageUsable / lineHeightPx));
  const linesPerContinuedPage  = Math.max(1, Math.floor(A4_H_PX / lineHeightPx));

  // Walk through lines, flushing a new page-break whenever we'd overflow
  const segments: string[][] = [[]]; // segments[0] = first page lines
  let accumulated = 0;
  let capacity    = linesPerFirstPage;

  for (const line of lines) {
    // Blank lines cost 0.6 of a line; non-blank cost 1.0
    const cost = line.trim() ? 1.0 : 0.6;

    if (accumulated + cost > capacity) {
      // Start a new segment/page
      segments.push([]);
      accumulated = 0;
      capacity    = linesPerContinuedPage;
    }

    segments[segments.length - 1].push(line);
    accumulated += cost;
  }

  // Only bother restructuring if we actually need more than one segment
  if (segments.length <= 1) return;

  // Rebuild the remarks area in the live DOM
  // First segment stays inside .remarks-box (keeps the top border)
  remarksBox.innerHTML = segments[0].map(escHtml).join("<br/>") + "<br/>";

  // Inject subsequent segments as continuation blocks, each preceded by a
  // .page-break div (which the canvas slicer uses as a cut point)
  let pageLabel = extraPageIndexStart;
  const container = remarksBox.parentNode!;
  let insertAfter: Element = remarksBox;

  for (let i = 1; i < segments.length; i++) {
    // Page-break marker (the canvas slicer keyed to querySelectorAll('.page-break'))
    const breakEl = iframeDoc.createElement("div");
    breakEl.className = "page-break";
    breakEl.style.cssText = "display:block;text-align:right;font-size:9pt;padding-top:0;";
    breakEl.textContent = `A-${pageLabel}`;
    pageLabel++;

    // Continuation block — top border omitted so it reads as same box continued
    const contEl = iframeDoc.createElement("div");
    contEl.className = "remarks-continued";
    contEl.innerHTML = segments[i].map(escHtml).join("<br/>") + "<br/>";

    // Insert both after the previous block
    insertAfter.after(breakEl);
    breakEl.after(contEl);
    insertAfter = contEl;
  }

  // Re-measure iframe height after DOM change
  iframe.style.height = `${iframeDoc.body.scrollHeight + 200}px`;
};

// ── Render the MOM HTML biodata into a hidden iframe, capture with html2canvas,
//    then slice into A4 pages using .page-break element positions as boundaries.
const exportMaidProfileViaCanvas = async (maid: MaidProfile): Promise<Blob | null> => {
  try {
    const [html2canvas, JsPDF] = await Promise.all([loadHtml2Canvas(), loadJsPdf()]);

    const html = buildMomBiodataHtml(maid);

    const iframe = document.createElement("iframe");
    iframe.style.cssText = [
      "position:fixed",
      "top:0",
      "left:0",
      `width:${A4_W_PX}px`,
      "height:1px",
      "border:none",
      "opacity:0",
      "pointer-events:none",
      "z-index:-1",
    ].join(";");
    document.body.appendChild(iframe);

    await new Promise<void>((resolve) => {
      iframe.onload = () => resolve();
      iframe.srcdoc = html;
    });

    const iframeDoc = iframe.contentDocument;
    if (!iframeDoc) { document.body.removeChild(iframe); return null; }

    const body = iframeDoc.body;
    iframe.style.height = `${body.scrollHeight + 200}px`;

    // Wait for all images (logo + profile photo) to fully load
    const images = Array.from(iframeDoc.images);
    await Promise.all(
      images.map((img) => new Promise<void>((resolve) => {
        let timeoutId = 0;
        const settle = () => {
          window.clearTimeout(timeoutId);
          img.removeEventListener("load", settle);
          img.removeEventListener("error", settle);
          if (!img.naturalWidth && img.isConnected) {
            if (img.classList.contains("agency-logo")) {
              img.remove();
            } else {
              const fallback = iframeDoc.createElement("div");
              fallback.className = "no-photo";
              fallback.textContent = "Photo unavailable";
              img.replaceWith(fallback);
            }
          }
          resolve();
        };
        if (img.complete) { settle(); return; }
        timeoutId = window.setTimeout(settle, 8000);
        img.addEventListener("load", settle, { once: true });
        img.addEventListener("error", settle, { once: true });
      }))
    );

    // Allow fonts + layout to fully settle before measuring
    await new Promise<void>((r) => setTimeout(r, 400));

    // Re-measure height after images load (they may have changed layout)
    iframe.style.height = `${body.scrollHeight + 200}px`;
    await new Promise<void>((r) => requestAnimationFrame(() => r()));

    // The supplied five-page reference repeats the agency banner at the top
    // of each of its four biodata pages. Keep the same header height on all
    // continuation pages so each page starts at the same vertical position.
    const staticBreakEls = Array.from(iframeDoc.querySelectorAll<HTMLElement>(".page-break"));
    const headerTemplate = iframeDoc.querySelector<HTMLElement>(".agency-header");
    const createContinuationHeader = () => {
      const clone = headerTemplate?.cloneNode(true) as HTMLElement | undefined;
      clone?.classList.add("continuation-header");
      return clone;
    };
    const placePageHeader = (marker: HTMLElement) => {
      const header = createContinuationHeader();
      if (header) marker.after(header);
    };
    staticBreakEls.forEach((marker, index) => {
      marker.textContent = "";
      if (index > 0 && headerTemplate) {
        placePageHeader(marker);
      }
    });

    // Header spacing is included when calculating overflow on the remarks page.
    const lastStaticBreak = staticBreakEls[staticBreakEls.length - 1];
    const lastStaticBreakTop = lastStaticBreak ? lastStaticBreak.offsetTop : 0;

    // Static pages so far: A-1 through A-4 → next overflow page is A-5
    const extraPageIndexStart = staticBreakEls.length + 1;

    // ── Inject extra page-break markers if the remarks section is too long ──
    injectRemarksPageBreaks(iframeDoc, iframe, lastStaticBreakTop, extraPageIndexStart);

    // Long remarks may create continuation pages. Keep the same blank top
    // offset as the other continuation pages, without repeating the banner.
    Array.from(iframeDoc.querySelectorAll<HTMLElement>(".page-break")).forEach((marker, index) => {
      marker.textContent = "";
      const next = marker.nextElementSibling;
      const alreadyHasHeader = next?.classList.contains("agency-header");
      if (index > 0 && !alreadyHasHeader && headerTemplate) {
        placePageHeader(marker);
      }
    });

    // Allow layout to re-settle after any DOM injection
    await new Promise<void>((r) => setTimeout(r, 200));
    await new Promise<void>((r) => requestAnimationFrame(() => r()));

    // ── Re-query ALL .page-break elements (now includes injected overflow breaks) ──
    const pageBreakEls = Array.from(
      iframeDoc.querySelectorAll<HTMLElement>(".page-break, .contact-break")
    );

    const totalH = body.scrollHeight;
    const sections: Array<{ top: number; bottom: number; isContactSheet: boolean }> = [];

    pageBreakEls.forEach((el, idx) => {
      const top    = idx === 0 ? 0 : el.offsetTop;
      const nextEl = pageBreakEls[idx + 1];
      const bottom = nextEl ? nextEl.offsetTop : totalH;
      sections.push({ top, bottom, isContactSheet: el.classList.contains("contact-break") });
    });

    // Fallback: treat entire body as one page if no markers found
    if (sections.length === 0) {
      sections.push({ top: 0, bottom: totalH, isContactSheet: false });
    }

    // Capture the full body canvas at 2× scale
    const canvas = await html2canvas(body, {
      scale: 2,
      useCORS: true,
      allowTaint: false,
      backgroundColor: "#ffffff",
      logging: false,
      imageTimeout: 8000,
      width: A4_W_PX,
      windowWidth: A4_W_PX,
    });

    document.body.removeChild(iframe);

    const pdf = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

    // Logical px → mm ratio (canvas is 2× so divide canvas.width by 2)
    const pxPerMm = (canvas.width / 2) / A4_W_MM;

    sections.forEach((section, idx) => {
      if (idx > 0) pdf.addPage();

      const srcY          = section.top;
      const srcH          = section.bottom - section.top;
      const clampedSrcH   = Math.min(srcH, (canvas.height / 2) - srcY);
      if (clampedSrcH <= 0) return;

      // Slice this page's rows out of the full 2× canvas
      const sliceCanvas    = document.createElement("canvas");
      sliceCanvas.width    = canvas.width;
      sliceCanvas.height   = Math.round(clampedSrcH * 2);

      const ctx = sliceCanvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(
          canvas,
          0, Math.round(srcY * 2),
          canvas.width, Math.round(clampedSrcH * 2),
          0, 0,
          sliceCanvas.width, sliceCanvas.height,
        );
      }

      const sliceData = sliceCanvas.toDataURL("image/jpeg", 0.95);

      // Fit each captured section into the printable area. Long pages used to
      // be stretched to the full A4 height, where the fixed footer then
      // covered the last lines (most visible on page A-4). Scale both axes
      // together and center the result when a section exceeds that area.
      const naturalHeightMm = clampedSrcH / pxPerMm;
      const maxContentHeightMm = A4_H_MM - 27;
      const contentScale = Math.min(1, maxContentHeightMm / naturalHeightMm);
      const destW = A4_W_MM * contentScale;
      const destH = naturalHeightMm * contentScale;
      pdf.addImage(sliceData, "JPEG", (A4_W_MM - destW) / 2, 0, destW, destH);

      // Footer and page labels are part of the supplied form and sit at the
      // bottom of each biodata sheet. The final agency details sheet is blank
      // below its contact block, matching the provided reference.
      if (!section.isContactSheet) {
        pdf.setFont("helvetica", "normal");
        pdf.setTextColor(20, 20, 20);
        pdf.setFontSize(9);
        pdf.text(`A-${idx + 1}`, A4_W_MM / 2, A4_H_MM - 26, { align: "center" });
        pdf.setFontSize(7.5);
        pdf.text(
          "Generated by rinzinagency.com",
          A4_W_MM / 2,
          A4_H_MM - 11,
          { align: "center" },
        );
      }
    });

    pdf.setProperties({
      title:   `${maid.fullName || maid.referenceCode} Bio-data`,
      subject: `MAID_PROFILE_JSON_BASE64:${encodeBase64Utf8(JSON.stringify(buildImportPayloadWithPhoto(maid)))}`,
      creator: "Helped Maid Portal",
    });
    const blob = pdf.output("blob");
    return blob;
  } catch (err) {
    console.error("Canvas PDF export failed:", err);
    return null;
  }
};

const exportMaidProfileFromReference = async (maid: MaidProfile, contractCopy = false): Promise<Blob> => {
  const [, JsPDF] = await Promise.all([Promise.resolve(null), loadJsPdf()]);
  const pdf = new JsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidthPt = 595.28;
  const pageHeightPt = 841.89;
  const intro = (maid.introduction ?? {}) as Record<string, unknown>;
  const agency = (maid.agencyContact ?? {}) as Record<string, unknown>;
  const skills = (maid.skillsPreferences ?? {}) as Record<string, unknown>;
  const illness = (intro.pastIllnesses ?? {}) as Record<string, boolean>;
  const employment = Array.isArray(maid.employmentHistory) ? maid.employmentHistory : [];
  const workAreaOrder = [
    "Care of infants/children", "Care of elderly", "Care of disabled", "General housework",
    "Cooking", "Language abilities (spoken)", "Other skills, if any",
  ];
  const workAreaMap = (maid.workAreas ?? {}) as Record<string, Record<string, unknown>>;
  const workAreas = workAreaOrder.map((label) => {
    const found = Object.entries(workAreaMap).find(([key]) => key.trim().toLowerCase() === label.toLowerCase());
    return found?.[1] ?? {};
  });
  const evaluationMethods = Array.isArray(skills.evaluationMethods) ? skills.evaluationMethods.map(String) : [];
  const interviews = Array.isArray(skills.availabilityInterviewOptions) ? skills.availabilityInterviewOptions.map(String) : [];
  const preferences = String(intro.foodHandlingPreferences ?? "").toLowerCase();
  const publicIntro = String(intro.publicIntro ?? "").trim();
  const privateIntro = String(intro.intro ?? "").trim();
  const remarks = contractCopy ? publicIntro : publicIntro === privateIntro ? publicIntro : [publicIntro, privateIntro].filter(Boolean).join("\n\n") || String(intro.otherRemarks ?? "");
  const dateOfBirth = getBiodataDateOfBirth(maid);
  const dob = (() => {
    const iso = dateOfBirth.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    const local = dateOfBirth.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (iso) return `${iso[3].padStart(2,"0")}${iso[2].padStart(2,"0")}${iso[1].slice(-2)}`;
    if (local) return `${local[1].padStart(2,"0")}${local[2].padStart(2,"0")}${local[3].slice(-2)}`;
    return "";
  })();
  const photos = Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length ? maid.photoDataUrls : [maid.photoDataUrl || ""];
  const photoUrl = photos[1] || photos[0] || "";
  const drawImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = src;
  });
  const checkedBox = (ctx: CanvasRenderingContext2D, x: number, y: number, checked: boolean, size = 9) => {
    ctx.save(); ctx.lineWidth = 0.75; ctx.strokeStyle = "#111"; ctx.fillStyle = "#fff";
    ctx.fillRect(x, y, size, size); ctx.strokeRect(x, y, size, size);
    if (checked) { ctx.beginPath(); ctx.lineWidth = 1.25; ctx.moveTo(x + 1.5, y + size * .52); ctx.lineTo(x + size * .4, y + size - 1.5); ctx.lineTo(x + size - 1, y + 1.4); ctx.stroke(); }
    ctx.restore();
  };
  const text = (ctx: CanvasRenderingContext2D, x: number, baseline: number, value: unknown, size = 9, maxWidth?: number) => {
    const valueText = String(value ?? "").replace(/\s+/g, " ").trim();
    if (!valueText) return;
    ctx.save(); ctx.fillStyle = "#111"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    ctx.font = `${size}pt Arial, Helvetica, sans-serif`;
    if (maxWidth) {
      let fontSize = size;
      while (fontSize > 6 && ctx.measureText(valueText).width > maxWidth) { fontSize -= .25; ctx.font = `${fontSize}pt Arial, Helvetica, sans-serif`; }
    }
    ctx.fillText(valueText, x, pageHeightPt - baseline, maxWidth);
    ctx.restore();
  };
  const centered = (ctx: CanvasRenderingContext2D, cx: number, baseline: number, value: unknown, size = 9, maxWidth = 45) => {
    ctx.save(); ctx.fillStyle = "#111"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic"; ctx.font = `${size}pt Arial, Helvetica, sans-serif`;
    const valueText = String(value ?? "").trim(); let fontSize = size;
    while (fontSize > 6 && ctx.measureText(valueText).width > maxWidth) { fontSize -= .25; ctx.font = `${fontSize}pt Arial, Helvetica, sans-serif`; }
    if (valueText) ctx.fillText(valueText, cx, pageHeightPt - baseline, maxWidth);
    ctx.restore();
  };
  const fieldLine = (ctx: CanvasRenderingContext2D, x: number, baseline: number, endX: number) => {
    ctx.save(); ctx.strokeStyle = "#444"; ctx.lineWidth = .45; ctx.beginPath();
    const y = pageHeightPt - baseline + 1.2; ctx.moveTo(x, y); ctx.lineTo(endX, y); ctx.stroke(); ctx.restore();
  };
  const digitBox = (ctx: CanvasRenderingContext2D, x: number, y: number, digit: string) => {
    // The source PDF's candidate fields were cleared from the raster template,
    // including the box outlines. Rebuild the original 16.5 pt cells with
    // slightly taller borders so the digits sit comfortably inside them. Fill
    // first to hide any damaged template strokes underneath the cell.
    ctx.save(); ctx.fillStyle = "#fff"; ctx.fillRect(x, y, 16.5, 18);
    ctx.strokeStyle = "#333"; ctx.lineWidth = .65; ctx.strokeRect(x, y, 16.5, 18);
    ctx.fillStyle = "#111"; ctx.font = "9pt Arial, Helvetica, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (digit) ctx.fillText(digit, x + 8.25, y + 9); ctx.restore();
  };
  const wrapText = (ctx: CanvasRenderingContext2D, value: string, x: number, top: number, width: number, maxHeight: number) => {
    const paragraphs = value.split(/\n+/); const lines: string[] = [];
    for (const paragraph of paragraphs) {
      const words = paragraph.split(/\s+/).filter(Boolean); let line = "";
      for (const word of words) { const next = line ? `${line} ${word}` : word; if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next; }
      if (line) lines.push(line); if (paragraph !== paragraphs[paragraphs.length - 1]) lines.push("");
    }
    const lineHeight = 12; const maxLines = Math.floor(maxHeight / lineHeight);
    lines.slice(0, maxLines).forEach((line, index) => ctx.fillText(line, x, top + index * lineHeight, width));
  };

  const design = contractCopy ? await import("./contractBiodata") : undefined;
  for (let pageNo = 1; pageNo <= 5; pageNo += 1) {
    const image = await drawImage(`/maid-biodata-reference/page-${pageNo}.png`);
    const canvas = document.createElement("canvas"); canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
    const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas is not available for PDF export.");
    ctx.drawImage(image, 0, 0); ctx.scale(canvas.width / pageWidthPt, canvas.height / pageHeightPt);

    if (!contractCopy && pageNo <= 5) {
      // Replace the reference generator credit and restore it consistently on
      // every biodata page using the agency's own domain.
      ctx.save(); ctx.fillStyle = "#fff"; ctx.fillRect(0, 798, pageWidthPt, 22);
      ctx.fillStyle = "#111"; ctx.font = "8pt Arial, Helvetica, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      ctx.fillText("Generated by rinzinagency.com", pageWidthPt / 2, 810);
      ctx.restore();
    }
    if (pageNo === 5) {
      // The contact sheet URL is part of the page artwork rather than a data
      // field, so cover just that row and draw the corrected agency address.
      ctx.save(); ctx.fillStyle = "#fff"; ctx.fillRect(133, 247, 165, 18);
      ctx.fillStyle = "#0563c1"; ctx.font = "11pt Arial, Helvetica, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      const website = "www.rinzinagency.com"; const websiteX = 137.5; const websiteY = 260;
      ctx.fillText(website, websiteX, websiteY);
      ctx.strokeStyle = "#0563c1"; ctx.lineWidth = .45; ctx.beginPath(); ctx.moveTo(websiteX, websiteY + 1.6); ctx.lineTo(websiteX + ctx.measureText(website).width, websiteY + 1.6); ctx.stroke();
      ctx.restore();
    }

    if (pageNo === 1) {
      [[70,668.6,352],[99,621.2,352],[90,573.8,352],[192,551.5,352],[177,479.2,352],
       [79,455.5,352],[113,431.8,352],[127,408.2,352],[107,384.6,352],[130,360.9,352],[144,337.3,352]]
        .forEach(([x,y,end]) => fieldLine(ctx,x,y,end));
      text(ctx, 70.9, 668.6, maid.fullName, 9, 280);
      const age = getBiodataAge(maid, dateOfBirth);
      const ageDigits = age == null ? "" : String(age).padStart(2,"0").slice(-2);
      // Keep the six DOB cells in three visibly separated pairs (DD MM YY).
      [[100,186],[116.5,186],[139,186],[155.5,186],[178,186],[194.5,186],[267,186],[284,186]].forEach(([x,y],index) => digitBox(ctx,x,y,index<6?(dob[index] ?? ""):ageDigits[index-6] ?? ""));
      text(ctx, 99.2, 621.2, maid.placeOfBirth, 9, 260);
      const heightDigits=String(maid.height ?? "").replace(/\D/g, ""), weightDigits=String(maid.weight ?? "").replace(/\D/g, "");
      [[113,234],[130,234],[147,234],[218,234],[235,234]].forEach(([x,y],index)=>digitBox(ctx,x,y,index<3?(heightDigits[index] ?? ""):(weightDigits[index-3] ?? "")));
      // Replace the template unit labels so they keep a clear gap from the
      // taller numeric cells, especially after the final weight digit.
      ctx.save(); ctx.fillStyle = "#fff"; ctx.fillRect(166, 233, 20, 19); ctx.fillRect(253, 233, 25, 19);
      ctx.fillStyle = "#111"; ctx.font = "9pt Arial, Helvetica, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
      ctx.fillText("cm", 169, 247); ctx.fillText("kg", 261, 247); ctx.restore();
      text(ctx,90.7,573.8,String(maid.nationality || "").replace(/\s*maid$/i,""),9,260);
      text(ctx,192.8,551.5,maid.homeAddress,9,160);
      text(ctx,218.3,506.1,maid.airportRepatriation,9,135);
      text(ctx,177.2,479.2,agency.homeCountryContactNumber,9,175);
      text(ctx,79.4,455.1,maid.religion,9,260); text(ctx,113.4,432.4,maid.educationLevel,9,235);
      text(ctx,127.6,409.7,maid.numberOfSiblings,9,210); text(ctx,107.7,387.1,maid.maritalStatus,9,220);
      text(ctx,130.4,361.6,maid.numberOfChildren,9,210); text(ctx,144.6,338.9,intro.agesOfChildren,9,205);
      text(ctx,114.5,286,intro.allergies,9,440); text(ctx,351.5,192,intro.otherIllnesses,9,90);
      // The source artwork splits the underline after "Others" into three
      // short strokes. Join them into one continuous write-in line.
      ctx.save(); ctx.strokeStyle = "#111"; ctx.lineWidth = .45; ctx.beginPath();
      ctx.moveTo(354, pageHeightPt - 192 + 1.2); ctx.lineTo(535, pageHeightPt - 192 + 1.2);
      ctx.stroke(); ctx.restore();
      text(ctx,126.1,167.4,intro.physicalDisabilities,9,420); text(ctx,126.1,143.6,intro.dietaryRestrictions,9,420);
      text(ctx,424,120.1,intro.foodHandlingOther ?? "",9,125);
      const checks = [
        ["mentalIllness",187,239.2],["epilepsy",187,227.4],["asthma",187,215.6],["diabetes",187,203.7],["hypertension",187,192],
        ["tuberculosis",433,239.2],["heartDisease",433,227.4],["malaria",433,215.6],["operations",433,203.7],
      ] as const;
      for (const [key,x,y] of checks) { const top = pageHeightPt - y - 7; checkedBox(ctx,x,top,contractCopy ? illness[key]===true : Boolean(illness[key])); checkedBox(ctx,x+70.7,top,contractCopy ? illness[key]===false : !Boolean(illness[key])); }
      checkedBox(ctx,162, pageHeightPt-120.1-7, preferences.includes("pork"));
      checkedBox(ctx,276, pageHeightPt-120.1-7, preferences.includes("beef"));
      if (photoUrl) {
        try {
          const photo = await drawImage(photoUrl); const bx=375, by=163, bw=180, bh=314; const scale=Math.max(bw/photo.naturalWidth,bh/photo.naturalHeight); const sw=bw/scale, sh=bh/scale;
          ctx.save(); ctx.beginPath(); ctx.rect(bx,by,bw,bh); ctx.clip(); ctx.drawImage(photo,(photo.naturalWidth-sw)/2,(photo.naturalHeight-sh)/2,sw,sh,bx,by,bw,bh);
          // Profile photos imported from the old portal may carry its centered
          // watermark. Apply the agency domain in the same unobtrusive band.
          const markWidth = 94; const markHeight = 13; const markX = bx + (bw - markWidth) / 2; const markY = by + (bh - markHeight) / 2;
          ctx.fillStyle = "rgba(0,0,0,.34)"; ctx.fillRect(markX, markY, markWidth, markHeight);
          ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "5.5pt Arial, Helvetica, sans-serif";
          ctx.fillText("rinzinagency.com", bx + bw / 2, markY + markHeight / 2);
          ctx.restore();
          // Match the reference layout: a complete outer frame surrounds the
          // photo, with a small, even inset on every side.
          // Clear the template's old bottom rule first so it does not show as
          // a second line beneath the rebuilt frame.
          ctx.save(); ctx.fillStyle = "#fff"; ctx.fillRect(360, 478, 210, 6); ctx.restore();
          ctx.save(); ctx.strokeStyle = "#333"; ctx.lineWidth = .7;
          ctx.strokeRect(364, 153, 202, 334); ctx.restore();
        } catch { /* leave the reference photo area blank */ }
      }
      text(ctx,365.7,704.4,`Ref. Code: ${maid.referenceCode}`,contractCopy ? 9 : 12,190);
      const type = String(maid.type || "").replace(/\s*maid$/i, "").trim(); const nat = String(maid.nationality || "").replace(/\s*maid$/i, "").trim();
      text(ctx,365.7,691.6,[type,nat].filter(Boolean).map(value=>`${value} Helper`).join(" / "),contractCopy ? 8 : 12,190);
    }
    if (pageNo === 2) {
      fieldLine(ctx,143,734.3,204); fieldLine(ctx,126,710.5,562);
      centered(ctx,177.2,734.3,skills.offDaysPerMonth,9,40); text(ctx,126,710.5,skills.availabilityRemark,9,425);
      const evalRows = [
        ["Based on FDW’s declaration, no evaluation/observation by Singapore EA or overseas training centre/EA",42,604.4],
        ["Interviewed by Singapore EA",42,580.8],["Interviewed via telephone/teleconference",53.5,568.8],
        ["Interviewed via videoconference",53.5,556.9],["Interviewed in person",53.5,544.9],
        ["Interviewed in person and also made observation of FDW in the areas of work listed in table",53.5,533],
      ] as const;
      for (const [label,x,y] of evalRows) {
        const selected = evaluationMethods.some((method) => method.toLowerCase() === label.toLowerCase() || (label.startsWith("Based on") && /based on.*declaration/i.test(method)));
        checkedBox(ctx,x,pageHeightPt-y-7,selected);
      }
      const rowY=[440.9,391.3,340.3,292.1,243.9,195.7,147.5];
      workAreas.forEach((cfg,index)=>{
        const y=rowY[index]; const willing=cfg.willing === true || String(cfg.willing).toLowerCase()==="yes";
        const experienced=cfg.experience === true || String(cfg.experience).toLowerCase()==="yes";
        const answer=(value:unknown,yes:boolean)=>yes?"Yes":!contractCopy || value===false || String(value).toLowerCase()==="no"?"No":"";
        centered(ctx,241.5,y,answer(cfg.willing,willing),9,44); centered(ctx,293.5,y,answer(cfg.experience,experienced),9,44);
        const years=String(cfg.yearsOfExperience ?? "").trim(); if(experienced && years) centered(ctx,293.5,y-12,`${years} yr${years==="1"?"":"s"}`,8,44);
        const noteMap=(skills.workAreaNotes ?? {}) as Record<string,string>; const note=noteMap[workAreaOrder[index]] ?? "";
        if(note) text(ctx, index===0?140:130, [423.6,0,0,0,231.1,183.1,135.6][index],note,8,85);
        const rating=String(cfg.evaluation ?? "").trim(); if(rating) text(ctx,320,y, rating,8,230);
      });
    }
    if (pageNo === 3) {
      ctx.save(); ctx.strokeStyle="#555"; ctx.lineWidth=.45;
      const xLines=[29.5,83.2,135.5,205.5,275.5,477.5,569.5];
      xLines.forEach(x=>{ctx.beginPath();ctx.moveTo(x,163);ctx.lineTo(x,263);ctx.stroke();});
      // Give every history row the same height so wrapped duties have room
      // without shrinking the font or spilling into the Remarks column.
      [163,188,213,238,263].forEach(y=>{ctx.beginPath();ctx.moveTo(29.5,y);ctx.lineTo(569.5,y);ctx.stroke();});
      ctx.restore();
      const rows = [[666,163],[641,188],[616,213],[591,238]] as const;
      const dutiesCell = (value: unknown, x: number, top: number, width: number, height: number) => {
        const content = String(value ?? "").replace(/\s+/g, " ").trim();
        if (!content) return;
        ctx.save(); ctx.beginPath(); ctx.rect(x, top, width, height); ctx.clip();
        ctx.fillStyle = "#111"; ctx.textAlign = "left"; ctx.textBaseline = "top"; ctx.font = "7pt Arial, Helvetica, sans-serif";
        const words = content.split(" "); const lines: string[] = []; let line = "";
        for (const word of words) {
          const next = line ? `${line} ${word}` : word;
          if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; }
          else line = next;
        }
        if (line) lines.push(line);
        const lineHeight = 9;
        lines.slice(0, Math.max(1, Math.floor(height / lineHeight))).forEach((lineText, lineIndex) => ctx.fillText(lineText, x, top + lineIndex * lineHeight));
        ctx.restore();
      };
      employment.slice(0,4).forEach((raw,index)=>{
        const row=raw as Record<string,unknown>; const baseline=rows[index][0];
        text(ctx,46.5,baseline,row.from,8.5,45); text(ctx,99.5,baseline,row.to,8.5,45);
        text(ctx,150.1,baseline,row.country,8.5,65); text(ctx,215.5,baseline,row.employer,8.5,64);
        const rowTop = [163,188,213,238][index]; const rowBottom = [188,213,238,263][index];
        dutiesCell(row.duties, 284.3, rowTop + 2, 190, rowBottom - rowTop - 4);
        text(ctx,485.9,baseline,row.remarks,8.2,67);
      });
      const inSingapore=employment.some((entry)=>String((entry as Record<string,unknown>).country ?? "").toLowerCase().includes("singapore"));
      checkedBox(ctx,315,301,inSingapore); checkedBox(ctx,420,301,!contractCopy && !inSingapore);
      const interviewLabels=["FDW is not available for interview","FDW can be interviewed by phone","FDW can be interviewed by video-conference","FDW can be interviewed in person"];
      const interviewY=[294.4,282.3,270.6,258.8];
      // Remove only the scanned checkbox artifacts. Keep the source labels
      // untouched; they begin at x≈70 pt. Place each fresh box in the printed
      // checkbox column (x≈46 pt), leaving a consistent gap before the text.
      ctx.save(); ctx.fillStyle = "#fff";
      interviewY.forEach((baseline) => ctx.fillRect(43, pageHeightPt - baseline - 3, 23, 12));
      ctx.restore();
      interviewLabels.forEach((label,index)=>checkedBox(ctx,46,pageHeightPt-interviewY[index]-5,interviews.includes(label)));
    }
    if (pageNo === 4) {
      ctx.save(); ctx.strokeStyle="#111"; ctx.lineWidth=.65; ctx.strokeRect(35.5,86.5,532,326); ctx.restore();
      ctx.save(); ctx.fillStyle="#111"; ctx.textAlign="left"; ctx.textBaseline="top"; ctx.font="9pt Arial, Helvetica, sans-serif";
      wrapText(ctx,remarks,41,92,510,314); ctx.restore();
      text(ctx,36.9,368.6,maid.fullName,9,280); text(ctx,343.8,368.6,agency.contactPerson,9,180);
    }
    design?.styleContractBiodata(ctx, pageNo, 5);
    if (pageNo > 1) pdf.addPage();
    // JPEG keeps each full-page raster compressed in the PDF stream. PNGs were
    // being embedded as raw RGB data (about 6 MB per page) and made exports too
    // large to attach to enquiry emails.
    pdf.addImage(canvas.toDataURL("image/jpeg", 0.9), "JPEG", 0, 0, A4_W_MM, A4_H_MM);
    design?.labelContractBiodata(pdf, pageNo);
  }
  pdf.setProperties({
    title: `${maid.fullName || maid.referenceCode} Bio-data`,
    subject: contractCopy ? "Worker biodata - unsigned review sample" : `MAID_PROFILE_JSON_BASE64:${encodeBase64Utf8(JSON.stringify(buildImportPayloadWithPhoto(maid)))}`,
    creator: "Helped Maid Portal",
  });
  return pdf.output("blob");
};

export const createMaidProfilePdf = async (maid: MaidProfile, contractCopy = false): Promise<Blob> => {
  // All profiles use the same data-driven MOM form. Never reuse a filled
  // candidate PDF as a template because it contains personal information.
  const canvasPdf = await exportMaidProfileFromReference(maid,contractCopy);
  if (!canvasPdf) throw new Error("Could not render this maid bio-data form. Please retry the export.");
  return canvasPdf;
};

export const exportMaidProfileToPdf = async (maid: MaidProfile) => {
  const blob = await createMaidProfilePdf(maid);
  downloadBlob(getMaidExportFilename(maid, "pdf"), blob);
};

export const openMaidProfilePdfPreview = async (maid: MaidProfile) => {
  // Reserve the tab during the click gesture so browsers do not block it after
  // the asynchronous PDF rendering finishes.
  const previewWindow = window.open("about:blank", "_blank");
  if (!previewWindow) throw new Error("Allow pop-ups to view the maid bio-data PDF.");

  try {
    previewWindow.document.title = `${maid.fullName || maid.referenceCode} Bio-data`;
    previewWindow.document.body.textContent = "Preparing PDF preview…";
    const blob = await createMaidProfilePdf(maid);
    previewWindow.location.replace(URL.createObjectURL(blob));
  } catch (error) {
    previewWindow.close();
    throw error;
  }
};

export const exportMaidProfilesToPdf = async (maids: MaidProfile[]) => {
  const { PDFDocument, StandardFonts, rgb } = await loadPdfLib();
  const pdf = await PDFDocument.create();
  pdf.setTitle("Maids Export");
  pdf.setSubject(`MAIDS_CSV_BASE64:${encodeBase64Utf8(buildMaidsCsv(maids))}`);
  pdf.setCreator("Helped Maid Portal");
  pdf.setProducer("Helped Maid Portal");

  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const boldFont = await pdf.embedFont(StandardFonts.HelveticaBold);
  const pageSize: [number, number] = [595.28, 841.89];
  const margin = 42;
  const rowHeight = 18;
  const columns = [
    { label: "Reference", width: 90 },
    { label: "Name", width: 160 },
    { label: "Nationality", width: 100 },
    { label: "Type", width: 88 },
    { label: "Status", width: 65 },
    { label: "Public", width: 50 },
  ];

  let page = pdf.addPage(pageSize);
  let y = pageSize[1] - margin;

  const drawHeader = () => {
    page.drawText("Maids PDF Export", {
      x: margin,
      y,
      size: 18,
      font: boldFont,
      color: rgb(0.07, 0.38, 0.3),
    });
    y -= 22;
    page.drawText(`Total records: ${maids.length}`, {
      x: margin,
      y,
      size: 9,
      font,
      color: rgb(0.4, 0.44, 0.5),
    });
    y -= 18;

    let x = margin;
    columns.forEach((column) => {
      page.drawText(column.label, {
        x,
        y,
        size: 9,
        font: boldFont,
        color: rgb(0.12, 0.14, 0.18),
      });
      x += column.width;
    });
    y -= 12;
  };

  const newPage = () => {
    page = pdf.addPage(pageSize);
    y = pageSize[1] - margin;
    drawHeader();
  };

  const fit = (value: string, width: number) => {
    const text = normalizeText(value);
    if (font.widthOfTextAtSize(text, 8) <= width) return text;
    let trimmed = text;
    while (trimmed.length > 1 && font.widthOfTextAtSize(`${trimmed}...`, 8) > width) {
      trimmed = trimmed.slice(0, -1);
    }
    return `${trimmed}...`;
  };

  drawHeader();

  maids.forEach((maid) => {
    if (y < margin + rowHeight) newPage();
    let x = margin;
    const values = [
      maid.referenceCode,
      maid.fullName,
      maid.nationality,
      maid.type,
      maid.status || "available",
      maid.isPublic ? "Yes" : "No",
    ];
    values.forEach((value, index) => {
      page.drawText(fit(String(value ?? ""), columns[index].width - 6), {
        x,
        y,
        size: 8,
        font,
        color: rgb(0.12, 0.14, 0.18),
      });
      x += columns[index].width;
    });
    y -= rowHeight;
  });

  const bytes = await pdf.save({ useObjectStreams: false });
  downloadBytes(`maids-${new Date().toISOString().slice(0, 10)}.pdf`, bytes, "application/pdf");
};
