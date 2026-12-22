import {
  integer,
  uuid,
  check,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { user } from "./auth-schema";

export const creditGrants = pgTable(
  "credit_grants",
  {
    id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    subscriptionId: text("subscription_id").notNull(),
    invoiceId: text("invoice_id"),
    eventId: text("event_id"),
    recoveryVideoId: uuid("recovery_video_id").unique(),
    amount: integer("amount").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      "grant_source",
      sql`(${t.invoiceId} is not null and ${t.eventId} is not null and ${t.recoveryVideoId} is null) or (${t.invoiceId} is null and ${t.eventId} is null and ${t.recoveryVideoId} is not null)`,
    ),
    uniqueIndex("grant_invoice_month").on(t.invoiceId, t.startsAt),
    uniqueIndex("grant_subscription_month").on(t.subscriptionId, t.startsAt),
    uniqueIndex("grant_event_month").on(t.eventId, t.startsAt),
    index("user_grants").on(t.userId, t.startsAt, t.expiresAt),
  ],
);

// A finished video may be deleted without undoing the charge or its request key.
export const creditReservations = pgTable(
  "credit_reservations",
  {
    videoId: uuid("video_id").notNull(),
    grantId: integer("grant_id")
      .notNull()
      .references(() => creditGrants.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").notNull(),
    amount: integer("amount").notNull(),
    state: text("state", { enum: ["held", "captured", "released"] })
      .default("held")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    settledAt: timestamp("settled_at", { withTimezone: true }),
  },
  (t) => [
    uniqueIndex("video_grant").on(t.videoId, t.grantId),
    uniqueIndex("request_grant").on(t.requestId, t.grantId),
    index("grant_charges").on(t.grantId, t.state),
    check("positive_reservation", sql`${t.amount} > 0`),
    check(
      "reservation_state",
      sql`(${t.state}='held' and ${t.settledAt} is null) or (${t.state} in ('captured','released') and ${t.settledAt} is not null)`,
    ),
  ],
);
