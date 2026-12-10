type PublicMaidInput = Record<string, unknown>;

type MaidPhotoState = {
  hasPhoto?: unknown;
  photoDataUrl?: unknown;
  photoDataUrls?: unknown;
};

type MaidIdentity = {
  agencyId?: unknown;
  referenceCode?: unknown;
};

export const hasMaidPhoto = (maid: MaidPhotoState) =>
  maid.hasPhoto === true ||
  (typeof maid.photoDataUrl === "string" && Boolean(maid.photoDataUrl.trim())) ||
  (Array.isArray(maid.photoDataUrls) &&
    maid.photoDataUrls.some((photo) => typeof photo === "string" && Boolean(photo.trim())));

export const getMaidPreviewSource = (maid: MaidPhotoState, photoIndex = 0) => {
  const photos = Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0
    ? maid.photoDataUrls
    : [maid.photoDataUrl];
  const source = photos[photoIndex];
  return typeof source === "string" && source.trim() && !/^data:/i.test(source.trim())
    ? source.trim()
    : "";
};

// Only use this for routes that have already authenticated an employer. Public
// previews must continue using getMaidPreviewSource so raw inline image bytes
// can never be returned to logged-out visitors.
export const getMaidAuthenticatedPhotoSource = (maid: MaidPhotoState, photoIndex = 0) => {
  const photos = Array.isArray(maid.photoDataUrls) && maid.photoDataUrls.length > 0
    ? maid.photoDataUrls
    : [maid.photoDataUrl];
  const source = photos[photoIndex];
  return typeof source === "string" ? source.trim() : "";
};

export const dedupeMaidProfiles = <T extends MaidIdentity>(maids: T[]) => {
  const unique = new Map<string, T>();
  for (const maid of maids) {
    const referenceCode =
      typeof maid.referenceCode === "string" ? maid.referenceCode.trim().toUpperCase() : "";
    if (!referenceCode) {
      unique.set(`missing:${unique.size}`, maid);
      continue;
    }

    const key = `${String(maid.agencyId ?? "")}:${referenceCode}`;
    const existing = unique.get(key);
    if (!existing || (hasMaidPhoto(maid as T & MaidPhotoState) && !hasMaidPhoto(existing as T & MaidPhotoState))) {
      unique.set(key, maid);
    }
  }
  return [...unique.values()];
};

const asRecord = (value: unknown): PublicMaidInput =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as PublicMaidInput
    : {};

const safeString = (record: PublicMaidInput, key: string) =>
  typeof record[key] === "string" ? record[key] as string : "";

const safeCount = (...values: unknown[]): number | undefined => {
  let zero: number | undefined;
  for (const value of values) {
    if (typeof value !== "number" && typeof value !== "string") continue;
    if (typeof value === "string" && !value.trim()) continue;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed < 0) continue;
    // Older portal records can retain a default top-level 0 while the saved
    // profile value lives in a legacy/nested field. Prefer a populated count.
    if (parsed > 0) return parsed;
    zero = 0;
  }
  return zero;
};

const safeMeasurement = (value: unknown, unit: "cm" | "kg") => {
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? value : undefined;
  if (typeof value !== "string") return undefined;
  const match = value.trim().match(new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*(?:${unit})?$`, "i"));
  if (!match) return undefined;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

const calculateAge = (value: unknown): number | null => {
  if (typeof value !== "string" || !value.trim()) return null;
  const birthDate = new Date(value);
  if (Number.isNaN(birthDate.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  if (
    today.getMonth() < birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())
  ) {
    age -= 1;
  }
  return age >= 0 ? age : null;
};

export const toPublicMaidProfile = (maid: PublicMaidInput) => {
  const agencyContact = asRecord(maid.agencyContact);
  const introduction = asRecord(maid.introduction);
  const skillsPreferences = asRecord(maid.skillsPreferences);
  const siblingCount = safeCount(
    maid.numberOfSiblings,
    maid.number_of_siblings,
    maid.siblings,
    maid.siblingCount,
    maid["Number of Siblings"],
    introduction.numberOfSiblings,
    introduction.number_of_siblings,
    introduction.siblings,
    introduction.siblingCount,
    introduction["Number of Siblings"],
    agencyContact.numberOfSiblings,
    agencyContact.number_of_siblings,
    agencyContact.siblings,
    agencyContact["Number of Siblings"],
    skillsPreferences.numberOfSiblings,
    skillsPreferences.number_of_siblings,
    skillsPreferences.siblings,
    skillsPreferences["Number of Siblings"],
  );
  const languageSkills = asRecord(maid.languageSkills);
  const rawOtherInformation = asRecord(skillsPreferences.otherInformation);
  const publicOtherInformationKeys = [
    "Able to handle pork?",
    "Able to eat pork?",
    "Able to care for dog/cat?",
    "Able to do simple sewing?",
    "Able to do gardening work?",
    "Willing to wash car?",
    "Can work on off-days with compensation?",
    "Willing to work on off-days with compensation?",
    "Willing to work on off-days with  compensation?",
  ];
  const otherInformation = Object.fromEntries(
    publicOtherInformationKeys
      .filter((key) => typeof rawOtherInformation[key] === "boolean")
      .map((key) => [key, rawOtherInformation[key]]),
  );
  const employmentHistory = Array.isArray(maid.employmentHistory)
    ? maid.employmentHistory.slice(0, 10).map((entry) => {
        const row = asRecord(entry);
        return Object.fromEntries(
          ["from", "to", "startYear", "endYear", "startDate", "endDate", "country", "location", "duties", "duty", "jobScope"]
            .filter((key) => typeof row[key] === "string" || typeof row[key] === "number")
            .map((key) => [key, String(row[key])]),
        );
      }).filter((entry) => Object.keys(entry).length > 0)
    : [];
  const rawWorkAreas = asRecord(maid.workAreas);
  const legacySkills = Array.isArray(maid.skills) ? maid.skills : [];
  const workAreaAliases: Record<string, string> = {
    careofinfantschildren: "Care of infants/children",
    careofinfants: "Care of infants/children",
    infantcare: "Care of infants/children",
    babycare: "Care of infants/children",
    childcare: "Care of infants/children",
    careofyoungchildren: "Care of infants/children",
    careofelderly: "Care of elderly",
    elderlycare: "Care of elderly",
    eldercare: "Care of elderly",
    careofdisabled: "Care of disabled",
    disabledcare: "Care of disabled",
    generalhousework: "General housework",
    housework: "General housework",
    housekeeping: "General housework",
    cooking: "Cooking",
    cook: "Cooking",
    languageabilitiesspoken: "Language abilities (spoken)",
    languageskill: "Language abilities (spoken)",
    languageabilities: "Language abilities (spoken)",
    otherskillsifany: "Other skills, if any",
    otherskill: "Other skills, if any",
    otherskills: "Other skills, if any",
  };
  const rawWorkAreaEntries: Array<[string, unknown]> = Array.isArray(maid.workAreas)
    ? maid.workAreas.flatMap((entry) => {
        const skill = asRecord(entry);
        const name = safeString(skill, "area") || safeString(skill, "name") || safeString(skill, "label");
        return name ? [[name, entry] as [string, unknown]] : [];
      })
    : Object.entries(rawWorkAreas);
  const legacySkillEntries = legacySkills.flatMap((entry) => {
    const skill = asRecord(entry);
    const name = safeString(skill, "area") || safeString(skill, "name") || safeString(skill, "label");
    return name ? [[name, entry] as [string, unknown]] : [];
  });
  const workAreaSource = rawWorkAreaEntries.length ? rawWorkAreaEntries : legacySkillEntries;
  const workAreaNotes = asRecord(skillsPreferences.workAreaNotes);
  const workAreas = Object.fromEntries(
    workAreaSource.flatMap(([sourceKey, rawValue]) => {
      const normalizedKey = sourceKey.toLowerCase().replace(/[^a-z0-9]/g, "");
      const area = workAreaAliases[normalizedKey];
      if (!area || rawValue == null || rawValue === "") return [];
      const config = asRecord(rawValue);
      const readFlag = (...values: unknown[]) => values.some((value) =>
        value === true || value === 1 || ["yes", "true", "1", "willing", "experienced"].includes(String(value ?? "").trim().toLowerCase()),
      );
      const ratingValue = Number(config.rating);
      const rating = Number.isFinite(ratingValue) && ratingValue >= 0 && ratingValue <= 5 ? ratingValue : null;
      const preferenceNote = workAreaNotes[sourceKey];
      const note = typeof config.note === "string" ? config.note : typeof config.subNote === "string" ? config.subNote : typeof preferenceNote === "string" ? preferenceNote : "";
      const evaluation = typeof config.evaluation === "string" && config.evaluation.trim()
        ? config.evaluation.trim()
        : rating !== null ? `${rating}/5${note.trim() ? ` - ${note.trim()}` : ""}` : note.trim() || "N.A.";
      const years = config.yearsOfExperience ?? config.years;
      return [[area, {
        willing: readFlag(config.willing, config.isWilling, config.willingToWork, rawValue === true),
        experience: readFlag(config.experience, config.experienced, config.hasExperience),
        yearsOfExperience: typeof years === "string" || typeof years === "number" ? String(years) : "",
        evaluation,
        rating,
        note,
      }]];
    }),
  );
  const referenceCode = safeString(maid, "referenceCode");
  const safePreviewUrl = (value: unknown) => {
    if (typeof value !== "string") return "";
    const previewPath = `/api/maids/${encodeURIComponent(referenceCode)}/photo-preview`;
    return value === previewPath || value.startsWith(`${previewPath}?`) ? value : "";
  };
  const photoDataUrls = Array.isArray(maid.photoDataUrls)
    ? maid.photoDataUrls.map((value, index) => safePreviewUrl(value) || safePreviewUrl(`/api/maids/${encodeURIComponent(referenceCode)}/photo-preview?photo=${index}`)).filter(Boolean)
    : [];

  return {
    agencyId: typeof maid.agencyId === "number" ? maid.agencyId : undefined,
    createdAt: safeString(maid, "createdAt"),
    updatedAt: safeString(maid, "updatedAt"),
    fullName: safeString(maid, "fullName"),
    referenceCode,
    status: safeString(maid, "status"),
    type: safeString(maid, "type"),
    nationality: safeString(maid, "nationality"),
    // The public profile displays the exact saved date of birth. Keep it as a
    // date string; age remains a separately derived display value.
    dateOfBirth: safeString(maid, "dateOfBirth"),
    age: calculateAge(maid.dateOfBirth),
    height: safeMeasurement(maid.height, "cm"),
    weight: safeMeasurement(maid.weight, "kg"),
    placeOfBirth: safeString(maid, "placeOfBirth"),
    religion: safeString(maid, "religion"),
    maritalStatus: safeString(maid, "maritalStatus"),
    numberOfChildren: typeof maid.numberOfChildren === "number" ? maid.numberOfChildren : undefined,
    numberOfSiblings: siblingCount,
    educationLevel: safeString(maid, "educationLevel"),
    languageSkills: Object.fromEntries(
      Object.entries(languageSkills).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
    ),
    employmentHistory,
    workAreas,
    experienceCount: employmentHistory.length,
    introduction: {
      publicIntro: safeString(introduction, "publicIntro"),
      indianMaidCategory: safeString(introduction, "indianMaidCategory"),
    },
    skillsPreferences: {
      indianMaidCategory: safeString(skillsPreferences, "indianMaidCategory"),
      offDaysPerMonth: safeString(skillsPreferences, "offDaysPerMonth"),
      workAreaNotes: Object.fromEntries(
        Object.entries(workAreaNotes).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
      ),
      otherInformation,
    },
    agencyContact: {
      companyName: safeString(agencyContact, "companyName"),
      indianMaidCategory: safeString(agencyContact, "indianMaidCategory"),
    },
    photoDataUrl: safePreviewUrl(maid.photoDataUrl),
    photoDataUrls,
    hasPhoto: hasMaidPhoto(maid),
    hasVideo: Boolean(maid.hasVideo ?? maid.videoDataUrl),
    isPublic: true,
  };
};
