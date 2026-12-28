import { getAgencyAdminAuthHeaders } from "@/lib/agencyAdminAuth";

export const PRICE_PLAN_FEE_KEYS = ["serviceFee", "deposit", "sipFee", "medicalFee", "transportFee", "documentFee", "poeaFee", "placementFee", "insuranceFee"] as const;
export type PricePlanFeeKey = typeof PRICE_PLAN_FEE_KEYS[number];
export type PricePlan = {
  id: string;
  name: string;
  nationalities: string[];
  maidTypes: string[];
  isDefault: boolean;
  fees: Record<PricePlanFeeKey, string>;
  note: string;
  comments: string;
};

const request = async (method: "GET" | "PUT", plans?: PricePlan[]) => {
  const response = await fetch("/api/price-plans", {
    method,
    headers: { ...getAgencyAdminAuthHeaders(), ...(method === "PUT" ? { "Content-Type": "application/json" } : {}) },
    ...(method === "PUT" ? { body: JSON.stringify({ plans }) } : {}),
  });
  const body = await response.json().catch(() => ({})) as { plans?: unknown; error?: string };
  if (!response.ok) throw new Error(body.error || "Unable to sync price plans.");
  return Array.isArray(body.plans) ? body.plans as PricePlan[] : [];
};

export const loadPricePlans = () => request("GET");
export const savePricePlans = (plans: PricePlan[]) => request("PUT", plans);

export const inferMaidType = (record: Record<string, unknown>): string => {
  const text = String(record.employmentPreference ?? record.maidType ?? record.type ?? "").toLowerCase();
  if (text.includes("transfer")) return "Transfer maid";
  if (text.includes("hong kong")) return "Ex-Hong Kong maid";
  if (text.includes("taiwan")) return "Ex-Taiwan maid";
  if (text.includes("malaysia")) return "Ex-Malaysia maid";
  if (text.includes("middle east") || text.includes("dubai") || text.includes("uae")) return "Ex-Middle East maid";
  if (text.includes("brunei")) return "Ex-Brunei maid";
  if (text.includes("india")) return "Ex-India maid";
  if (text.includes("caregiver")) return "Caregiver";
  if (text.includes("aps")) return "APS maid";
  if (text.includes("singapore") || record.workedInSingapore === true || String(record.workedInSingapore ?? "").toLowerCase() === "yes") return "Ex-Singapore maid";
  if (text.includes("new")) return "New maid";
  return "";
};

export const findMatchingPricePlan = (plans: PricePlan[], nationality: string, maidType: string) => {
  const normalize = (value: string) => value.trim().toLowerCase();
  const country = normalize(nationality);
  const type = normalize(maidType);
  const matched = plans.flatMap((plan) => {
    const countries = plan.nationalities.map(normalize);
    const types = plan.maidTypes.map(normalize);
    if (countries.length && (!country || !countries.includes(country))) return [];
    if (types.length && (!type || !types.includes(type))) return [];
    return [{ plan, score: (countries.length ? 2 : 0) + (types.length ? 1 : 0) }];
  }).sort((a, b) => b.score - a.score);
  return matched[0]?.plan ?? plans.find((plan) => plan.isDefault) ?? null;
};
