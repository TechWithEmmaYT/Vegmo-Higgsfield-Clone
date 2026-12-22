import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./auth-schema";

const connectionString = process.env.DATABASE_URL;

const globalDb = globalThis as typeof globalThis & { vegmoPool?: Pool };
const pool =
  globalDb.vegmoPool ??
  new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 15000,
  });
if (process.env.NODE_ENV !== "production") globalDb.vegmoPool = pool;

export const db = drizzle(pool, { schema });
