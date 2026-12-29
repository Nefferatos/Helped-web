"use strict";
const { compare } = require("../bestmaid-preview/preview");
const { createHash } = require("node:crypto");
const { isDeepStrictEqual: equal } = require("node:util");
const key = (s) => s.trim().toUpperCase();
// The list API serializes UTC as +00:00 and detail records can use Z.
function sameTimestamp(a,b) {
  if (a === b) return true;
  const normalize = s => typeof s === "string" && s.replace(/\+00:00$/, "Z").replace(/(\.\d*?)0+Z$/, "$1Z").replace(/\.Z$/, "Z");
  return Number.isFinite(Date.parse(a)) && normalize(a) === normalize(b);
}
const digest = (v) => createHash("sha256").update(JSON.stringify(v)).digest("hex");
const required = [
  "type",
  "nationality",
  "placeOfBirth",
  "height",
  "weight",
  "religion",
  "maritalStatus",
  "educationLevel",
];
function project(item) {
  const p = item.profile;
  if (!p) return item;
  const { fullName, referenceCode, dateOfBirth } = p;
  const profile = { fullName, referenceCode, dateOfBirth };
  for (const field of [...required, "numberOfSiblings", "numberOfChildren", "languageSkills"])
    if (p[field] != null) profile[field] = p[field];
  if (p.skillsPreferences?.offDaysPerMonth)
    profile.skillsPreferences = { offDaysPerMonth: p.skillsPreferences.offDaysPerMonth };
  if (p.introduction?.publicIntro) profile.introduction = { publicIntro: p.introduction.publicIntro };
  return { ...item, profile, profileJobs: p.employmentHistory };
}
async function list(api, agencyId) {
  const rows = [];
  let offset = 0;
  while (true) {
    const { maids, total } = await api(
      "/maids?agencyId=" + agencyId + "&visibility=all&noPhotos=1&limit=100&offset=" + offset,
    );
    if (
      !Array.isArray(maids) ||
      !Number.isSafeInteger(total) ||
      total < 0 ||
      total > 50000 ||
      maids.some(
        (m) => m.agencyId !== agencyId || typeof m.isPublic !== "boolean" || !Number.isSafeInteger(m.id),
      )
    )
      throw Error("Invalid agency list");
    rows.push(...maids);
    offset += maids.length;
    if (offset === total) break;
    if (!maids.length || offset > total) throw Error("Partial agency list");
  }
  return rows;
}
function plan(item, old, prior, agencyId) {
  const p = item.profile;
  if (item.status === "Review") return { reason: item.notes[0] };
  if (prior && (prior.id !== item.id || prior.date > item.updated || prior.record !== old?.id))
    return { reason: "Source ID, record or date changed" };
  if (!old && required.some((k) => !p[k])) return { reason: "Missing required biodata" };
  const payload = old
    ? structuredClone(old)
    : {
        agencyId,
        status: "available",
        isPublic: false,
        hasPhoto: false,
        photoDataUrl: "",
        photoDataUrls: [],
        videoDataUrl: "",
        numberOfChildren: 0,
        numberOfSiblings: 0,
        homeAddress: "",
        airportRepatriation: "",
        workAreas: {},
        agencyContact: {},
        employmentHistory: [],
        languageSkills: {},
        skillsPreferences: {},
        introduction: {},
      };
  const hashes = { ...prior?.hashes },
    fields = [];
  for (const [field, value] of Object.entries(p)) {
    if (old && ["fullName", "dateOfBirth", "referenceCode"].includes(field)) continue;
    const nested = typeof value === "object";
    for (const [name, v] of nested ? Object.entries(value) : [[field, value]]) {
      const path = nested ? field + "." + name : name;
      const dest = nested ? (payload[field] ??= {}) : payload;
      const hash = digest(v);
      if (!equal(dest[name], v) && hashes[path] !== hash) {
        if (hashes[path] && hashes[path] !== digest(dest[name] ?? null))
          return { reason: "Both sides edited " + path };
        dest[name] = v;
        fields.push(path);
      }
      hashes[path] = hash;
    }
  }
  if (item.profileJobs) {
    const hash = digest(item.profileJobs);
    if (!equal(payload.employmentHistory, item.profileJobs) && hashes.employmentHistory !== hash) {
      if (
        (!payload.employmentHistory?.length && !hashes.employmentHistory) ||
        hashes.employmentHistory === digest(payload.employmentHistory ?? null)
      ) {
        payload.employmentHistory = item.profileJobs;
        fields.push("employmentHistory");
      } else if (hashes.employmentHistory) return { reason: "Both sides edited employment history" };
    }
    if (equal(payload.employmentHistory, item.profileJobs)) hashes.employmentHistory = hash;
  }
  if (
    item.photo &&
    !payload.hasPhoto &&
    !payload.photoDataUrl &&
    !payload.photoDataUrls?.some(Boolean) &&
    !payload.isPublic &&
    !prior?.photo
  ) {
    payload.photoDataUrl = item.photo;
    payload.photoDataUrls = [item.photo];
    payload.hasPhoto = true;
    fields.push("photo");
  }
  return {
    payload,
    fields,
    state: { hashes, id: item.id, date: item.updated, photo: prior?.photo || !!payload.hasPhoto },
  };
}
async function sync({ api, items, agencyId, state, apply = false, save = () => {}, report = () => {} }) {
  const rows = await list(api, agencyId);
  const byRef = new Map(rows.map((m) => [key(m.referenceCode), m]));
  const results = [];
  const projected = items.map(project);
  for (const item of compare(projected, rows, agencyId)) {
    const ref = item.profile?.referenceCode;
    const code = ref && key(ref);
    const prior = state[code];
    let old = byRef.get(code);
    const log = (action, details) => {
      const row = { id: item.id, reference: ref, action, details };
      if (action === "Create hidden")
        row.verify = [
          ...(!item.photo ? ["No verified portrait"] : []),
          ...["numberOfSiblings", "numberOfChildren"]
            .filter((k) => item.profile[k] == null)
            .map((k) => k + " missing, website default 0"),
        ];
      results.push(row);
      report(row);
    };
    if (item.status === "Review") {
      log("Review", item.notes[0]);
      continue;
    }
    if (Object.entries(state).some(([k, r]) => k !== code && r.id === item.id)) {
      log("Review", "Source reference changed");
      continue;
    }
    const route = old ? "/maids/" + encodeURIComponent(old.referenceCode) : "/maids";
    if (old) {
      const { maid } = await api(route);
      if (
        maid?.id !== old.id ||
        maid.agencyId !== agencyId ||
        !sameTimestamp(maid.updatedAt, old.updatedAt) ||
        maid.isPublic !== old.isPublic ||
        maid.referenceCode !== old.referenceCode ||
        maid.dateOfBirth !== old.dateOfBirth ||
        maid.fullName !== old.fullName ||
        !Array.isArray(maid.photoDataUrls) ||
        typeof maid.videoDataUrl !== "string" ||
        (maid.hasPhoto && !maid.photoDataUrl && !maid.photoDataUrls.some(Boolean))
      ) {
        log("Review", "Incomplete or changed destination");
        continue;
      }
      old = maid;
    }
    const result = plan(item, old, prior, agencyId);
    if (result.reason) {
      log("Review", result.reason);
      continue;
    }
    const { payload, fields } = result;
    let record = old;
    if (fields.length) {
      if (apply) {
        const { maid } = await api(route, old ? "PUT" : "POST", payload);
        if (
          !Number.isSafeInteger(maid?.id) ||
          maid.agencyId !== agencyId ||
          maid.referenceCode !== payload.referenceCode ||
          maid.isPublic !== payload.isPublic ||
          (old && maid.id !== old.id)
        )
          throw Error("Check website save before retrying");
        record = maid;
      }
      log(old ? "Update" : "Create hidden", fields);
    } else log("Unchanged", []);
    if (apply) {
      state[code] = { ...result.state, record: record.id };
      save(state);
    }
  }
  return results;
}
module.exports = { sync, plan, project };
