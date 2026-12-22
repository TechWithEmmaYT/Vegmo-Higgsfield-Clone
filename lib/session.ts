import "server-only";
import { io } from "next/cache";
import { headers } from "next/headers";
import { billingPlugins } from "./billing";
import { auth } from "./auth";
import { accountCredits } from "./credits";
import type { Account } from "@/types/account";

export async function currentUser() {
  // Partial prefetches can resolve headers before Better Auth checks the time.
  await io();
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

export async function currentAccount(): Promise<Account | null> {
  const user = await currentUser();
  if (!user) return null;
  const { id, email, name } = user;
  const billingEnabled = billingPlugins.length > 0;
  const credits = await accountCredits(id);
  return {
    id,
    email,
    name,
    billingEnabled,
    ...credits,
    canManageBilling:
      billingEnabled &&
      (!!credits.subscription ||
        ("stripeCustomerId" in user && !!user.stripeCustomerId)),
  };
}
