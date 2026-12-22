import { billingPlugins, ensureNoSubscription } from "./billing";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import * as schema from "@/db/auth-schema";

const clientId = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
if (!process.env.BETTER_AUTH_SECRET || !process.env.BETTER_AUTH_URL) {
  throw new Error(
    "Set BETTER_AUTH_SECRET and BETTER_AUTH_URL before starting Vegmo",
  );
}

export const auth = betterAuth({
  appName: "Vegmo",
  plugins: billingPlugins,
  database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
  emailAndPassword: {
    enabled: true,
    autoSignIn: true,
    requireEmailVerification: false,
  },
  socialProviders:
    clientId && clientSecret ? { google: { clientId, clientSecret } } : {},
  // Without email verification, never merge accounts on a matching address.
  account: { encryptOAuthTokens: true, accountLinking: { enabled: false } },
  rateLimit: { enabled: true, storage: "database" },
  session: { freshAge: 60 * 10 },
  user: {
    deleteUser: {
      enabled: true,
      async beforeDelete(user) {
        await ensureNoSubscription(user.id);
        const { removeAccountMedia } = await import("./video/storage");
        await removeAccountMedia(user.id);
      },
    },
  },
});
