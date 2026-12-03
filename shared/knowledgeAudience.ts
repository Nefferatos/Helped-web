export type KnowledgeAudience = "employer" | "applicant";

export const isKnowledgeAvailableToAudience = (
  metadata: unknown,
  audience: KnowledgeAudience,
): boolean => {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) {
    return false;
  }

  const audiences = (metadata as Record<string, unknown>).audiences;
  return Array.isArray(audiences) && audiences.includes(audience);
};
