import type { TelegramClient } from "teleproto";

export type TelegramSessionStatus = "connected" | "expired" | "unavailable";

export const telegramErrorCode = (error: unknown) => {
  if (!error || typeof error !== "object" || !("errorMessage" in error)) return "";
  const value = (error as { errorMessage?: unknown }).errorMessage;
  if (typeof value !== "string") return "";
  return value.toUpperCase().match(/^[A-Z][A-Z0-9_]*(?:_\d+)?$/)?.[0] || "";
};

const expiredSessionCodes = new Set([
  "AUTH_KEY_DUPLICATED",
  "AUTH_KEY_INVALID",
  "AUTH_KEY_UNREGISTERED",
  "SESSION_EXPIRED",
  "SESSION_REVOKED",
  "USER_DEACTIVATED",
  "USER_DEACTIVATED_BAN",
]);

export const isTelegramSessionExpiredCode = (errorCode: string) => expiredSessionCodes.has(errorCode);

export const inspectTelegramSession = async (
  client: Pick<TelegramClient, "getMe">,
): Promise<{ status: TelegramSessionStatus; errorCode?: string; errorName?: string }> => {
  try {
    const user = await client.getMe();
    return user?.className === "User" ? { status: "connected" } : { status: "unavailable" };
  } catch (error) {
    const errorCode = telegramErrorCode(error);
    return {
      status: isTelegramSessionExpiredCode(errorCode) ? "expired" : "unavailable",
      ...(errorCode ? { errorCode } : {}),
      ...(error instanceof Error ? { errorName: error.name } : {}),
    };
  }
};
