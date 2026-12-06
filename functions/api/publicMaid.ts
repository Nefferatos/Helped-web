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
    if (!existing || (hasMaidPhoto(maid) && !hasMaidPhoto(existing))) {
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
  const workAreas = Object.fromEntries(
    Object.entries(rawWorkAreas)
      .filter(([, value]) => value != null && value !== false && value !== "")
      .map(([key]) => [key, true]),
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
    age: calculateAge(maid.dateOfBirth),
    height: safeMeasurement(maid.height, "cm"),
    weight: safeMeasurement(maid.weight, "kg"),
    religion: safeString(maid, "religion"),
    maritalStatus: safeString(maid, "maritalStatus"),
    numberOfChildren: typeof maid.numberOfChildren === "number" ? maid.numberOfChildren : undefined,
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
