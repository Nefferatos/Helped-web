/** Extract campaign copy from an earlier assistant reply for pronoun follow-ups. */
export const extractBroadcastDraftMessage = (content: string): string | null => {
  const marker = /(?:draft(?:ed)?(?:\s+(?:whatsapp|telegram))?(?:\s+(?:message|copy|text))?|broadcast\s+(?:message|copy)|campaign\s+message|\u{092A}\u{094D}\u{0930}\u{0915}\u{093E}\u{0936}\u{0928}\s+\u{0939}\u{0947}\u{0924}\u{0941}\s+\u{0938}\u{0902}\u{0926}\u{0947}\u{0936})\s*[:\u{FF1A}]\s*/iu.exec(content);
  if (!marker) return null;
  let draft = content.slice(marker.index + marker[0].length);
  const boundary = /\n\s*(?:before\s+publishing|before\s+sending|publishing\s+note|review\s+before|please\s+confirm|note\s*:|\u{092A}\u{094D}\u{0930}\u{0915}\u{093E}\u{0936}\u{093F}\u{0924}\s+\u{0915}\u{0930}\u{0928}\u{0947}\s+\u{0938}\u{0947}\s+\u{092A}\u{0939}\u{0932}\u{0947})\s*[:\u{FF1A}]|\s+SEND\s+THIS\b/iu.exec(draft);
  if (boundary) draft = draft.slice(0, boundary.index);
  return draft.replace(/^\s*[>*-]+\s*/gm, "").trim().slice(0, 3000);
};

const unverifiedDeductionClaim = /\b(?:zero|no)\s+(?:salary\s+)?deductions?\b|\b(?:deductions?|salary\s+deductions?)\s+(?:are|will be|is)\s+(?:not\s+made|not\s+deducted|never\s+deducted)\b|\u{0935}\u{0947}\u{0924}\u{0928}.{0,50}\u{0915}\u{091F}\u{094C}\u{0924}\u{0940}.{0,15}\u{0928}\u{0939}\u{0940}\u{0902}|\u{0915}\u{091F}\u{094C}\u{0924}\u{0940}\s+\u{0928}\u{0939}\u{0940}\u{0902}/iu;

/** Remove a salary-deduction claim unless approved agency knowledge supports it. */
export const sanitizeReferencedBroadcastDraft = (draft: string, approvedEvidence: boolean) => {
  if (approvedEvidence || !unverifiedDeductionClaim.test(draft)) return { message: draft, removedDeductionClaim: false };
  const message = draft
    .split(/(?<=[.!?\u0964])\s+|\r?\n+/u)
    .filter((part) => !unverifiedDeductionClaim.test(part))
    .join(" ")
    .trim();
  return { message, removedDeductionClaim: message !== draft };
};
