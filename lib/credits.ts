import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  inArray,
  lte,
  ne,
  sql,
} from "drizzle-orm";
import { db } from "@/db";
import { subscription, user } from "@/db/auth-schema";
import {
  creditGrants as grants,
  creditReservations as holds,
} from "@/db/credits";
import { videos } from "@/db/videos";
import { plans } from "./plans";
import { quote } from "./video/models";
import type { Account } from "@/types/account";
import type { Video } from "@/types/video";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type VideoRequest = Video & { userId: string; requestId: string };

export class CreditError extends Error {
  constructor(
    message: string,
    readonly status: number = 402,
  ) {
    super(message);
  }
}

export const activeVideoStates = ["queued", "preparing", "rendering", "saving"];

async function wallet(userId: string, connection: Transaction | typeof db) {
  const [sub] = await connection
    .select({
      plan: subscription.plan,
      interval: subscription.billingInterval,
      stripeId: subscription.stripeSubscriptionId,
      active: sql<boolean>`${subscription.status} = 'active' and ${subscription.periodStart} <= now() and ${subscription.periodEnd} > now()`,
    })
    .from(subscription)
    .where(
      and(
        eq(subscription.referenceId, userId),
        inArray(subscription.status, [
          "active",
          "trialing",
          "past_due",
          "unpaid",
          "paused",
        ]),
      ),
    )
    .orderBy(
      desc(sql`${subscription.status} = 'active'`),
      desc(subscription.periodEnd),
    )
    .limit(1);

  const tier = plans.find((p) => p.id === sub?.plan);
  const membership: Account["subscription"] = tier
    ? {
        plan: tier.id,
        billing: sub.interval === "year" ? "yearly" : "monthly",
        active: !!sub.active && !!sub.stripeId,
      }
    : undefined;
  const funds =
    membership?.active && sub.stripeId
      ? await connection
          .select({
            id: grants.id,
            remaining:
              sql<number>`${grants.amount} - coalesce(sum(${holds.amount}),0)`.mapWith(
                Number,
              ),
          })
          .from(grants)
          .leftJoin(
            holds,
            and(eq(holds.grantId, grants.id), ne(holds.state, "released")),
          )
          .where(
            and(
              eq(grants.userId, userId),
              eq(grants.subscriptionId, sub.stripeId),
              lte(grants.startsAt, sql`now()`),
              gt(grants.expiresAt, sql`now()`),
            ),
          )
          .groupBy(grants.id)
          .orderBy(asc(grants.expiresAt), asc(grants.id))
      : [];
  return {
    membership,
    funds,
    limit: tier?.renders ?? 0,
    balance: funds.reduce((sum, fund) => sum + fund.remaining, 0),
  };
}

export async function accountCredits(userId: string) {
  const { membership, funds, balance } = await wallet(userId, db);
  return {
    subscription: membership,
    creditBalance: balance,
    awaitingCredits: !!membership?.active && funds.length === 0,
  };
}

export async function reserveVideo(clip: VideoRequest, quotedCredits: number) {
  const { userId, requestId, settings, references } = clip;
  const { cost, resolved, blocked } = quote(
    settings.studio,
    settings,
    references.includes("Last frame"),
  );
  if (blocked || resolved !== clip.model || quotedCredits !== cost)
    throw new CreditError(
      "The render price changed. Review the cost and try again.",
      409,
    );

  return db.transaction(async (tx) => {
    // Serialize submissions from the same account, including across browser tabs.
    await tx
      .select({ id: user.id })
      .from(user)
      .where(eq(user.id, userId))
      .for("update");
    const [existing] = await tx
      .select({ id: holds.videoId })
      .from(holds)
      .innerJoin(grants, eq(grants.id, holds.grantId))
      .where(and(eq(grants.userId, userId), eq(holds.requestId, requestId)))
      .limit(1);
    if (existing) return existing.id;

    const { membership, balance, funds, limit } = await wallet(userId, tx);
    if (!membership?.active)
      throw new CreditError(
        "An active subscription is required to generate videos.",
      );
    if (balance < cost)
      throw new CreditError(
        "You need " + (cost - balance) + " more credits for this video.",
      );
    const [jobs] = await tx
      .select({ total: count() })
      .from(videos)
      .where(
        and(
          eq(videos.userId, userId),
          inArray(videos.status, activeVideoStates),
        ),
      );
    if (jobs.total >= limit)
      throw new CreditError(
        "Your plan's active render limit has been reached. Wait for a render to finish.",
        429,
      );

    const [created] = await tx
      .insert(videos)
      .values(clip)
      .onConflictDoNothing({ target: [videos.userId, videos.requestId] })
      .returning({ id: videos.id });
    if (!created)
      throw new CreditError(
        "This request was already submitted. Check My Creations.",
        409,
      );
    let remaining = cost;
    const allocations = [];
    for (const grant of funds) {
      const amount = Math.min(remaining, grant.remaining);
      if (amount <= 0) continue;
      allocations.push({
        videoId: clip.id,
        requestId,
        grantId: grant.id,
        amount,
      });
      remaining -= amount;
      if (remaining === 0) break;
    }
    if (remaining) throw new CreditError("Not enough credits for this video.");
    await tx.insert(holds).values(allocations);
    return clip.id;
  });
}

// The video transition and its settlement must commit together. Only held rows can change.
export async function settleVideo(
  tx: Transaction,
  videoId: string,
  state: "captured" | "released",
) {
  const settled = await tx
    .update(holds)
    .set({ state, settledAt: sql`now()` })
    .where(and(eq(holds.videoId, videoId), eq(holds.state, "held")))
    .returning({ grantId: holds.grantId, amount: holds.amount });
  if (state !== "released" || !settled.length) return;

  // A hold released after its grant expired gets a seven-day recovery window.
  const expired = await tx
    .select()
    .from(grants)
    .where(
      and(
        inArray(
          grants.id,
          settled.map((s) => s.grantId),
        ),
        lte(grants.expiresAt, sql`now()`),
      ),
    );
  if (!expired.length) return;
  const amount = settled
    .filter((s) => expired.some((g) => g.id === s.grantId))
    .reduce((total, s) => total + s.amount, 0);
  await tx.insert(grants).values({
    userId: expired[0].userId,
    subscriptionId: expired[0].subscriptionId,
    amount,
    recoveryVideoId: videoId,
    startsAt: sql`now()`,
    expiresAt: sql`now() + interval '7 days'`,
  });
}
