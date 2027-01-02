import { describe, expect, it } from "vitest";
import { buildPublicMaidIntroduction } from "@/lib/publicMaidIntroduction";

describe("public maid introduction generation", () => {
  it("creates numbered employment summaries while excluding private and medical details", () => {
    const profile = {
      fullName: "Ji Ling",
      nationality: "Myanmar maid",
      religion: "Christian",
      maritalStatus: "Single",
      numberOfSiblings: 3,
      medicalConditions: "No medical conditions",
      otherRemarks: "Former employer has a private medical condition; salary details withheld.",
      skills: [
        { area: "Childcare", experience: true },
        { area: "Elder care", experience: true },
      ],
      employmentHistory: [
        {
          from: "2024",
          to: "2025",
          country: "Singapore",
          employer: "Private employer",
          duties: "Worked for 1 year caring for a child with special needs; bathing, changing clothes, school, housework and cooking.",
        },
        {
          from: "2025",
          to: "2026",
          country: "Singapore",
          employer: "Private employer",
          remarks: "Same employer - daughter",
          duties: "Worked for 6 months caring for an elderly person; bathing, changing diapers, injections, dialysis, hospital appointments, cooking and housekeeping.",
        },
      ],
      languageSkills: { English: "Fair" },
      ableHandlePork: true,
      ableEatPork: true,
    };

    const introduction = buildPublicMaidIntroduction(profile);

    expect(introduction).toContain("Ji Ling is a helper from Myanmar.");
    expect(introduction).toContain("Employer 1: 2024-2025 | Singapore");
    expect(introduction).toContain("Employer 2 (same employer): 2025-2026 | Singapore");
    expect(introduction).toContain("Duties included childcare, personal care assistance, general housekeeping, cooking and school accompaniment.");
    expect(introduction).toContain("Language abilities: Fair English.");
    expect(introduction).toContain("Food handling: can handle pork and can eat pork.");
    expect(introduction).toContain("Disclaimer:");
    expect(introduction).not.toMatch(/Christian|Single|siblings|medical|salary|Private employer|special needs|injections|dialysis/i);
  });

  it("returns no summary when extraction contains no public introduction facts", () => {
    const profile = {
      fullName: "Ji Ling",
      religion: "Christian",
      medicalConditions: "Private information",
    };

    expect(buildPublicMaidIntroduction(profile)).toBeNull();
  });

  it("uses facts already mapped into the Add Maid profile when extraction fields are sparse", () => {
    const profile = {
      fullName: "Ji Ling",
      nationality: "Myanmar",
      workAreas: {
        "Care of infants/children": { experience: true },
        "Care of elderly": { experience: true },
      },
      employmentHistory: [
        {
          from: "2024",
          to: "2025",
          country: "Singapore",
          employer: "Private employer",
          duties: "Cared for a child, prepared meals and completed housekeeping.",
        },
      ],
      languageSkills: { English: "Fair" },
      introduction: { foodHandlingPreferences: "Can handle and eat pork" },
    };

    const introduction = buildPublicMaidIntroduction(profile);

    expect(introduction).toContain("Employer 1: 2024-2025 | Singapore");
    expect(introduction).toContain("Duties included childcare, general housekeeping and cooking.");
    expect(introduction).toContain("Ji Ling has experience in Care of infants/children and Care of elderly.");
    expect(introduction).toContain("Language abilities: Fair English.");
    expect(introduction).not.toContain("Private employer");
  });
});
