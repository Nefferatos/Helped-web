export const ADMIN_BASE = "/agencyadmin";

export const adminPath = (path = "") => {
  if (!path || path === "/") {
    return ADMIN_BASE;
  }

  return `${ADMIN_BASE}${path.startsWith("/") ? path : `/${path}`}`;
};

// Only this internal contract route can be resumed after agency sign-in.
export const handoverReturnPath = (value: unknown) =>
  typeof value === "string" && /^\/agencyadmin\/employment-contracts\/[a-zA-Z0-9_-]+\/handover-2027$/.test(value)
    ? value : undefined;
