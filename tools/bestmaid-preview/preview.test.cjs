const test = require("node:test");
const assert = require("node:assert/strict");
const { parse, compare } = require("./preview");
const sample = [
  "Maid Name\tDemo Worker",
  "Ref. Code\tABC-101",
  "Date of Birth\t12-Jan-1998",
  "Language Skill\tEnglish (Fair)",
  "Other Information\tGardening?",
  "Car wash?\tNo",
  "Maid Skills",
  "Employment History",
  "From\tTo\tCountry\tEmployer\tMaid Duties\tRemarks",
  "2021\t2022\tSingapore\tDemo\tHousework\tOne year",
  "Public Introduction (Employer Login is not required)",
  "Public words",
  "Introduction",
  "(Employer login is required to view this Introduction)",
  "Private words $800",
  "Last updated On\t12-05-2026",
  "Historical Record",
  "Employer 1 01/01/2021 - 01/01/2022",
].join("\n");
const item = parse(sample);
const record = {
  ...item.profile,
  agencyId: 1,
  referenceCode: "abc-101",
  photoDataUrl: "photo",
  isPublic: true,
};
test("separates public and restricted text and omits unknown answers", () => {
  assert.equal(item.profile.introduction.publicIntro, "Public words");
  assert.equal(item.profile.introduction.intro, "Private words $800");
  assert.equal(item.profile.dateOfBirth, "1998-01-12");
  assert.deepEqual(item.profile.skillsPreferences.otherInformation, { "Car wash?": false });
  assert.equal(item.historyRows, 1);
  assert.equal(item.profile.employmentHistory[0].duties, "Housework");
});
test("preserves local-only fields and compares only within an agency", () => {
  assert.equal(compare([item], [record], 1)[0].status, "Unchanged");
  assert.equal(compare([item], [record], 2)[0].status, "New");
  assert.equal(record.isPublic, true);
  assert.equal(record.photoDataUrl, "photo");
  assert.throws(() => compare([item], [item.profile], 1));
});
test("detects same-day edits and ignores absent source profiles", () => {
  const edit = parse(sample.replace("Fair", "Good"));
  assert.deepEqual(compare([edit], [record], 1)[0].diff, ["languageSkills.English"]);
  assert.deepEqual(compare([], [record], 1), []);
});
test("reviews ambiguous matches, older files, and duplicate references", () => {
  assert.ok(compare([item, item], [], 1).every((r) => r.status === "Review"));
  assert.equal(compare([item], [record, record], 1)[0].status, "Review");
  assert.equal(compare([item], [{ ...record, fullName: "Different" }], 1)[0].status, "Review");
  assert.equal(compare([item], [{ profile: record, sourceDate: "2026-06-01" }], 1)[0].status, "Review");
});
test("rejects merged or incomplete pages, guards restricted text", () => {
  assert.throws(() => parse(sample + "\n" + sample));
  assert.throws(() => parse(sample.replace("(Employer login is required to view this Introduction)", "")));
  assert.equal(
    parse(sample.replace("Public words", "salary $800")).profile.introduction.publicIntro,
    undefined,
  );
  assert.equal(compare([parse(sample.replace("12-Jan", "31-Feb"))], [], 1)[0].status, "Review");
});

test("spaced Rinzin codes only block possible matches in the same agency", () => {
  const spaced = { ...record, referenceCode: "ABC -101" };
  const unrelated = { ...record, referenceCode: "XYZ 002" };
  const status = rows => compare([item], rows, 1)[0].status;
  assert.equal(status([unrelated]), "New");
  assert.equal(status([record, unrelated]), "Unchanged");
  assert.equal(status([spaced]), "Review");
  assert.equal(status([spaced, record]), "Review");
  assert.equal(status([{ ...spaced, agencyId: 2 }]), "New");
  assert.throws(() => status([{...record, referenceCode: "   "}]));
});
test("profiles with no skills or employment table preserve absent history", () => {
  const parsed = parse(sample.replace(/Maid Skills[\s\S]*?Public Introduction/, "Public Introduction"));
  assert.equal(parsed.profile.employmentHistory, undefined);
  assert.equal(parsed.profile.introduction.publicIntro, "Public words");
  assert.equal(parsed.profile.skillsPreferences.otherInformation["Car wash?"], false);
});
