"use strict";
// Works directly from file:// and in the Node tests. No network or storage.
const BestMaidPreview = (() => {
  const fields = {
    "Maid Name": "fullName",
    "Ref. Code": "referenceCode",
    Type: "type",
    Nationality: "nationality",
    "Place of Birth": "placeOfBirth",
    Religion: "religion",
    "Marital Status": "maritalStatus",
    "Address in Home Country": "homeAddress",
    Education: "educationLevel",
  };
  const norm = (s) =>
    String(s ?? "")
      .trim()
      .toUpperCase()
      .replace(/\s+/g, " ");
  const validReference = (s) => /^[A-Z0-9][A-Z0-9./_-]{0,99}$/i.test(s);
  function date(s) {
    const parts = s?.match(/^(\d{1,2})[-/](\d{1,2}|[a-z]{3})[-/](\d{4})$/i);
    if (!parts) return;
    const [, d, m, y] = parts;
    const month =
      Number(m) || "JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC".split(" ").indexOf(norm(m)) + 1;
    const iso = [y, String(month).padStart(2, "0"), d.padStart(2, "0")].join("-");
    const time = Date.parse(iso);
    if (Number.isFinite(time) && new Date(time).toISOString().startsWith(iso)) return iso;
  }

  function parse(text) {
    const lines = text
      .replace(/\r\n?/g, "\n")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean);
    const index = (re) => lines.findIndex((l) => re.test(l));
    const start = index(/^Maid Name\s+/i),
      lang = index(/^Language Skill\s+\S/i);
    if (start < 0 || lines.filter((l) => /^Ref\. Code\s+/i.test(l)).length !== 1)
      throw Error("Use one complete profile per text file.");
    const other = index(/^Other Information\b/i),
      skills = index(/^Maid Skills$/i);
    const jobs = index(/^From\s+To\s+Country\s+Employer\s+Maid Duties\s+Remarks$/i);
    const pub = index(/^Public Introduction\s*\(Employer Login is not required\)$/i);
    const priv = index(/^Introduction$/i),
      restricted = index(/^\(Employer login is required to view this Introduction\)$/i);
    const end = index(/^Last updated On\s+/i),
      history = index(/^Historical Record$/i);
    const optionalTables = [skills, jobs].filter(i => i !== -1);
    const positions = [start, lang, other, ...optionalTables, pub, priv, restricted, end, history];
    if (positions.some((v, i) => v < 0 || (i && v <= positions[i - 1])) || priv + 1 !== restricted)
      throw Error(
        "Incomplete page or unfamiliar section order. Include both introductions, last update and historical record.",
      );
    const notes = [],
      profile = {};
    const get = (label) =>
      lines
        .slice(start, lang)
        .find((l) => l.startsWith(label) && /\s/.test(l[label.length]))
        ?.slice(label.length)
        .trim();
    for (const [label, key] of Object.entries(fields)) {
      const value = get(label);
      if (value) profile[key] = value;
      else notes.push("Missing " + label);
    }
    if (!profile.fullName || !validReference(profile.referenceCode || ""))
      throw Error("Name or reference code is missing or ambiguous.");
    const dob = date(get("Date of Birth"));
    if (dob) profile.dateOfBirth = dob;
    else notes.push("Check date of birth");
    const size = get("Height/Weight")?.match(/^(\d+)\s*cm\s*\/\s*(\d+)\s*kg$/i);
    if (size) {
      profile.height = +size[1];
      profile.weight = +size[2];
    } else notes.push("Check height and weight");
    for (const [label, key] of [
      ["Number Of Siblings", "numberOfSiblings"],
      ["Number Of Children", "numberOfChildren"],
    ]) {
      const number = get(label);
      if (/^\d+$/.test(number || "")) profile[key] = +number;
    }
    const languages = [];
    for (const row of lines.slice(lang, other)) {
      const m = row.replace(/^Language Skill\s+/i, "").match(/^(.+?)\s*\(([^()]+)\)$/);
      if (m && /^[\p{L}][\p{L} /-]*$/u.test(m[1]) && !Object.hasOwn(Object.prototype, m[1]))
        languages.push([m[1], m[2]]);
      else notes.push("Check a language entry");
    }
    if (languages.length) profile.languageSkills = Object.fromEntries(languages);
    const preferences = {},
      answers = [];
    let unknown = 0;
    for (const row of lines.slice(other, optionalTables[0] ?? pub)) {
      const value = row.replace(/^Other Information\s*/i, "");
      const day = value.match(/^Number of off-days per month:\s*(\d+)\b/i);
      if (day) preferences.offDaysPerMonth = day[1];
      const q = value.match(/^(.+\?)\s*(.*)$/);
      if (q) {
        if (/^(yes|no)$/i.test(q[2])) answers.push([q[1], /^yes$/i.test(q[2])]);
        else unknown++;
      }
    }
    if (answers.length) preferences.otherInformation = Object.fromEntries(answers);
    if (unknown) notes.push(unknown + " unanswered preference questions left unknown");
    notes.push("Skill ratings and photos need separate verification");
    const jobRows = jobs < 0 ? [] : lines.slice(jobs + 1, pub);
    const jobsParsed = jobRows.map((row) => row.split("\t").map((v) => v.trim()));
    if (jobsParsed.length && jobsParsed.every((r) => r.length === 6 && /^\d{4}$/.test(r[0]))) {
      profile.employmentHistory = jobsParsed.map(([from, to, country, employer, duties, remarks]) => ({
        from,
        to,
        country,
        employer,
        duties,
        remarks,
      }));
    } else notes.push("Check employment table. Expected six tab-separated columns.");
    const intro = lines.slice(restricted + 1, end).join("\n");
    const publicIntro = lines.slice(pub + 1, priv).join("\n");
    profile.introduction = {};
    if (intro) profile.introduction.intro = intro;
    if (
      publicIntro &&
      !/login is required|historical record|\bFIN\s*:|\b[FGMST]\d{7}[A-Z]\b|\$\s*\d/i.test(publicIntro)
    )
      profile.introduction.publicIntro = publicIntro;
    else notes.push("Public introduction withheld for privacy review");
    const record = lines.slice(history + 1).join("\n");
    const historyRows = (record.match(/^Employer\s+\d+\s+\d{1,2}\//gim) || []).length;
    if (record) preferences.privateInfo = record;
    profile.skillsPreferences = preferences;
    if (historyRows !== profile.employmentHistory?.length)
      notes.push("Check differing employment record counts");
    if (/\bPresent\b/i.test(record)) notes.push("Check ongoing employment against the summary dates");
    const updated = date(lines[end].replace(/^Last updated On\s+/i, ""));
    if (!updated) notes.push("Unknown update date");
    return { profile, updated, notes, historyRows };
  }

  // Only compare supplied fields. Missing source values must never erase local data.
  function changes(next, prev, path = "") {
    if (Array.isArray(next)) {
      if (!Array.isArray(prev) || next.length !== prev.length) return [path];
      return next.flatMap((row, i) => changes(row, prev[i], path + "[" + i + "]"));
    }
    if (next && typeof next === "object")
      return Object.entries(next).flatMap(([k, v]) => changes(v, prev?.[k], path ? path + "." + k : k));
    return next === prev ? [] : [path];
  }
  function compare(items, baseline, agencyId) {
    if (!Number.isSafeInteger(agencyId) || agencyId < 1) throw Error("Choose a valid agency.");
    const existing = new Map(),
      spacedReferences = new Set(),
      counts = new Map();
    for (const row of baseline) {
      const p = row.profile ?? row;
      const ref = typeof p.referenceCode === "string" ? p.referenceCode : "";
      const compact = ref.replace(/ /g, "");
      if (!Number.isSafeInteger(p.agencyId) || !validReference(compact))
        throw Error("Each snapshot row needs a numeric agencyId and a referenceCode.");
      if (p.agencyId !== agencyId) continue;
      // A spaced legacy code may refer to the same person. Never merge it
      // automatically or create a second record under the compact spelling.
      if (compact !== ref) {
        spacedReferences.add(norm(compact));
        continue;
      }
      const k = norm(p.referenceCode);
      existing.set(k, [...(existing.get(k) || []), row]);
    }
    for (const item of items)
      if (item.profile) {
        const k = norm(item.profile.referenceCode);
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    return items.map((item) => {
      const p = item.profile;
      if (!p) return { ...item, status: "Review" };
      const k = norm(p.referenceCode),
        matches = existing.get(k) || [];
      const review = (reason) => ({ ...item, status: "Review", notes: [reason, ...item.notes] });
      if (spacedReferences.has(k)) return review("Possible match with a spaced Rinzin reference code");
      if (counts.get(k) > 1 || matches.length > 1) return review("Duplicate reference code");
      if (!p.dateOfBirth || !item.updated) return review("Missing comparison date");
      if (!matches.length) return { ...item, status: "New" };
      const row = matches[0],
        prior = row.profile ?? row;
      if (norm(p.fullName) !== norm(prior.fullName) || p.dateOfBirth !== prior.dateOfBirth)
        return review("Identity mismatch or incomplete match");
      if (row.sourceDate && row.sourceDate > item.updated) return review("Older export than snapshot");
      const diff = changes({ ...p, referenceCode: k }, { ...prior, referenceCode: k });
      return { ...item, status: diff.length ? "Changed" : "Unchanged", diff };
    });
  }
  return { parse, compare };
})();
if (typeof module !== "undefined") module.exports = BestMaidPreview;
