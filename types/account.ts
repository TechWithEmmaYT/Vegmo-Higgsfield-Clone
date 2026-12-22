import type { Billing, PlanId } from "@/lib/plans";

export type Account = {
  id: string;
  name: string;
  email: string;
  creditBalance: number;
  awaitingCredits?: boolean;
  subscription?: { plan: PlanId; billing: Billing; active: boolean };
  billingEnabled?: boolean;
  canManageBilling?: boolean;
};
