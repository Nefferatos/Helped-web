export const selectAiGatewayUrl = (
  commandCenterUrl: string | undefined,
  fallbacks: Array<string | undefined>,
): string | undefined => {
  const candidates = [commandCenterUrl, ...fallbacks].map((url) => url?.trim());
  return candidates.find((url): url is string => Boolean(url));
};
