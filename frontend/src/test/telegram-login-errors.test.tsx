import { describe, expect, it } from "vitest";
import { getUserFacingError } from "@/lib/userFacingErrors";

describe("Telegram login errors", () => {
  it("tells staff to request a fresh code when the current code expired", () => {
    const error = getUserFacingError("The Telegram sign-in code expired. Request a fresh code and try again.");

    expect(error.title).toBe("Telegram code expired");
    expect(error.description).toContain("Request a fresh sign-in code");
  });

  it("explains when Telegram requires the two-step password", () => {
    const error = getUserFacingError("Enter your Telegram two-step verification password to finish sign-in.");

    expect(error.title).toBe("Telegram password needed");
    expect(error.description).toContain("two-step verification password");
  });

  it("explains when Telegram matched a recipient but blocked delivery for privacy", () => {
    const error = getUserFacingError("Telegram matched the number, but the recipient's privacy settings or account state blocked this message.");

    expect(error.title).toBe("Recipient privacy blocked the message");
    expect(error.description).toContain("privacy");
  });
});
