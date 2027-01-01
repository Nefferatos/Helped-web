const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const maidProfileUpdateFields = new Set([
  "fullName", "status", "type", "nationality", "dateOfBirth", "placeOfBirth",
  "height", "weight", "religion", "maritalStatus", "numberOfChildren",
  "numberOfSiblings", "homeAddress", "airportRepatriation", "educationLevel",
  "languageSkills", "skillsPreferences", "workAreas", "introduction",
  "agencyContact",
]);
const maidProfileStringFields = new Set([
  "fullName", "status", "type", "nationality", "dateOfBirth", "placeOfBirth",
  "religion", "maritalStatus", "homeAddress", "airportRepatriation",
  "educationLevel",
]);
const maidProfileNumericFields = new Set(["height", "weight", "numberOfChildren", "numberOfSiblings"]);
const maidProfileMapFields = new Set(["languageSkills", "skillsPreferences", "workAreas", "introduction", "agencyContact"]);

export const validateMaidProfileUpdate = (updates: Record<string, unknown>) => {
  const entries = Object.entries(updates);
  if (!entries.length || entries.length > maidProfileUpdateFields.size) return "Provide one or more valid maid profile fields to update.";
  if (entries.some(([field, value]) => {
    if (!maidProfileUpdateFields.has(field)) return true;
    if (maidProfileStringFields.has(field)) return typeof value !== "string" || value.length > 10_000 || (field === "fullName" && !value.trim());
    if (maidProfileNumericFields.has(field)) return typeof value !== "number" || !Number.isFinite(value) || value < 0 || (["numberOfChildren", "numberOfSiblings"].includes(field) && !Number.isInteger(value));
    if (maidProfileMapFields.has(field)) return !isRecord(value) || Object.keys(value).length === 0;
    return true;
  }) || JSON.stringify(updates).length > 30_000) {
    return "The maid profile update contains unsupported or invalid fields.";
  }
  return null;
};

export const mergeMaidProfileUpdate = (
  existing: object,
  updates: Record<string, unknown>,
  agencyId: number,
  mergeNestedRecords = false,
) => {
  const current = Object.fromEntries(Object.entries(existing));
  const merged: Record<string, unknown> = {
    ...current,
    ...updates,
    agencyId,
    status: updates.status !== undefined ? updates.status : current.status,
    photoDataUrl: updates.photoDataUrl !== undefined ? updates.photoDataUrl : current.photoDataUrl,
    photoDataUrls: Array.isArray(updates.photoDataUrls) ? updates.photoDataUrls : current.photoDataUrls,
    videoDataUrl: updates.videoDataUrl !== undefined ? updates.videoDataUrl : current.videoDataUrl,
  };
  if (mergeNestedRecords) {
    for (const field of ["languageSkills", "skillsPreferences", "workAreas", "introduction", "agencyContact"]) {
      const currentValue = current[field];
      const updateValue = updates[field];
      if (isRecord(updateValue) && isRecord(currentValue)) {
        merged[field] = { ...currentValue, ...updateValue };
        if (field === "workAreas") {
          for (const [area, areaUpdate] of Object.entries(updateValue)) {
            const currentArea = currentValue[area];
            if (isRecord(areaUpdate) && isRecord(currentArea)) {
              (merged[field] as Record<string, unknown>)[area] = { ...currentArea, ...areaUpdate };
            }
          }
        }
      }
    }
  }
  return merged;
};
