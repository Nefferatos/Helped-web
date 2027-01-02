export type DailyWhatsAppContact = {
  id: string;
  preferred_daily_broadcast_slot?: string | null;
};

export type DailyWhatsAppSendSlot = {
  slotHour: number;
  variantIndex: number;
};

export type DailyWhatsAppBatch<T> = DailyWhatsAppSendSlot & {
  contacts: T[];
};

export const selectDailyWhatsAppBroadcastBatches = <T extends DailyWhatsAppContact>(
  contacts: T[],
  recentlyMessagedIds: ReadonlySet<string>,
  reservedRecipientCount: number,
  remainingSlots: DailyWhatsAppSendSlot[],
): DailyWhatsAppBatch<T>[] => {
  const remainingCapacity = Math.max(0, 50 - reservedRecipientCount);
  const pinnedBySlot = new Map<string, T[]>();

  for (const slot of remainingSlots) {
    const slotKey = `${String(slot.slotHour).padStart(2, "0")}:00`;
    pinnedBySlot.set(
      slotKey,
      contacts
        .filter((contact) => contact.preferred_daily_broadcast_slot === slotKey)
        .slice(0, 10),
    );
  }

  const pinnedIds = new Set([...pinnedBySlot.values()].flat().map((contact) => contact.id));
  const flexible = contacts.filter((contact) =>
    !contact.preferred_daily_broadcast_slot
    && !pinnedIds.has(contact.id)
    && !recentlyMessagedIds.has(contact.id));
  const batches: DailyWhatsAppBatch<T>[] = [];
  let flexibleIndex = 0;
  let allocated = 0;

  for (const slot of remainingSlots) {
    if (allocated >= remainingCapacity) break;
    const slotKey = `${String(slot.slotHour).padStart(2, "0")}:00`;
    const fixed = (pinnedBySlot.get(slotKey) ?? [])
      .slice(0, Math.min(10, remainingCapacity - allocated));
    const fillCount = Math.max(0, Math.min(
      10 - fixed.length,
      flexible.length - flexibleIndex,
      remainingCapacity - allocated - fixed.length,
    ));
    const batchContacts = [...fixed, ...flexible.slice(flexibleIndex, flexibleIndex + fillCount)];
    flexibleIndex += fillCount;
    allocated += batchContacts.length;
    if (batchContacts.length) batches.push({ ...slot, contacts: batchContacts });
  }

  return batches;
};
