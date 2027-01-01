import { describe, expect, it } from "vitest";
import {
  answerAgencyMaidCountQuestion,
  answerAgencyMaidRosterQuestion,
} from "../../../functions/api/services/ai/tools";
import {
  mergeMaidProfileUpdate,
  validateMaidProfileUpdate,
} from "../../../functions/api/services/maidProfileUpdates";

const agencyMaids: Array<Record<string, unknown>> = [
  { agencyId: 7, fullName: "Asha", referenceCode: "IND-MAN-1001", status: "available", nationality: "Indian maid" },
  { agencyId: 7, fullName: "Bina", referenceCode: "IND-DAR-1002", status: "available", nationality: "Indian maid", placeOfBirth: "Imphal, Manipur" },
  { agencyId: 7, fullName: "Chanu", referenceCode: "IND-ASS-1003", status: "unavailable", nationality: "Indian maid", agencyContact: { indianMaidCategory: "Manipuri" } },
  { agencyId: 7, fullName: "Manipur Das", referenceCode: "IND-PUN-1004", status: "available", nationality: "Indian maid" },
  { agencyId: 8, fullName: "Dina", referenceCode: "IND-MAN-1005" },
];

describe("Command Center maid records", () => {
  it("counts origin from recorded birthplace, agency category, and exact reference tokens in the signed-in agency", () => {
    const reply = answerAgencyMaidCountQuestion(
      agencyMaids,
      7,
      "How many Manipuri maids are on the website?",
    );

    expect(reply).toContain("3");
    expect(reply).toContain("manipur-origin");
    expect(reply).toContain("exact origin token");
  });

  it("counts separate nationality and origin categories in an either/or question", () => {
    const records = [
      { agencyId: 7, fullName: "Sita", referenceCode: "NPL-1001", nationality: "Nepalese" },
      { agencyId: 7, fullName: "Tingneihing", referenceCode: "IND-MP-9921", nationality: "Indian maid" },
    ];

    const reply = answerAgencyMaidCountQuestion(
      records,
      7,
      "Hello, how many Nepalese girl you have or how many Manipur girl you have now?",
    );

    expect(reply).toContain("Nepalese/Nepali nationality: 1");
    expect(reply).toContain("Manipur origin/category: 1");
    expect(reply).toContain("counted separately");
  });

  it("uses the same origin matching rules for a roster follow-up", () => {
    const reply = answerAgencyMaidRosterQuestion(
      agencyMaids,
      7,
      "How many Manipur maids are there?",
      "List those maids",
    );

    expect(reply).toContain("3 agency helper profiles");
    expect(reply).toContain("Asha");
    expect(reply).toContain("Bina");
    expect(reply).toContain("Chanu");
    expect(reply).not.toContain("Manipur Das");
    expect(reply).not.toContain("Dina");
  });

  it("keeps availability and nationality filters consistent when listing count results", () => {
    const query = "How many available Manipuri Indian maids are there?";
    const countReply = answerAgencyMaidCountQuestion(agencyMaids, 7, query);
    const rosterReply = answerAgencyMaidRosterQuestion(agencyMaids, 7, query, "List those maids");

    expect(countReply).toContain("2");
    expect(rosterReply).toContain("2 agency helper profiles");
    expect(rosterReply).toContain("Asha");
    expect(rosterReply).toContain("Bina");
    expect(rosterReply).not.toContain("Chanu");
  });

  it("merges a requested profile field without replacing untouched or nested profile details", () => {
    const existing = {
      agencyId: 7,
      fullName: "Asha",
      status: "available",
      photoDataUrls: ["passport.jpg"],
      languageSkills: { English: "Good", Hindi: "Fair" },
      workAreas: { Cooking: { rating: 4, evaluation: "Good" } },
    };

    const updated = mergeMaidProfileUpdate(existing, {
      status: "unavailable",
      languageSkills: { English: "Very Good" },
      workAreas: { Cooking: { rating: 5 } },
    }, 7, true);

    expect(updated.status).toBe("unavailable");
    expect(updated.photoDataUrls).toEqual(["passport.jpg"]);
    expect(updated.languageSkills).toEqual({ English: "Very Good", Hindi: "Fair" });
    expect(updated.workAreas).toEqual({ Cooking: { rating: 5, evaluation: "Good" } });
  });

  it("rejects profile fields the chat editor must not overwrite", () => {
    expect(validateMaidProfileUpdate({ photoDataUrls: [] })).toBeTruthy();
    expect(validateMaidProfileUpdate({ numberOfChildren: -1 })).toBeTruthy();
    expect(validateMaidProfileUpdate({ fullName: "   " })).toBeTruthy();
    expect(validateMaidProfileUpdate({ languageSkills: {} })).toBeTruthy();
    expect(validateMaidProfileUpdate({ status: "unavailable" })).toBeNull();
  });

  it("keeps normal full-profile writes as replacements instead of partial map merges", () => {
    const updated = mergeMaidProfileUpdate({
      languageSkills: { English: "Good", Hindi: "Fair" },
    }, {
      languageSkills: { English: "Very Good" },
    }, 7);

    expect(updated.languageSkills).toEqual({ English: "Very Good" });
  });
});
