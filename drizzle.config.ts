import "dotenv/config";
import { defineConfig } from "drizzle-kit";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL before running Drizzle Kit");

export default defineConfig({
  schema: ["./db/auth-schema.ts", "./db/videos.ts", "./db/credits.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url },
  strict: true,
});
