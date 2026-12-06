import { useEffect, useState } from "react";
import { getMaidNewBadgeTimestamp, isMaidNew, MaidProfile, MAID_NEW_BADGE_DURATION_MS } from "@/lib/maids";

export const useMaidNewBadge = (maid: Pick<MaidProfile, "createdAt" | "updatedAt">) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const badgeTimestamp = getMaidNewBadgeTimestamp(maid);
    const expiresAt = badgeTimestamp + MAID_NEW_BADGE_DURATION_MS;
    if (!Number.isFinite(expiresAt) || expiresAt <= now) return;
    const timer = window.setTimeout(() => setNow(Date.now()), expiresAt - now + 50);
    return () => window.clearTimeout(timer);
  }, [maid.createdAt, maid.updatedAt, now]);

  return isMaidNew(maid, now);
};
