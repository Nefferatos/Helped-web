const DRAFT_KEY = "helped:shared-broadcast-draft:v1";

export function saveSharedBroadcastDraft(message: string): boolean {
  const trimmed = message.trim();
  if (!trimmed) return false;
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ message: trimmed, savedAt: new Date().toISOString() }));
    return true;
  } catch {
    // Let the caller explain that local browser storage prevented draft sharing.
    return false;
  }
}

export function readSharedBroadcastDraft(): string {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return "";
    const value = JSON.parse(raw) as { message?: unknown } | null;
    return typeof value?.message === "string" ? value.message.trim() : "";
  } catch {
    return "";
  }
}
