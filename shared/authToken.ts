export const hasCompactJwtSegments = (token: string): boolean => {
  const segments = token.split(".");
  return segments.length === 3 && segments.every((segment) => segment.length > 0);
};
