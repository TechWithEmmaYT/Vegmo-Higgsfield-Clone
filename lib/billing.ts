import { stripe } from "@better-auth/stripe";
import { APIError } from "better-auth/api";
import { eq } from "drizzle-orm";
import Stripe from "stripe";
import { db } from "@/db";
import { user } from "@/db/auth-schema";
import { creditGrants } from "@/db/credits";
import { plans, planPrice, type Billing } from "./plans";

const prices = {
  starter: {
    monthly: process.env.STRIPE_STARTER_MONTHLY_PRICE_ID,
    yearly: process.env.STRIPE_STARTER_YEARLY_PRICE_ID,
  },
  creator: {
    monthly: process.env.STRIPE_CREATOR_MONTHLY_PRICE_ID,
    yearly: process.env.STRIPE_CREATOR_YEARLY_PRICE_ID,
  },
};

const subscriptions = plans.map(({ id, credits, renders }) => ({
  name: id,
  priceId: prices[id].monthly,
  annualDiscountPriceId: prices[id].yearly,
  limits: { credits, renders },
}));

const secret = process.env.STRIPE_SECRET_KEY;
const webhook = process.env.STRIPE_WEBHOOK_SECRET;
const client =
  secret &&
  webhook &&
  subscriptions.every((p) => p.priceId && p.annualDiscountPriceId)
    ? new Stripe(secret)
    : null;

export const billingPlugins =
  client && webhook
    ? [
        stripe({
          stripeClient: client,
          stripeWebhookSecret: webhook,
          subscription: {
            enabled: true,
            plans: subscriptions,
            async getCheckoutSessionParams({ plan, user }, _, ctx) {
              const tier = plans.find((p) => p.id === plan.name);
              const billing: Billing = ctx.body.annual ? "yearly" : "monthly";
              const priceId = tier && prices[tier.id][billing];
              const intent = ctx.body.metadata?.intent;
              if (
                !tier ||
                !priceId ||
                typeof intent !== "string" ||
                !/^[a-f0-9-]{36}$/.test(intent) ||
                (ctx.body.seats ?? 1) !== 1
              )
                throw new APIError("BAD_REQUEST", {
                  message: "Invalid checkout.",
                });
              const price = await client.prices.retrieve(priceId);
              if (
                !price.active ||
                price.currency !== "usd" ||
                price.unit_amount !== planPrice(tier.monthly, billing) * 100 ||
                price.recurring?.interval !==
                  (billing === "yearly" ? "year" : "month") ||
                price.recurring.interval_count !== 1 ||
                price.recurring.usage_type !== "licensed"
              ) {
                throw new APIError("BAD_REQUEST", {
                  message: "The Stripe price does not match the selected plan.",
                });
              }
              return {
                options: {
                  idempotencyKey: ["vegmo", user.id, priceId, intent].join(":"),
                },
              };
            },
          },
          async onEvent(event) {
            if (event.type === "invoice.paid") await grantInvoice(event);
          },
        }),
      ]
    : [];

async function grantInvoice(event: Stripe.InvoicePaidEvent) {
  const invoice = event.data.object;
  if (
    invoice.status !== "paid" ||
    invoice.amount_paid <= 0 ||
    invoice.currency !== "usd" ||
    (invoice.billing_reason !== "subscription_create" &&
      invoice.billing_reason !== "subscription_cycle")
  )
    return;
  const customer = invoice.customer;
  const subscription = invoice.parent?.subscription_details?.subscription;
  if (!customer || !subscription) return;

  const line = invoice.lines.data.find(
    (item) =>
      item.parent?.type === "subscription_item_details" &&
      !item.parent.subscription_item_details?.proration,
  );
  const price = line?.pricing?.price_details?.price;
  const priceId = typeof price === "string" ? price : price?.id;
  if (!line || !priceId || line.quantity !== 1) return;
  const tier = plans.find((p) => Object.values(prices[p.id]).includes(priceId));
  if (!tier) return;
  const [owner] = await db
    .select({ id: user.id })
    .from(user)
    .where(
      eq(
        user.stripeCustomerId,
        typeof customer === "string" ? customer : customer.id,
      ),
    )
    .limit(1);
  if (!owner) return;

  const yearly = priceId === prices[tier.id].yearly;
  const windows = monthlyWindows(
    new Date(line.period.start * 1000),
    new Date(line.period.end * 1000),
    yearly,
  );
  await db
    .insert(creditGrants)
    .values(
      windows.map((period) => ({
        ...period,
        userId: owner.id,
        invoiceId: invoice.id,
        eventId: event.id,
        subscriptionId:
          typeof subscription === "string" ? subscription : subscription.id,
        amount: tier.credits,
      })),
    )
    .onConflictDoNothing();
}

// Derive every boundary from the original date so Jan 31 -> Feb 28 -> Mar 31.
export function monthlyWindows(start: Date, end: Date, yearly: boolean) {
  const windows = [];
  let startsAt = start;
  for (let month = 1; month <= (yearly ? 12 : 1) && startsAt < end; month++) {
    const next = new Date(start);
    next.setUTCMonth(start.getUTCMonth() + month + 1, 0);
    next.setUTCDate(Math.min(start.getUTCDate(), next.getUTCDate()));
    const expiresAt = !yearly || month === 12 || next > end ? end : next;
    windows.push({ startsAt, expiresAt });
    startsAt = expiresAt;
  }
  return windows;
}

export async function ensureNoSubscription(userId: string) {
  const [account] = await db
    .select({ customerId: user.stripeCustomerId })
    .from(user)
    .where(eq(user.id, userId));
  const customerId = account?.customerId;
  if (!customerId) return;
  if (!client)
    throw new APIError("BAD_REQUEST", {
      message: "Billing is temporarily unavailable.",
    });
  const subscriptions = await client.subscriptions.list({
    customer: customerId,
    status: "all",
  });
  if (
    subscriptions.data.some(
      (s) => s.status !== "canceled" && s.status !== "incomplete_expired",
    )
  ) {
    throw new APIError("BAD_REQUEST", {
      message:
        "End your subscription in Manage billing before deleting your account.",
    });
  }
}
