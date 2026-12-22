export const plans = [
  { id: "starter", name: "Starter", monthly: 15, credits: 600, renders: 2 },
  { id: "creator", name: "Creator", monthly: 39, credits: 1800, renders: 4 },
] as const;

export type PlanId = (typeof plans)[number]["id"];
export type Billing = "monthly" | "yearly";

export function planPrice(monthly: number, billing: Billing) {
  return billing === "yearly" ? monthly * 12 : monthly;
}
