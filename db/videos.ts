import type { JSONValue } from "ai";
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { Video } from "../types/video";
import { user } from "./auth-schema";

export const videos = pgTable(
  "videos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").notNull(),
    settings: jsonb("settings").$type<Video["settings"]>().notNull(),
    model: text("model").$type<Video["model"]>().notNull(),
    references: jsonb("frame_roles").$type<Video["references"]>().notNull(),
    status: text("status").notNull().default("queued"),
    operation: jsonb("operation").$type<{
      runId: string;
      gateway?: JSONValue;
    }>(),
    output: text("output"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("videos_user_request").on(table.userId, table.requestId),
    index("videos_user_created").on(table.userId, table.createdAt),
  ],
);
export type VideoRow = typeof videos.$inferSelect;
