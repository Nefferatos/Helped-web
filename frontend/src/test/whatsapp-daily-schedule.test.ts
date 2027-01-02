import { describe, expect, it } from "vitest";
import { selectDailyWhatsAppBroadcastBatches } from "../../../shared/whatsappBroadcastSchedule";

describe("daily WhatsApp broadcast scheduling", () => {
  it("limits batches to ten contacts and fifty per day", () => {
    const contacts = Array.from({ length: 20 }, (_, index) => ({ id: `contact-${index}` }));
    const batches = selectDailyWhatsAppBroadcastBatches(
      contacts,
      new Set(),
      48,
      [{ slotHour: 6, variantIndex: 0 }, { slotHour: 8, variantIndex: 1 }],
    );

    expect(batches.map((batch) => batch.contacts.length)).toEqual([2]);
    expect(batches[0].slotHour).toBe(6);
  });

  it("honors a contact's chosen slot while cooling down recently messaged flexible contacts", () => {
    const contacts = [
      { id: "pinned", preferred_daily_broadcast_slot: "06:00" },
      { id: "recent" },
      { id: "flexible" },
    ];
    const batches = selectDailyWhatsAppBroadcastBatches(
      contacts,
      new Set(["pinned", "recent"]),
      0,
      [{ slotHour: 6, variantIndex: 0 }, { slotHour: 8, variantIndex: 1 }],
    );

    expect(batches.map((batch) => batch.contacts.map((contact) => contact.id))).toEqual([
      ["pinned", "flexible"],
    ]);
  });
});
