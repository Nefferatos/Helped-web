export type PublicIntroductionSource = {
  fullName?: unknown;
  nationality?: unknown;
  skills?: Array<{
    area?: unknown;
    willing?: boolean | null;
    experience?: boolean | null;
    yearsOfExperience?: unknown;
    note?: unknown;
    subNote?: unknown;
  }> | null;
  employmentHistory?: Array<{
    from?: unknown;
    to?: unknown;
    country?: unknown;
    duties?: unknown;
    remarks?: unknown;
  }> | null;
  languageSkills?: Record<string, unknown> | null;
  foodHandlingPreferences?: unknown;
  introduction?: Record<string, unknown> | null;
  workAreas?: Record<string, unknown> | null;
  skillsPreferences?: Record<string, unknown> | null;
  ableHandlePork?: boolean | null;
  ableEatPork?: boolean | null;
  canCareYoungChildren?: boolean | null;
  ableCareForPets?: boolean | null;
  ableSewing?: boolean | null;
  ableGardening?: boolean | null;
  willingWashCar?: boolean | null;
};

const DISCLAIMER = "Disclaimer: The information provided is from the candidate and their agent. We have made reasonable efforts to verify it, but cannot guarantee its accuracy.";

const publicFactText = (value: unknown, maxLength = 500) =>
  typeof value === "string" || typeof value === "number"
    ? String(value).replace(/\s+/g, " ").trim().slice(0, maxLength)
    : "";

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};

const publicBoolean = (value: unknown): boolean | null => {
  if (typeof value === "boolean") return value;
  if (typeof value !== "string") return null;
  if (/^(yes|y|true)$/i.test(value.trim())) return true;
  if (/^(no|n|false)$/i.test(value.trim())) return false;
  return null;
};

const joinItems = (items: string[]) =>
  items.length < 2
    ? items.join("")
    : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

const summarizeDuties = (duties: string): string[] => {
  const text = duties.toLowerCase();
  const tasks: string[] = [];
  const add = (condition: boolean, task: string) => {
    if (condition && !tasks.includes(task)) tasks.push(task);
  };
  add(/\b(child|children|baby|infant|school|play)\b/.test(text), "childcare");
  add(/\b(elder|elderly|senior)\b/.test(text), "elder care");
  add(/\b(bath|bathing|diaper|dress|clothes|personal care)\b/.test(text), "personal care assistance");
  add(/\b(housework|household|housekeeping|cleaning|clean)\b/.test(text), "general housekeeping");
  add(/\b(cook|cooking|meal|meals|kitchen)\b/.test(text), "cooking");
  add(/\b(market|shopping|errand)\b/.test(text), "shopping and errands");
  add(/\b(school|bring.*school)\b/.test(text), "school accompaniment");
  add(/\b(appointment|hospital)\b/.test(text), "accompaniment to appointments");
  return tasks;
};

export function buildPublicMaidIntroduction(source: PublicIntroductionSource): string | null {
  const profileSkills = Object.entries(source.workAreas ?? {}).flatMap(([area, value]) => {
    const skill = asRecord(value);
    return [{
      area,
      willing: publicBoolean(skill.willing),
      experience: publicBoolean(skill.experience),
    }];
  });
  const skills = [...(source.skills ?? []), ...profileSkills]
    .map((skill) => ({
      area: publicFactText(skill.area, 100),
      willing: publicBoolean(skill.willing),
      experience: publicBoolean(skill.experience),
    }))
    .filter((skill) => skill.area && (skill.willing === true || skill.experience === true));
  const employmentHistory = (source.employmentHistory ?? [])
    .map((record) => {
      const dutyText = [record.duties, record.remarks]
        .filter((value): value is string => typeof value === "string")
        .join(" ");
      return {
        from: publicFactText(record.from, 20),
        to: publicFactText(record.to, 20),
        country: publicFactText(record.country, 80),
        duration: dutyText.match(/\b(?:for\s+)?(\d+(?:\.\d+)?\s+(?:years?|months?))\b/i)?.[1] ?? "",
        duties: publicFactText(dutyText, 900),
        sameEmployerAsPrevious: /same\s+employer/i.test(dutyText),
      };
    })
    .filter((record) => record.from || record.to || record.country || record.duration || record.duties);
  const languageAbilities = Object.entries(source.languageSkills ?? {})
    .map(([language, proficiency]) => ({
      language: publicFactText(language, 60),
      proficiency: publicFactText(proficiency, 40),
    }))
    .filter((ability) => ability.language && ability.proficiency && ability.proficiency.toLowerCase() !== "zero");
  const additionalSkills: string[] = [];
  const skillPreferences = asRecord(source.skillsPreferences);
  const otherInformation = asRecord(skillPreferences.otherInformation);
  const fdwIntake = asRecord(skillPreferences.fdwIntake);
  const addSkill = (value: unknown, label: string) => {
    if (publicBoolean(value) === true && !additionalSkills.includes(label)) additionalSkills.push(label);
  };
  addSkill(source.canCareYoungChildren ?? fdwIntake.canCareYoungChildren, "care for young children");
  addSkill(source.ableCareForPets ?? otherInformation["Able to care for dog/cat?"] ?? fdwIntake.canCareDogs, "care for dogs and cats");
  addSkill(source.ableSewing ?? otherInformation["Able to do simple sewing?"], "simple sewing");
  addSkill(source.ableGardening ?? otherInformation["Able to do gardening work?"], "gardening");
  addSkill(source.willingWashCar ?? otherInformation["Willing to wash car?"] ?? fdwIntake.canWashCar, "car washing");
  const introduction = asRecord(source.introduction);
  const foodHandlingFlags = asRecord(otherInformation);
  const foodHandling = {
    preferences: publicFactText(source.foodHandlingPreferences ?? introduction.foodHandlingPreferences, 240),
    canHandlePork: publicBoolean(source.ableHandlePork ?? foodHandlingFlags["Able to handle pork?"]),
    canEatPork: publicBoolean(source.ableEatPork ?? foodHandlingFlags["Able to eat pork?"]),
  };
  const hasPublicDetails = skills.length > 0
    || employmentHistory.length > 0
    || languageAbilities.length > 0
    || Boolean(foodHandling.preferences)
    || foodHandling.canHandlePork !== null
    || foodHandling.canEatPork !== null
    || additionalSkills.length > 0;
  if (!hasPublicDetails) return null;

  const name = publicFactText(source.fullName, 120) || "The helper";
  const nationality = publicFactText(source.nationality, 80).replace(/\s+maid$/i, "");
  const paragraphs: string[] = [];
  if (nationality) paragraphs.push(`${name} is a helper from ${nationality}.`);

  employmentHistory.forEach((job, index) => {
    const dates = job.from && job.to ? `${job.from}-${job.to}` : job.from || job.to;
    const headingParts = [`Employer ${index + 1}${job.sameEmployerAsPrevious ? " (same employer)" : ""}`];
    if (dates) headingParts.push(dates);
    if (job.country) headingParts.push(job.country);
    const heading = `${headingParts[0]}${headingParts.length > 1 ? `: ${headingParts.slice(1).join(" | ")}` : ""}`;
    const tasks = summarizeDuties(job.duties);
    const description = [
      job.duration ? `${name} worked for ${job.duration}.` : "",
      tasks.length ? `Duties included ${joinItems(tasks)}.` : "",
    ].filter(Boolean).join(" ");
    paragraphs.push(description ? `${heading}\n${description}` : heading);
  });

  const experiencedSkills = skills
    .filter((skill) => skill.experience === true && !/language abilities/i.test(skill.area))
    .map((skill) => skill.area);
  const willingSkills = skills
    .filter((skill) => skill.willing === true && skill.experience !== true && !/language abilities/i.test(skill.area))
    .map((skill) => skill.area);
  const skillDetails = [...new Set([...experiencedSkills, ...additionalSkills])];
  const abilitySentences = [
    skillDetails.length ? `${name} has experience in ${joinItems(skillDetails)}.` : "",
    willingSkills.length ? `${name} is willing to do ${joinItems([...new Set(willingSkills)])}.` : "",
  ].filter(Boolean);
  if (abilitySentences.length) paragraphs.push(abilitySentences.join(" "));

  const foodPreferences = [foodHandling.preferences];
  if (!/pork/i.test(foodHandling.preferences)) {
    if (foodHandling.canHandlePork === true) foodPreferences.push("can handle pork");
    if (foodHandling.canHandlePork === false) foodPreferences.push("does not handle pork");
    if (foodHandling.canEatPork === true) foodPreferences.push("can eat pork");
    if (foodHandling.canEatPork === false) foodPreferences.push("does not eat pork");
  }
  const foodText = [...new Set(foodPreferences.filter(Boolean))];
  if (foodText.length) paragraphs.push(`Food handling: ${joinItems(foodText)}.`);

  if (languageAbilities.length) {
    paragraphs.push(`Language abilities: ${joinItems(languageAbilities.map(({ language, proficiency }) => `${proficiency} ${language}`))}.`);
  }

  paragraphs.push(DISCLAIMER);
  return paragraphs.join("\n\n");
}
