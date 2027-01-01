import type { AiAgentId } from "./prompts";

type AppDataLike = {
  companyProfile?: Record<string, unknown>;
  momPersonnel?: Array<Record<string, unknown>>;
  testimonials?: Array<Record<string, unknown>>;
  maids?: Array<Record<string, unknown>>;
  enquiries?: Array<Record<string, unknown>>;
  clients?: Array<Record<string, unknown>>;
  requests?: Array<Record<string, unknown>>;
  requestConversations?: Array<Record<string, unknown>>;
  requestMessages?: Array<Record<string, unknown>>;
  chatMessages?: Array<Record<string, unknown>>;
  employers?: Array<Record<string, unknown>>;
  employmentContracts?: Array<Record<string, unknown>>;
  ats?: {
    applications?: Array<Record<string, unknown>>;
    profiles?: Array<Record<string, unknown>>;
    scores?: Record<string, Record<string, unknown>>;
    documents?: Record<string, Array<Record<string, unknown>>>;
    history?: Record<string, Array<Record<string, unknown>>>;
  };
};

export type AiActorContext = {
  role: "public" | "employer" | "agency" | "admin" | "applicant";
  userId?: string | number;
  clientId?: number;
  agencyId?: number;
  agencyName?: string;
  ip?: string;
};

export type AiToolContext = {
  agentId: AiAgentId;
  input: Record<string, unknown>;
  actor: AiActorContext;
  data: AppDataLike;
};

const text = (value: unknown) => (typeof value === "string" ? value : "");
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const lower = (value: unknown) => text(value).toLowerCase();
const list = <T>(value: T[] | undefined) => (Array.isArray(value) ? value : []);
const maidIsAvailable = (maid: Record<string, unknown>) => lower(maid.status).trim() === "available";

const includesAny = (source: unknown, needles: string[]) => {
  const value = JSON.stringify(source ?? {}).toLowerCase();
  return needles.some((needle) => value.includes(needle.toLowerCase()));
};

const maidTier = (m: Record<string, unknown>) =>
  maidIsAvailable(m) ? 0 :
  lower(m.type).includes("transfer") ? 1 : 2;

type SkillKey = "elderlycare" | "childcare" | "cooking" | "disabled" | "general" | "pet";

const SKILL_PATTERNS: Record<SkillKey, string[]> = {
  elderlycare: ["elderly", "elder", "aged care", "aged", "dementia", "wheelchair", "senior", "bedridden", "stroke", "old folk"],
  childcare: ["childcare", "child care", "infant", "newborn", "baby", "toddler", "kids", "children", "babysit"],
  cooking: ["cook", "cooking", "chef", "bake", "baking", "meal", "food prep"],
  disabled: ["disabled", "disability", "special needs", "wheelchair bound", "physically challenged"],
  general: ["housework", "cleaning", "housekeeping", "general housework", "household chores"],
  pet: ["dog", "cat", "pet", "animal"],
};

const MAID_ORIGIN_PATTERNS: Record<string, string[]> = {
  darjeeling: ["darjeeling"],
  manipur: ["manipur", "manipuri"],
  sikkim: ["sikkim"],
  mizoram: ["mizoram"],
  "arunachal pradesh": ["arunachal pradesh", "arunachal"],
  assam: ["assam"],
  punjabi: ["punjabi", "punjab"],
};

const MAID_NATIONALITY_PATTERNS: Record<string, string[]> = {
  filipino: ["filipino", "filipina", "philippines"],
  indonesian: ["indonesian", "indonesia"],
  myanmar: ["myanmar", "burmese"],
  indian: ["indian"],
  nepali: ["nepali", "nepalese"],
  "sri lankan": ["sri lankan", "srilankan"],
  bangladeshi: ["bangladeshi", "bangladesh"],
};

// Short terms used by the agency's profile reference codes (for example,
// IND-DAR-SAR-9048). Manage Maid Profiles searches names and reference codes.
const MAID_REFERENCE_CODE_TOKENS: Record<string, string[]> = {
  darjeeling: ["dar"],
  manipur: ["man", "mp"],
  sikkim: ["sik"],
  mizoram: ["miz"],
  "arunachal pradesh": ["aru"],
  assam: ["ass"],
  punjabi: ["pun"],
};

const getMaidOrigin = (maid: Record<string, unknown>) => {
  const agencyContact = (maid.agencyContact ?? {}) as Record<string, unknown>;
  const introduction = (maid.introduction ?? {}) as Record<string, unknown>;
  const skillsPreferences = (maid.skillsPreferences ?? {}) as Record<string, unknown>;
  return [
    maid.placeOfBirth,
    agencyContact.indianMaidCategory,
    introduction.indianMaidCategory,
    skillsPreferences.indianMaidCategory,
  ]
    .map((value) => text(value).trim().toLowerCase())
    .filter(Boolean)
    .join(" ");
};

const maidMatchesOrigin = (maid: Record<string, unknown>, origin: string) => {
  const aliases = MAID_ORIGIN_PATTERNS[origin] ?? [origin];
  if (aliases.some((alias) => getMaidOrigin(maid).includes(alias))) return true;

  const referenceTokens = MAID_REFERENCE_CODE_TOKENS[origin];
  const maidTokens = text(maid.referenceCode).toLowerCase().split(/[^a-z0-9]+/);
  return Boolean(referenceTokens?.some((token) => maidTokens.includes(token)));
};

const findMaidNationality = (query: string) =>
  Object.entries(MAID_NATIONALITY_PATTERNS).find(([, aliases]) =>
    aliases.some((alias) => query.includes(alias)),
  )?.[0];

const maidMatchesNationality = (maid: Record<string, unknown>, nationality: string) =>
  (MAID_NATIONALITY_PATTERNS[nationality] ?? [nationality])
    .some((alias) => lower(maid.nationality).includes(alias));

/** Answer simple roster counts using the same visibility and text-search
 * semantics as Manage Maid Profiles. Origin filters use recorded birthplace,
 * agency category, and exact reference-code tokens rather than name substrings. */
export const answerAgencyMaidCountQuestion = (
  maids: Array<Record<string, unknown>>,
  agencyId: number,
  query: string,
) => {
  if (!/\b(?:how many|count|number of|total)\b/i.test(query)) return null;
  const raw = query.toLowerCase();
  const normalized = raw.replace(/\bdazzling\b|\bdarling\b/g, "darjeeling");
  const findOrigin = (value: string) => Object.entries(MAID_ORIGIN_PATTERNS).find(([, aliases]) =>
    aliases.some((alias) => value.includes(alias)),
  )?.[0];
  const categoryClauses = normalized.split(/\bor\b/).map((clause) => clause.trim()).map((clause) => ({
    origin: findOrigin(clause),
    nationality: findMaidNationality(clause),
  })).filter((category) => category.origin || category.nationality);
  const separateCategories = [...new Map(categoryClauses.map((category) => [
    `${category.origin ?? ""}:${category.nationality ?? ""}`,
    category,
  ])).values()];
  const origin = findOrigin(normalized);
  const nationality = findMaidNationality(normalized);
  const mentionsRoster = /\b(?:maid|maids|helper|helpers|fdw|profile|profiles|listing|listings|public|hidden|internal|available)\b/i.test(normalized);
  if (!mentionsRoster && !origin && !nationality) return null;

  const agencyMaids = maids.filter((maid) => Number(maid.agencyId) === agencyId);
  const publicRequested = /\bpublic\b/i.test(normalized);
  const hiddenRequested = /\b(?:hidden|internal|private)\b/i.test(normalized);
  const availableRequested = /\bavailable\b/i.test(normalized);
  const countMatches = (filterOrigin?: string, filterNationality?: string) => agencyMaids.filter((maid) => {
    if (publicRequested && !maid.isPublic) return false;
    if (hiddenRequested && maid.isPublic) return false;
    if (availableRequested && !maidIsAvailable(maid)) return false;
    if (filterNationality && !maidMatchesNationality(maid, filterNationality)) return false;
    if (filterOrigin && !maidMatchesOrigin(maid, filterOrigin)) return false;
    return true;
  }).length;
  if (/\bor\b/i.test(normalized) && separateCategories.length > 1) {
    const categoryCounts = separateCategories.map(({ origin: categoryOrigin, nationality: categoryNationality }) => {
      const name = categoryNationality === "nepali"
        ? "Nepalese/Nepali"
        : (categoryOrigin ?? categoryNationality ?? "").replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
      const label = categoryOrigin
        ? `${name} origin/category`
        : `${name} nationality`;
      return `• ${label}: ${countMatches(categoryOrigin, categoryNationality)}`;
    });
    return `Current agency roster counts:\n${categoryCounts.join("\n")}\nEach requested category is counted separately.`;
  }
  const matches = countMatches(origin, nationality);
  const scope = publicRequested ? "public" : hiddenRequested ? "hidden/internal" : "all";
  const descriptor = origin ? `${origin}-origin` : "";
  const qualifier = [scope === "all" ? "" : scope, availableRequested ? "available" : "", descriptor]
    .filter(Boolean)
    .join(" ");
  const noun = matches === 1 ? "profile" : "profiles";
  const denominator = publicRequested ? ` There are ${agencyMaids.filter((maid) => maid.isPublic).length} public profiles in total.` : "";
  const originNote = origin
    ? " This uses recorded birthplace, agency origin category, or an exact origin token in the reference code."
    : "";
  return `There ${matches === 1 ? "is" : "are"} ${matches} ${qualifier ? `${qualifier} ` : ""}helper ${noun} in this agency's roster.${denominator}${originNote}`;
};

/** Return exact roster names for a clear category/visibility follow-up. */
export const answerAgencyMaidRosterQuestion = (
  maids: Array<Record<string, unknown>>,
  agencyId: number,
  conversation: string,
  currentRequest: string = conversation,
) => {
  const query = conversation.toLowerCase().replace(/\bdazzling\b|\bdarling\b/g, "darjeeling");
  const request = currentRequest.toLowerCase().replace(/\bdazzling\b|\bdarling\b/g, "darjeeling");
  if (!/\b(?:show|list|name|names|who|which)\b/i.test(request) || !/\b(?:these|those|them|girls?|maids?|helpers?|profiles?|darjeeling|manipur|sikkim|mizoram|assam|punjabi)\b/i.test(request)) return null;
  const origin = Object.entries(MAID_ORIGIN_PATTERNS).find(([, aliases]) => aliases.some((alias) => query.includes(alias)))?.[0];
  if (!origin) return null;
  const nationality = findMaidNationality(query);
  const publicRequested = /\bpublic\b/i.test(query);
  const hiddenRequested = /\b(?:hidden|internal|private)\b/i.test(query);
  const availableRequested = /\bavailable\b/i.test(query);
  const records = maids
    .filter((maid) => Number(maid.agencyId) === agencyId)
    .filter((maid) => !publicRequested || maid.isPublic === true)
    .filter((maid) => !hiddenRequested || maid.isPublic !== true)
    .filter((maid) => !availableRequested || maidIsAvailable(maid))
    .filter((maid) => !nationality || maidMatchesNationality(maid, nationality))
    .filter((maid) => maidMatchesOrigin(maid, origin))
    .filter((maid) => Boolean(text(maid.fullName).trim()))
    .sort((left, right) => text(left.fullName).localeCompare(text(right.fullName)));
  const limited = records.slice(0, 30);
  const visibility = publicRequested ? "public" : hiddenRequested ? "hidden/internal" : "agency";
  const names = limited.map((maid) => `• ${text(maid.fullName)} (Ref: ${text(maid.referenceCode) || "not recorded"})`).join("\n");
  return records.length
    ? `I found ${records.length} ${visibility} helper profile${records.length === 1 ? "" : "s"} matching the Manage Maid Profiles search for ${origin}:\n${names}${records.length > limited.length ? `\nShowing ${limited.length} of ${records.length}; open Manage Maid Profiles for the full list.` : ""}`
    : `There are no ${visibility} ${origin} helper profiles in the authenticated agency roster.`;
};

const detectSkills = (message: string): SkillKey[] => {
  const msg = message.toLowerCase();
  return (Object.keys(SKILL_PATTERNS) as SkillKey[]).filter((skill) =>
    SKILL_PATTERNS[skill].some((kw) => msg.includes(kw)),
  );
};

const COUNT_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20,
  couple: 2, few: 3,
};

const extractRequestedCount = (message: string): number => {
  const countToken = String.raw`(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|couple|few)`;
  const match = message.match(
    new RegExp(
      String.raw`\b(?:top|list|show|suggest|recommend|find|give(?:\s+me)?|need|want|provide|see|looking\s+for)\s+(?:me\s+)?${countToken}\b|\b${countToken}\s+(?:maids?|helpers?|fdws?|candidates?|suggestions?|options?|best)\b`,
      "i",
    ),
  );
  if (match) {
    const token = (match[1] ?? match[2] ?? "").toLowerCase();
    const n = /^\d+$/.test(token) ? parseInt(token, 10) : COUNT_WORDS[token];
    return Number.isFinite(n) && n > 0 ? Math.min(n, 20) : 0;
  }
  return 0;
};

const maidSkillScore = (maid: Record<string, unknown>, skills: SkillKey[]): number => {
  if (skills.length === 0) return 0;
  const workAreas = (maid.workAreas ?? {}) as Record<string, unknown>;
  const workAreaText = JSON.stringify(workAreas).toLowerCase();
  const otherEvidence = JSON.stringify({
    s: maid.skillsPreferences,
    h: maid.employmentHistory,
    i: maid.introduction,
  }).toLowerCase();
  let score = 0;
  for (const skill of skills) {
    const matchingRatings = Object.entries(workAreas)
      .filter(([area]) => SKILL_PATTERNS[skill].some((keyword) => area.toLowerCase().includes(keyword)))
      .map(([, value]) => {
        if (!value || typeof value !== "object") return null;
        const rating = Number((value as Record<string, unknown>).rating);
        return Number.isFinite(rating) && rating >= 1 && rating <= 5 ? rating : null;
      })
      .filter((rating): rating is number => rating !== null);
    if (matchingRatings.length > 0) {
      score += 100 + Math.max(...matchingRatings) * 10;
      continue;
    }
    for (const kw of SKILL_PATTERNS[skill]) {
      if (otherEvidence.includes(kw) || workAreaText.includes(kw)) score += 8;
    }
  }
  return score;
};

const findMaidByName = (
  pool: Array<Record<string, unknown>>,
  message: string,
): Record<string, unknown> | undefined =>
  pool.find((m) => {
    const name = lower(text(m.fullName)).trim();
    return name.length > 3 && message.toLowerCase().includes(name);
  });

const compactMaid = (maid: Record<string, unknown>) => ({
  id: maid.id,
  referenceCode: maid.referenceCode,
  fullName: maid.fullName,
  status: maid.status,
  type: maid.type,
  nationality: maid.nationality,
  languageSkills: maid.languageSkills,
  skillsPreferences: maid.skillsPreferences,
  workAreas: maid.workAreas,
  employmentHistory: maid.employmentHistory,
  introduction: maid.introduction,
  hasPhoto: maid.hasPhoto,
  isPublic: maid.isPublic,
});

const calcAge = (dateOfBirth: unknown) => {
  const dob = text(dateOfBirth);
  if (!dob) return null;
  const birth = new Date(dob);
  if (isNaN(birth.getTime())) return null;
  // Use UTC throughout — new Date("YYYY-MM-DD") parses as UTC midnight, so comparing
  // against local-time today() would produce a one-day error near the birthday.
  const today = new Date();
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  const m = today.getUTCMonth() - birth.getUTCMonth();
  if (m < 0 || (m === 0 && today.getUTCDate() < birth.getUTCDate())) age--;
  return age >= 0 ? age : null;
};

const compactPublicMaid = (maid: Record<string, unknown>) => {
  const intro = (maid.introduction ?? {}) as Record<string, unknown>;
  const sp = (maid.skillsPreferences ?? {}) as Record<string, unknown>;
  const wa = (maid.workAreas ?? {}) as Record<string, Record<string, unknown>>;
  const langs = (maid.languageSkills ?? {}) as Record<string, string>;

  // Readable skill ratings (only rated areas, sorted best first)
  const skillRatings = Object.entries(wa)
    .filter(([, v]) => v && typeof v === "object" && num(v.rating) !== null)
    .sort(([, a], [, b]) => (num(b.rating) ?? 0) - (num(a.rating) ?? 0))
    .map(([area, v]) => `${area}: ${v.evaluation ?? `${v.rating}/5`}`)
    .join("; ") || null;
  const workAreaRatings = Object.entries(wa)
    .filter(([, value]) => value && typeof value === "object" && num(value.rating) !== null)
    .map(([area, value]) => ({
      area,
      rating: num(value.rating),
      evaluation: text(value.evaluation) || null,
    }));
  // employmentHistory arrives as `unknown` on the app-data blob; assert the
  // array shape so list<T>() can infer and each job can be read by field.
  const workExperience = list(maid.employmentHistory as Array<Record<string, unknown>>)
    .map((job) => ({
      country: text(job.country) || null,
      period: [text(job.from), text(job.to)].filter(Boolean).join(" - ") || null,
      duties: text(job.duties) || null,
    }))
    .filter((job) => job.country || job.period || job.duties);

  // Non-poor language skills
  const langSummary = Object.entries(langs)
    .filter(([, level]) => level && !["poor", "none", ""].includes(String(level).toLowerCase()))
    .map(([lang, level]) => `${lang} (${level})`)
    .join(", ") || Object.entries(langs).map(([l, v]) => `${l} (${v})`).join(", ") || null;

  return {
    referenceCode: maid.referenceCode,
    fullName: maid.fullName,
    status: maid.status,
    type: maid.type,
    placeOfBirth: text(maid.placeOfBirth) || null,
    indianMaidCategory:
      text((maid.agencyContact as Record<string, unknown> | undefined)?.indianMaidCategory) ||
      text((maid.introduction as Record<string, unknown> | undefined)?.indianMaidCategory) ||
      text((maid.skillsPreferences as Record<string, unknown> | undefined)?.indianMaidCategory) ||
      null,
    nationality: maid.nationality,
    age: calcAge(maid.dateOfBirth),
    educationLevel: maid.educationLevel,
    religion: maid.religion,
    maritalStatus: maid.maritalStatus,
    numberOfChildren: num(maid.numberOfChildren),
    expectedSalary: num(sp.expectedSalary) ?? null,
    offDaysPerMonth: text(sp.offDaysPerMonth) || null,
    languages: langSummary,
    skillRatings,
    workAreaRatings,
    workExperience,
    // Full narrative profile — primary text the AI should read for introductions and skill matching
    // Only include the published introduction; internal notes are not public.
    profile: text(intro.publicIntro) || null,
  };
};

// Give authenticated agency staff a compact view of the complete roster while
// leaving out direct contact details and other unnecessary sensitive fields.
const compactAgencyMaid = (maid: Record<string, unknown>) => {
  const profile = compactPublicMaid(maid);
  const introduction = (maid.introduction ?? {}) as Record<string, unknown>;
  return {
    referenceCode: profile.referenceCode,
    fullName: profile.fullName,
    status: profile.status,
    visibility: maid.isPublic ? "public" : "hidden/internal",
    type: profile.type,
    nationality: profile.nationality,
    placeOfBirth: profile.placeOfBirth,
    originCategory: profile.indianMaidCategory,
    educationLevel: profile.educationLevel,
    expectedSalary: profile.expectedSalary,
    offDaysPerMonth: profile.offDaysPerMonth,
    languages: profile.languages,
    skillRatings: profile.skillRatings,
    workAreaRatings: profile.workAreaRatings,
    workExperience: profile.workExperience,
    profile: profile.profile || (!maid.isPublic ? text(introduction.intro).slice(0, 800) : null),
    createdAt: text(maid.createdAt) || null,
    updatedAt: text(maid.updatedAt) || null,
  };
};

// Normalises a phone number to E.164 digits (no +) for use in wa.me links.
// Returns "" for invalid/non-digit input (e.g. "N/A", "TBD").
// When the raw value starts with "+" the country code is already explicit — just strip
// non-digits and return. The SG-specific fallbacks only apply to bare local numbers:
//   bare 8-digit "80730757"   → "6580730757"  (SG default for numbers without a prefix)
//   leading-zero "080730757"  → "6580730757"  (common SG entry mistake)
const toE164 = (raw: string): string => {
  const hasPlus = raw.trimStart().startsWith("+");
  let digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (!hasPlus && digits.length === 9 && digits.startsWith("0")) digits = digits.slice(1);
  if (!hasPlus && digits.length === 8) return `65${digits}`;
  return digits;
};

const buildPublicFaqs = (profile: Record<string, unknown>): string[] => {
  const phone = text(profile.contact_phone);
  const whatsapp = text(profile.social_whatsapp_number);
  const email = text(profile.contact_email);
  const contactPerson = text(profile.contact_person);
  const hours = text(profile.office_hours_regular);

  // Show phone and WhatsApp separately when they are different numbers.
  const phoneWhatsappPart = phone && whatsapp && phone !== whatsapp
    ? `call ${phone} / WhatsApp ${whatsapp}`
    : phone
      ? `call/WhatsApp ${phone}`
      : whatsapp
        ? `WhatsApp ${whatsapp}`
        : "";

  const contactLine = [
    contactPerson && `speak to ${contactPerson}`,
    phoneWhatsappPart,
    email && `email ${email}`,
  ]
    .filter(Boolean)
    .join(", ");

  return [
    contactLine
      ? `Contact us: ${contactLine}.${hours ? ` Office hours: ${hours}.` : ""}`
      : hours
        ? `Office hours: ${hours}.`
        : null,

    // Helper types — factual only, no invented timelines or costs
    "Helper types explained: A new (fresh) helper is someone who has not yet worked in Singapore as a domestic worker. A transfer helper is someone who is currently working in Singapore and is transferring to a new employer. An Ex-Singapore helper has previously worked in Singapore and is now back in their home country. Contact the agency directly for processing timelines and placement costs as these vary by case.",

    // Nationalities — intentionally left blank here; the AI must use agencyHighlights.nationalitiesOffered from live data only

    // Skills available
    "Skills and specialisations: Helpers are matched by skillset including childcare (infant, toddler, school-age children), elderly care (bedridden, dementia, wheelchair-bound seniors), cooking, general housework and cleaning, disabled care, and pet care. Mention your specific needs and the AI will shortlist the most relevant helpers.",

    // Enquiry
    "To enquire about a specific helper or general hiring, submit an enquiry form at /enquiry2 or contact the agency directly by phone or WhatsApp. Include your preferred nationality, required skills, budget, and start date for the fastest response.",

    // Complaints
    "For complaints or urgent matters, contact the agency immediately via phone or WhatsApp for direct staff assistance.",

    // FDW applicants
    "FDW applicants: If you are a domestic worker looking to register with the agency, submit your 4-step application at /apply-as-maid. You can check your application status anytime at /apply-as-maid/status/{your applicationId}.",

    // Platform navigation
    "Website guide: Browse and filter all helper profiles at /search-maids. View a helper's full biodata at /maids/{referenceCode}. Start the official hiring process for a specific helper at /hire/{referenceCode}. Submit a general hiring enquiry at /enquiry2. Log in to the employer portal at /employer-login.",
  ].filter((s): s is string => s !== null);
};

const buildPlatformGuide = (input: Record<string, unknown>) => ({
  visitorCurrentPage: text(input.currentPath) || "/",
  pages: {
    browseHelpers: "/search-maids — browse and filter all available helper profiles by nationality, skills, type, and more",
    viewHelperProfile: "/maids/{referenceCode} — view a helper's full biodata, skills, and work history",
    hireHelper: "/hire/{referenceCode} — start the official hiring process for a specific helper",
    submitEnquiry: "/enquiry2 — submit a general enquiry (name + contact + message); agency follows up",
    applyAsFDW: "/apply-as-maid — FDW applicants submit their 4-step application here",
    checkApplicationStatus: "/apply-as-maid/status/{applicationId} — FDW applicants check status here",
    employerLogin: "/employer-login — employer portal login",
    faq: "/faq — full FAQ page covering hiring, fees, permits, and more",
  },
  howToHire: [
    "1. Browse helpers — visit /search-maids or ask the receptionist to show options.",
    "2. Pick a helper — view their profile at /maids/{refCode}.",
    "3. Start the hiring process — go to /hire/{refCode}, OR submit an enquiry at /enquiry2 with your requirements and let the agency shortlist for you.",
    "4. Agency reviews requirements, arranges an interview, and confirms your selection.",
    "5. Contract is signed and placement fee arranged.",
    "6. Agency handles MOM work permit application, medical exam, and insurance (typically 2–4 weeks).",
    "7. Helper is deployed to your home.",
  ].join(" "),
  howToEnquire: "Visit /enquiry2. Fill in your name, phone or email, and a message describing your needs (e.g. nationality preference, skills needed, budget). The agency team will review and contact you. For faster response, use the WhatsApp or phone number in contactInfo.",
  howToApplyAsFDW: "Visit /apply-as-maid. Complete the 4-step form — Step 1: Biodata (name, nationality, education, contact); Step 2: Health & Preferences (medical history, religion, food preferences); Step 3: Skills & History (work experience, skills, expected salary); Step 4: Attachments (upload resume, passport copy, certificates). After submitting, track your application at /apply-as-maid/status/{applicationId}.",
  howToSendRequest: "Logged-in employers can submit hiring requests directly from their portal at /client/requests. Public visitors: submit an enquiry at /enquiry2 or contact the agency by phone/WhatsApp — agency staff will create and manage the request on your behalf.",
  helperTypes: {
    fresh: "Fresh helper — first deployment in Singapore. Longer processing time (4–8 weeks). Lower placement cost. Good for employers who prefer to train.",
    transfer: "Transfer helper — currently working in Singapore, changing employer. Faster deployment (1–2 weeks). Already familiar with Singapore environment.",
    exSingapore: "Ex-Singapore helper — previously worked in Singapore, now overseas. Experienced with local standards. Processing similar to fresh.",
  },
});

const buildPublicSiteKnowledge = () => ({
  scope: "Public website only. Agency portal and agency administration content are intentionally excluded.",
  excludedPaths: ["/agency", "/agencyadmin", "/agencyadmin/*"],
  pages: [
    { path: "/", purpose: "Homepage with agency introduction, featured helpers, services, testimonials, and smart maid search." },
    { path: "/search-maids", purpose: "Advanced public helper search by keyword, profile age, maid type, nationality, experience, duties, language, age, marital status, education, height, and religion." },
    { path: "/search-maids/results", purpose: "Public helper results, profile cards, filters, pagination, and shortlist." },
    { path: "/maids/{referenceCode}", purpose: "Public helper profile and biodata for a selected helper." },
    { path: "/hire/{referenceCode}", purpose: "Start the hiring process for a selected helper." },
    { path: "/about", purpose: "Agency background, history, values, support, and international placements." },
    { path: "/services", purpose: "Domestic helper placement and related agency services." },
    { path: "/enquiry2", purpose: "Submit a general hiring enquiry and requirements." },
    { path: "/faq", purpose: "Public answers about helper types, hiring, levy, medical checks, permits, and employment matters." },
    { path: "/contact", purpose: "Agency contact information, address, opening hours, and map." },
    { path: "/apply-as-maid", purpose: "Four-step public FDW application with biodata, preferences, skills, history, and documents." },
    { path: "/apply-as-maid/status/{applicationId}", purpose: "Applicant status tracking." },
    { path: "/employer-login", purpose: "Employer login and account access." },
  ],
  responseRule: "Answer navigation and website-content questions only from these public pages and the supplied public FAQ/contact context. Never describe, expose, or direct visitors into agency portal features.",
});

const scoreMaid = (maid: Record<string, unknown>, input: Record<string, unknown>) => {
  let score = 35;
  const reasons: string[] = [];
  const nationality = lower(input.nationalityPreference || input.nationality);
  const budget = num(input.budget);
  const expectedSalary =
    num((maid as { expectedSalary?: unknown }).expectedSalary) ??
    num((maid.skillsPreferences as Record<string, unknown> | undefined)?.expectedSalary);

  if (nationality && lower(maid.nationality).includes(nationality)) {
    score += 15;
    reasons.push(`matches nationality preference (${maid.nationality})`);
  }
  if (input.childcareExperience && includesAny(maid, ["childcare", "child care", "infant", "newborn"])) {
    score += 14;
    reasons.push("has childcare-related experience");
  }
  if (input.elderlyCareExperience && includesAny(maid, ["elderly", "aged care", "dementia"])) {
    score += 14;
    reasons.push("has elderly care experience");
  }
  if (input.cookingSkills && includesAny(maid, ["cook", "cooking", "meal", "food"])) {
    score += 10;
    reasons.push("mentions cooking skills");
  }
  const language = lower(input.languageSkills || input.language);
  if (language && includesAny(maid.languageSkills, [language])) {
    score += 8;
    reasons.push(`matches language requirement (${language})`);
  }
  if (budget && expectedSalary && expectedSalary <= budget) {
    score += 10;
    reasons.push("appears within stated budget");
  }
  if (maid.hasPhoto) score += 3;
  if (maid.status && maidIsAvailable(maid)) score += 6;

  return {
    maid: compactMaid(maid),
    score: Math.max(0, Math.min(100, score)),
    reasons: reasons.length ? reasons : ["partial profile match based on available biodata"],
  };
};

const getEmployerContext = (data: AppDataLike, actor: AiActorContext) => {
  const requests = list(data.requests).filter((item) => item.clientId === actor.clientId);
  const requestIds = new Set(requests.map((item) => item.id));
  const conversations = list(data.requestConversations).filter((item) =>
    requestIds.has(item.requestId),
  );
  const conversationIds = new Set(conversations.map((item) => item.id));
  return {
    requests,
    contracts: list(data.employmentContracts).filter((contract) =>
      requests.some((request) =>
        list(request.maidReferences as string[] | undefined).includes(text(contract.maidReferenceCode)),
      ),
    ),
    messages: list(data.requestMessages)
      .filter((message) => conversationIds.has(message.conversationId))
      .slice(-30),
    notifications: list(data.chatMessages)
      .filter((message) => message.clientId === actor.clientId)
      .slice(-30),
  };
};

const getAgencyContext = (data: AppDataLike, actor: AiActorContext, input: Record<string, unknown>) => {
  const agencyId = actor.agencyId;
  const agencyMaids = list(data.maids).filter((item) => item.agencyId === agencyId);
  const agencyRequests = list(data.requests).filter((item) => item.agencyId === agencyId);
  // The agency inbox and agency reports include legacy/unassigned enquiries
  // alongside records explicitly assigned to this agency. Mirror that rule so
  // the AI's enquiry totals and open list match the portal.
  const agencyEnquiries = list(data.enquiries).filter((item) =>
    !item.agencyId || Number(item.agencyId) === agencyId,
  );
  const agencyMessages = list(data.chatMessages).filter((item) => item.agencyId === agencyId);
  const agencyContracts = list(data.employmentContracts).filter((item) => item.agencyId === agencyId);
  const agencyApplications = list(data.ats?.applications).filter((item) => item.agencyId === agencyId);
  const publicAgencyMaids = agencyMaids.filter((maid) => maid.isPublic);
  const newestAgencyMaids = [...agencyMaids].sort((left, right) =>
    Date.parse(text(right.updatedAt) || text(right.createdAt) || "") -
    Date.parse(text(left.updatedAt) || text(left.createdAt) || ""),
  );
  const message = text(input.message);
  const requestedSkills = detectSkills(message);
  const requestedCount = extractRequestedCount(message);
  const availableOnly = /\bavailable\b/i.test(message);
  const matchingMaids = agencyMaids
    .filter((maid) => !availableOnly || maidIsAvailable(maid))
    .map((maid) => ({ maid, score: maidSkillScore(maid, requestedSkills) }))
    .filter(({ score }) => requestedSkills.length === 0 || score > 0)
    .sort((left, right) =>
      right.score - left.score ||
      maidTier(left.maid) - maidTier(right.maid) ||
      Number(right.maid.id || 0) - Number(left.maid.id || 0),
    );
  const namedMaid = findMaidByName(matchingMaids.map(({ maid }) => maid), lower(message));
  const orderedMaidMatches = namedMaid
    ? [namedMaid, ...matchingMaids.map(({ maid }) => maid).filter((maid) => maid !== namedMaid)]
    : matchingMaids.map(({ maid }) => maid);
  const totalMaidMatches = matchingMaids.length;
  const sendCount = requestedCount > 0 ? requestedCount : 10;
  const countBy = (records: Array<Record<string, unknown>>, field: string) =>
    records.reduce<Record<string, number>>((counts, record) => {
      const value = text(record[field]) || "Unknown";
      counts[value] = (counts[value] ?? 0) + 1;
      return counts;
    }, {});
  const dateValue = (record: Record<string, unknown>) =>
    Date.parse(text(record.createdAt) || text(record.updatedAt) || text(record.date) || "") || 0;
  const newestEnquiries = [...agencyEnquiries].sort((a, b) => dateValue(b) - dateValue(a));
  const openEnquiries = newestEnquiries.filter((item) =>
    !["resolved", "replied"].includes(lower(item.status) || "new"),
  );
  const recentEnquiryRecords = newestEnquiries.slice(0, 30).map((item) => ({
    id: item.id,
    status: text(item.status) || "new",
    receivedAt: text(item.createdAt) || text(item.date) || null,
    clientName: text(item.username) || text(item.clientName) || "Anonymous",
    message: text(item.message).slice(0, 500),
    staffNote: text(item.note).slice(0, 240) || null,
    assignedTo: text(item.assignedTo) || null,
  }));
  const pendingRequestRecords = [...agencyRequests]
    .filter((item) => lower(item.status) === "pending")
    .sort((a, b) => dateValue(b) - dateValue(a))
    .slice(0, 25)
    .map((item) => {
      const sanitizeRequirement = (value: unknown, depth = 0): unknown => {
        if (depth > 3 || value == null || typeof value === "boolean" || typeof value === "number") return value;
        if (typeof value === "string") return value.slice(0, 160);
        if (Array.isArray(value)) return value.slice(0, 10).map((entry) => sanitizeRequirement(entry, depth + 1));
        if (typeof value !== "object") return undefined;
        return Object.fromEntries(Object.entries(value as Record<string, unknown>)
          .filter(([key, entry]) => !/name|email|phone|address|contact|password/i.test(key) && entry != null)
          .slice(0, 15)
          .map(([key, entry]) => [key, sanitizeRequirement(entry, depth + 1)]));
      };
      const details = item.details && typeof item.details === "object" && !Array.isArray(item.details)
        ? sanitizeRequirement(item.details)
        : {};
      return {
        id: item.id,
        status: text(item.status),
        type: text(item.type),
        updatedAt: text(item.updatedAt) || text(item.createdAt) || null,
        requirements: details,
        maidReferences: Array.isArray(item.maidReferences) ? item.maidReferences.slice(0, 10) : [],
      };
    });
  const profilesByApplication = new Map(
    list(data.ats?.profiles).map((profile) => [text(profile.applicationId), profile]),
  );
  const applicantStopWords = new Set(["applicant", "applicants", "candidate", "candidates", "show", "find", "list", "tell", "about", "please", "what", "which", "the", "and", "for", "with", "from", "this", "that"]);
  const applicantSearchTerms = lower(message).match(/[a-z0-9._-]{3,}/g)?.filter((term) => !applicantStopWords.has(term)) ?? [];
  const matchedApplicantRecords = agencyApplications
    .map((application) => {
      const profile = profilesByApplication.get(text(application.id)) ?? {};
      const haystack = `${application.id} ${application.applicationCode} ${application.status} ${profile.fullName} ${profile.nationality}`.toLowerCase();
      const matchScore = applicantSearchTerms.filter((term) => haystack.includes(term)).length;
      return { application, profile, matchScore, agencyScore: num(data.ats?.scores?.[text(application.id)]?.score) ?? -1 };
    })
    .filter((item) => applicantSearchTerms.length === 0 || item.matchScore > 0)
    .sort((a, b) => b.matchScore - a.matchScore || b.agencyScore - a.agencyScore || dateValue(b.application) - dateValue(a.application));
  const applicantHighlights = matchedApplicantRecords
    .slice(0, 50)
    .map(({ application, profile }) => {
      const score = data.ats?.scores?.[text(application.id)];
      return {
        id: application.id,
        applicationCode: text(application.applicationCode) || null,
        status: text(application.status) || "Unknown",
        appliedAt: text(application.appliedAt) || null,
        name: text(profile.fullName) || "Unnamed applicant",
        nationality: text(profile.nationality) || "Not recorded",
        yearsOfExperience: num(profile.yearsOfExperience),
        childcareExperience: num(profile.childcareExperience),
        newbornCareExperience: num(profile.newbornCareExperience),
        elderlyCareExperience: num(profile.elderlyCareExperience),
        languages: Array.isArray(profile.languageSkills) ? profile.languageSkills.slice(0, 8) : [],
        expectedSalary: num(profile.expectedSalary),
        availableDate: text(profile.availableDate) || null,
        score: num(score?.score),
        scoreCategory: text(score?.category) || null,
      };
    });
  const contractRecords = [...agencyContracts]
    .sort((a, b) => dateValue(b) - dateValue(a))
    .slice(0, 25)
    .map((contract) => ({
      reference: text(contract.refCode) || text(contract.caseReferenceNumber) || String(contract.id ?? ""),
      employer: text(contract.employerName),
      maid: text(contract.maidName),
      contractDate: text(contract.contractDate) || null,
      updatedAt: text(contract.updatedAt) || text(contract.createdAt) || null,
    }));
  const company = data.companyProfile ?? {};
  return {
    agency: {
      id: agencyId,
      name: actor.agencyName,
    },
    agencyProfile: {
      name: text(company.company_name) || text(company.short_name) || actor.agencyName,
      about: text(company.about_us).slice(0, 500) || null,
      website: text(company.contact_website) || null,
      contactPerson: text(company.contact_person) || null,
      phone: text(company.contact_phone) || null,
      whatsapp: text(company.social_whatsapp_number) || null,
      email: text(company.contact_email) || null,
      officeHours: text(company.office_hours_regular) || null,
      address: [text(company.address_line1), text(company.address_line2), text(company.postal_code)].filter(Boolean).join(", ") || null,
      licenseNumber: text(company.license_no) || null,
    },
    dashboardSummary: {
      maids: agencyMaids.length,
      publicMaids: publicAgencyMaids.length,
      availableMaids: agencyMaids.filter(maidIsAvailable).length,
      enquiries: agencyEnquiries.length,
      requests: agencyRequests.length,
      pendingRequests: agencyRequests.filter((item) => lower(item.status) === "pending").length,
      messages: agencyMessages.length,
      contracts: agencyContracts.length,
      applications: agencyApplications.length,
    },
    operationalSummary: {
      requestsByStatus: countBy(agencyRequests, "status"),
      enquiriesByStatus: countBy(agencyEnquiries, "status"),
      contractsByStatus: countBy(agencyContracts, "status"),
      applicationsByStage: countBy(agencyApplications, "stage"),
    },
    maidMatches: orderedMaidMatches.slice(0, sendCount).map(compactAgencyMaid),
    maidMatchHints: {
      requestedSkills,
      requestedCount,
      sentCount: Math.min(orderedMaidMatches.length, sendCount),
      totalInPool: totalMaidMatches,
      shortfall: requestedCount > 0 && totalMaidMatches < requestedCount
        ? { asked: requestedCount, available: totalMaidMatches }
        : null,
    },
    dataCoverage: {
      enquiries: { total: agencyEnquiries.length, recentIncluded: recentEnquiryRecords.length, recentTruncated: newestEnquiries.length > recentEnquiryRecords.length, openTotal: openEnquiries.length },
      pendingRequests: {
        total: agencyRequests.filter((item) => lower(item.status) === "pending").length,
        included: pendingRequestRecords.length,
        truncated: agencyRequests.filter((item) => lower(item.status) === "pending").length > pendingRequestRecords.length,
      },
      applicants: {
        total: agencyApplications.length,
        matched: matchedApplicantRecords.length,
        included: applicantHighlights.length,
        limit: 50,
        truncated: matchedApplicantRecords.length > applicantHighlights.length,
      },
      contracts: { total: agencyContracts.length, included: contractRecords.length, truncated: agencyContracts.length > contractRecords.length },
      maidProfiles: {
        total: agencyMaids.length,
        included: newestAgencyMaids.length,
        public: publicAgencyMaids.length,
        hidden: agencyMaids.length - publicAgencyMaids.length,
      },
    },
    recentEnquiries: recentEnquiryRecords,
    openEnquiries: openEnquiries.slice(0, 30).map((item) => ({
      id: item.id,
      status: text(item.status) || "new",
      receivedAt: text(item.createdAt) || text(item.date) || null,
      message: text(item.message).slice(0, 500),
    })),
    pendingRequests: pendingRequestRecords,
    applicantHighlights,
    contractRecords,
    maidCatalog: newestAgencyMaids.map(compactAgencyMaid),
  };
};

const screenApplication = (data: AppDataLike, actor: AiActorContext, input: Record<string, unknown>) => {
  const applicationId = text(input.applicationId);
  const applications = list(data.ats?.applications).filter((item) =>
    actor.agencyId ? item.agencyId === actor.agencyId : true,
  );
  const application = applicationId
    ? applications.find((item) => item.id === applicationId || item.applicationCode === applicationId)
    : applications[0];
  if (!application) return { error: "Application not found in authorized scope." };

  const profile = list(data.ats?.profiles).find((item) => item.applicationId === application.id);
  const docs = data.ats?.documents?.[text(application.id)] ?? [];
  const requiredDocs = ["resume", "passport", "medical", "certificate"];
  const missingDocuments = requiredDocs.filter(
    (kind) => !docs.some((doc) => doc.type === kind && doc.status !== "missing"),
  );
  const requiredProfileFields = [
    "fullName",
    "email",
    "nationality",
    "contactNumber",
    "yearsOfExperience",
    "availableDate",
    "expectedSalary",
  ];
  const missingFields = requiredProfileFields.filter((field) => !profile?.[field]);
  const score = Math.max(0, 100 - missingDocuments.length * 12 - missingFields.length * 8);

  return {
    application,
    profile,
    documents: docs,
    deterministicScreening: {
      readinessScore: score,
      missingDocuments,
      missingFields,
    },
  };
};

const buildAnalytics = (data: AppDataLike, actor: AiActorContext) => {
  const agencyId = actor.role === "admin" ? undefined : actor.agencyId;
  const requests = list(data.requests).filter((item) => !agencyId || item.agencyId === agencyId);
  const maids = list(data.maids).filter((item) => !agencyId || item.agencyId === agencyId);
  const contracts = list(data.employmentContracts).filter((item) => !agencyId || item.agencyId === agencyId);
  const enquiries = list(data.enquiries);
  const applications = list(data.ats?.applications).filter((item) => !agencyId || item.agencyId === agencyId);
  const unansweredEnquiries = enquiries.slice(-50);
  const inactiveMaids = maids.filter((maid) => {
    const updatedAt = Date.parse(text(maid.updatedAt));
    return Number.isFinite(updatedAt) && Date.now() - updatedAt > 1000 * 60 * 60 * 24 * 60;
  });

  return {
    counts: {
      agencies: new Set(maids.map((maid) => maid.agencyId)).size,
      maids: maids.length,
      publicMaids: maids.filter((maid) => maid.isPublic).length,
      requests: requests.length,
      pendingRequests: requests.filter((request) => request.status === "pending").length,
      contracts: contracts.length,
      enquiries: enquiries.length,
      applications: applications.length,
    },
    bottlenecks: {
      pendingRequests: requests.filter((request) => request.status === "pending").slice(-20),
      inactiveMaids: inactiveMaids.slice(0, 20).map(compactMaid),
      unansweredEnquiries,
    },
  };
};

export const runAgentTools = (context: AiToolContext) => {
  const { agentId, input, actor, data } = context;

  if (agentId === "receptionist") {
    const profile = (data.companyProfile ?? {}) as Record<string, unknown>;
    const phoneRaw = text(profile.contact_phone);
    const whatsappRaw = text(profile.social_whatsapp_number);
    // Prefer the dedicated WhatsApp number; fall back to phone when absent.
    const linkE164 = toE164(whatsappRaw || phoneRaw);
    const contactInfo = {
      contactPerson: text(profile.contact_person),
      phone: phoneRaw,
      email: text(profile.contact_email),
      whatsapp: whatsappRaw,
      // Pre-built wa.me deep link — use this directly in chat responses.
      whatsappLink: linkE164 ? `https://wa.me/${linkE164}` : "",
      officeHours: text(profile.office_hours_regular),
      officeHoursOther: text(profile.office_hours_other),
      address: [text(profile.address_line1), text(profile.address_line2), text(profile.postal_code)]
        .filter(Boolean)
        .join(", "),
      website: text(profile.contact_website),
      facebook: text(profile.social_facebook),
      licenseNo: text(profile.license_no),
      aboutUs: text(profile.about_us),
    };
    // Only include public maids who have a profile photo — matches what the website search page shows.
    const allPublicMaids = list(data.maids).filter((maid) => maid.isPublic && maid.hasPhoto);

    const agencyHighlights = {
      agencyName: text(profile.company_name),
      shortName: text(profile.short_name),
      licenseNo: text(profile.license_no),
      aboutUs: text(profile.about_us),
      totalPublicHelpers: allPublicMaids.length,
      availableHelpers: allPublicMaids.filter(maidIsAvailable).length,
      transferHelpers: allPublicMaids.filter((m) => lower(text(m.type)).includes("transfer")).length,
      nationalitiesOffered: [...new Set(allPublicMaids.map((m) => text(m.nationality)).filter(Boolean))],
      recentTestimonials: list(data.testimonials)
        .slice(-3)
        .map((t) => {
          const r = t as Record<string, unknown>;
          return {
            from: text(r.author ?? r.client_name ?? r.clientName ?? r.name),
            review: text(r.message ?? r.content ?? r.text),
          };
        })
        .filter((t) => t.review),
    };

    const rawMsg = lower(text(input.message));
    const msgForNat = rawMsg
      .replace(/\bfilipina\b/g, "filipino")
      .replace(/\bphilippines?\b/g, "filipino")
      .replace(/\bburmese\b/g, "myanmar");
    const NATIONALITY_KEYS = ["filipino", "indonesian", "myanmar", "indian", "bangladeshi", "sri lankan"];
    const requestedNat = NATIONALITY_KEYS.find((n) => msgForNat.includes(n));
    const requestedOrigin = Object.entries(MAID_ORIGIN_PATTERNS).find(([, aliases]) =>
      aliases.some((alias) => new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(rawMsg)),
    )?.[0];

    // Detect helper type keywords so "transfer maid" filters the pool correctly
    const TYPE_PATTERNS: Record<string, string[]> = {
      transfer: ["transfer maid", "transfer helper", "transfer fdw", "transfer candidate", "currently in singapore", "already in singapore"],
      fresh: ["fresh maid", "fresh helper", "fresh fdw", "new helper", "new maid", "first time"],
      exSingapore: ["ex-singapore", "ex singapore", "previously worked in singapore", "worked in singapore before"],
    };
    const requestedType = (Object.entries(TYPE_PATTERNS).find(([, patterns]) =>
      patterns.some((p) => rawMsg.includes(p))
    )?.[0]) ?? null;

    // Apply requested filters strictly. Never fall back to unrelated helpers.
    let maidPool = requestedNat
      ? allPublicMaids.filter((m) => lower(text(m.nationality)).includes(requestedNat))
      : allPublicMaids;
    if (requestedType) {
      maidPool = maidPool.filter((m) =>
        lower(text(m.type)).includes(requestedType === "exSingapore" ? "ex-singapore" : requestedType),
      );
    }
    if (requestedOrigin) {
      const originAliases = MAID_ORIGIN_PATTERNS[requestedOrigin] ?? [requestedOrigin];
      maidPool = maidPool.filter((maid) => {
        const recordedOrigin = getMaidOrigin(maid);
        return originAliases.some((alias) => recordedOrigin.includes(alias));
      });
    }

    const requestedSkills = detectSkills(rawMsg);
    if (requestedSkills.length > 0) {
      maidPool = maidPool.filter((m) => maidSkillScore(m, requestedSkills) > 0);
    }
    const previousMaidReferences = Array.isArray(input.previousMaidReferences)
      ? new Set(input.previousMaidReferences.map((reference) => text(reference)))
      : new Set<string>();
    const followUpQuestion =
      /\b(who(?:\s+is|'s)|tell me about|more about|introduce|details?\s+(?:about|for)|what about)\b/i.test(rawMsg);
    const previousPublicMaids = allPublicMaids.filter((maid) =>
      previousMaidReferences.has(text(maid.referenceCode)),
    );
    const mentionedFirstName = followUpQuestion
      ? previousPublicMaids.filter((maid) => {
          const firstName = text(maid.fullName).trim().split(/\s+/)[0];
          return firstName.length >= 3 && new RegExp(`\\b${firstName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(rawMsg);
        })
      : [];
    const uniqueMentionedFirstNames = [...new Map(
      mentionedFirstName.map((maid) => [text(maid.referenceCode), maid]),
    ).values()];
    const followUpMaid = uniqueMentionedFirstNames.length === 1 ? uniqueMentionedFirstNames[0] : undefined;
    const activePool = followUpMaid
      ? [followUpMaid]
      : uniqueMentionedFirstNames.length > 1
        ? uniqueMentionedFirstNames
        : maidPool;
    const requestedCount = extractRequestedCount(rawMsg);
    const namedMaid = followUpMaid ?? findMaidByName(activePool, rawMsg);

    // Sort: skill match score first (desc), then availability tier (asc)
    const rankedPool = activePool
      .map((m) => ({ m, skill: maidSkillScore(m, requestedSkills), tier: maidTier(m) }))
      .sort((a, b) => b.skill - a.skill || a.tier - b.tier || Number(b.m.id || 0) - Number(a.m.id || 0))
      .map(({ m }) => m);

    // Always surface the named maid at position 0 if the user asked about them
    const finalPool = namedMaid
      ? [namedMaid, ...rankedPool.filter((m) => m !== namedMaid)]
      : rankedPool;

    // Send exactly what was requested (or all available if fewer).
    // The AI lists whatever it receives — it never needs to count itself.
    const sendCount = Math.min(finalPool.length, requestedCount > 0 ? requestedCount : 10);

    return {
      contactInfo,
      momPersonnel: list(data.momPersonnel).map((p) => ({
        name: text(p.name),
        registrationNumber: text(p.registration_number),
      })),
      testimonials: list(data.testimonials).slice(-10),
      publicMaids: finalPool.slice(0, sendCount).map(compactPublicMaid),
      publicFaqs: buildPublicFaqs(profile),
      platformGuide: buildPlatformGuide(input),
      publicSiteKnowledge: buildPublicSiteKnowledge(),
      agencyHighlights,
      queryHints: {
        requestedCount,
        sentCount: sendCount,
        totalInPool: activePool.length,
        requestedSkills,
        requestedOrigin: requestedOrigin ?? null,
        requestedType,
        namedMaid: namedMaid ? text(namedMaid.fullName) : null,
        namedMaidReferenceCode: namedMaid ? text(namedMaid.referenceCode) : null,
        isNamedFollowUp: Boolean(followUpMaid),
        namedMaidAmbiguous: followUpQuestion && uniqueMentionedFirstNames.length > 1
          ? uniqueMentionedFirstNames.map((maid) => text(maid.fullName))
          : [],
        // Honest count flag: if totalInPool < requestedCount, we couldn't fulfil the full request
        shortfall: requestedCount > 0 && activePool.length < requestedCount
          ? { asked: requestedCount, available: activePool.length }
          : null,
      },
    };
  }

  if (agentId === "maid_recommendation") {
    const semanticRefs = Array.isArray(input.semanticReferences)
      ? (input.semanticReferences as string[])
      : [];

    const rankedMatches = list(data.maids)
      .filter((maid) => maid.isPublic)
      .map((maid) => {
        const base = scoreMaid(maid, input);
        // Boost score by semantic similarity rank: top match +20, diminishing by 2 per rank.
        const semRank = semanticRefs.indexOf(text(maid.referenceCode));
        const semBoost = semRank >= 0 ? Math.max(0, 20 - semRank * 2) : 0;
        return { ...base, score: Math.min(100, base.score + semBoost) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);

    return {
      rankedMatches,
      preferences: input,
      semanticSearchUsed: semanticRefs.length > 0,
    };
  }

  if (agentId === "employer_support") {
    return getEmployerContext(data, actor);
  }

  if (agentId === "agency_assistant" || agentId === "content_generator") {
    return getAgencyContext(data, actor, input);
  }

  if (agentId === "applicant_screening") {
    return screenApplication(data, actor, input);
  }

  return buildAnalytics(data, actor);
};
