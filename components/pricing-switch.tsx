"use client";

import { useEffect, type MouseEvent } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "./app-shell";
import { Spinner } from "@/components/ui/spinner";
import { checkoutMutation, billingPortalMutation } from "@/lib/api";
import { plans, planPrice, type Billing } from "@/lib/plans";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const tiers = [...plans, { id: "studio", name: "Studio" }] as const;
const contactUrl = process.env.NEXT_PUBLIC_SALES_URL;

function followPointer(event: MouseEvent<HTMLDivElement>) {
  const card = event.currentTarget;
  const rect = card.getBoundingClientRect();
  card.style.setProperty(
    "--spot",
    event.clientX - rect.left + "px " + (event.clientY - rect.top) + "px",
  );
}

function Price({ value, billing }: { value: number; billing: Billing }) {
  return (
    <span className="relative inline-flex overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "-100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
          className="tabular-nums"
        >
          ${value}
        </motion.span>
      </AnimatePresence>
      {billing === "monthly" ? "/mo" : "/yr"}
    </span>
  );
}

export default function SwitchPricing() {
  const search = useSearchParams();
  const billing: Billing =
    search.get("billing") === "yearly" ? "yearly" : "monthly";
  const result = search.get("checkout");
  const queryClient = useQueryClient();

  const { account, signIn } = useSession();
  const checkout = useMutation({ mutationFn: checkoutMutation });
  const portal = useMutation({ mutationFn: billingPortalMutation });
  const confirming = !!account && !account.subscription && result === "success";
  const unavailable = account?.billingEnabled === false;
  const pending = checkout.isPending || portal.isPending;
  useEffect(() => {
    if (!confirming) return;
    const timer = setInterval(
      () => void queryClient.invalidateQueries({ queryKey: ["account"] }),
      3000,
    );
    const timeout = setTimeout(() => clearInterval(timer), 60000);
    return () => {
      clearInterval(timer);
      clearTimeout(timeout);
    };
  }, [confirming, queryClient]);

  function selectBilling(option: Billing) {
    const url = new URL(window.location.href);
    url.searchParams.set("billing", option);
    window.history.replaceState(null, "", url);
    checkout.reset();
    portal.reset();
  }
  const error = checkout.error ?? portal.error;

  return (
    <section className="min-h-[calc(100dvh-4rem)] w-full bg-muted/40 py-16 sm:py-20">
      <div className="mx-auto max-w-[60rem] px-6">
        <div className="mx-auto max-w-xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Choose your plan
          </h1>
          <p className="mt-3 text-muted-foreground">
            All four video studios, with credits that refresh every month.
          </p>
        </div>

        <div className="mt-8 flex justify-center">
          <div
            role="radiogroup"
            aria-label="Billing period"
            className="inline-flex items-center rounded-full border bg-background p-1 shadow-xs"
          >
            {(["monthly", "yearly"] as const).map((option) => {
              const isActive = billing === option;
              return (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  disabled={pending}
                  tabIndex={isActive ? 0 : -1}
                  onKeyDown={(event) => {
                    if (
                      ![
                        "ArrowLeft",
                        "ArrowRight",
                        "ArrowUp",
                        "ArrowDown",
                      ].includes(event.key)
                    )
                      return;
                    event.preventDefault();
                    const next =
                      event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(
                        '[aria-checked="false"]',
                      );
                    next?.click();
                    next?.focus();
                  }}
                  onClick={() => selectBilling(option)}
                  className={cn(
                    "relative text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 rounded-full px-4 py-1.5 capitalize text-muted-foreground hover:text-foreground",
                    isActive && "text-background hover:text-background",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="billing-pill"
                      className="absolute inset-0 rounded-full bg-foreground"
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 32,
                      }}
                    />
                  )}
                  <span className="relative flex items-center gap-1.5">
                    {option}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {unavailable && (
          <p
            role="status"
            className="mt-6 text-center text-sm text-muted-foreground"
          >
            Checkout is currently unavailable.
          </p>
        )}
        {confirming && (
          <p role="status" className="mt-6 text-center text-sm">
            Checking your subscription. Please don’t start another checkout.
          </p>
        )}
        {result === "cancel" && (
          <p role="status" className="mt-6 text-center text-sm">
            Checkout canceled. Your plan is unchanged.
          </p>
        )}
        {result === "success" && account?.subscription?.active && (
          <p role="status" className="mt-6 text-center text-sm">
            {account.awaitingCredits
              ? "Your subscription is active. Waiting for your credits to arrive…"
              : "Your subscription is active."}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-6 text-center text-sm text-destructive">
            {error.message}
          </p>
        )}
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {tiers.map((tier) => {
            const featured = tier.id === "creator";
            const custom = tier.id === "studio";
            const price = custom ? null : planPrice(tier.monthly, billing);
            const actionClass = cn(
              buttonVariants({
                variant: featured ? "secondary" : "default",
                size: "lg",
              }),
              "mt-8 w-full rounded-full",
              featured && "bg-white text-neutral-950 hover:bg-white/90",
            );
            const current =
              account?.subscription?.plan === tier.id &&
              account.subscription.billing === billing;
            const features = [
              custom
                ? "Custom monthly credits"
                : tier.credits.toLocaleString("en-US") + " credits per month",
              custom
                ? "Custom render capacity"
                : "Up to " + tier.renders + " simultaneous renders",
              "Create Video and Cinema Studio",
              "Ads Studio and Motion Transfer",
              "Seedance 2.5 and Veo 3.1 Fast",
            ];
            return (
              <div
                key={tier.name}
                onMouseMove={featured ? followPointer : undefined}
                onMouseLeave={
                  featured
                    ? (event) =>
                        event.currentTarget.style.removeProperty("--spot")
                    : undefined
                }
                style={
                  featured
                    ? {
                        backgroundImage:
                          "radial-gradient(420px circle at var(--spot, 50% 0%), color-mix(in oklab, var(--primary) 30%, transparent), transparent 60%)",
                      }
                    : undefined
                }
                className={`flex flex-col rounded-2xl px-6 py-8 ${featured ? "bg-neutral-950 text-white shadow-2xl ring-2 ring-primary lg:-translate-y-3" : "border bg-background"}`}
              >
                <p className="text-sm font-medium">{tier.name}</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight">
                  {price === null ? (
                    "Let's talk"
                  ) : (
                    <Price value={price} billing={billing} />
                  )}
                </p>
                <p
                  className={`mt-3 text-sm ${featured ? "text-white/60" : "text-muted-foreground"}`}
                >
                  {custom
                    ? "For high-volume production"
                    : billing === "monthly"
                      ? "Billed monthly"
                      : `$${tier.monthly}/month, billed yearly`}
                </p>
                <ul className="mt-8 grid flex-1 content-start gap-4 text-sm">
                  {features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className={`mt-0.5 size-4 shrink-0 ${featured ? "text-white" : "text-foreground"}`}
                      />
                      {feature}
                    </li>
                  ))}
                </ul>
                {custom ? (
                  <a
                    href={contactUrl}
                    aria-disabled={!contactUrl}
                    title={
                      contactUrl ? undefined : "Contact options coming soon"
                    }
                    className={actionClass}
                  >
                    Contact us
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={pending || unavailable || confirming}
                    onClick={() => {
                      if (!account) return signIn();
                      if (account.subscription) return portal.mutate();
                      checkout.mutate({ plan: tier.id, billing });
                    }}
                    className={actionClass}
                  >
                    {checkout.isPending &&
                      checkout.variables.plan === tier.id && <Spinner />}
                    {account?.subscription
                      ? current
                        ? "Manage subscription"
                        : "Change plan"
                      : "Choose " + tier.name}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
