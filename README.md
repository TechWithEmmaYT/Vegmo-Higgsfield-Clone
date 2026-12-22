This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Stripe subscriptions

Configure four recurring USD prices in Stripe test mode with a quantity of one. Starter costs $15 monthly or $180 yearly. Creator costs $39 monthly or $468 yearly. Set the four price IDs, secret key and signing secret from `.env.example` in the server environment. Restart Next.js after changing them. Checkout stays off until all six values are present.

Run `npm run db:migrate` on a new environment. Set the Stripe variables before running `npm run auth:generate` so Better Auth includes the subscription schema. Forward `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` and `invoice.paid` to `/api/auth/stripe/webhook`. Use the signing secret for that endpoint. Enable the customer portal for invoices, payment methods, cancellation and subscription changes at renewal.

The signed paid invoice creates one or twelve monthly credit periods. Only grants where `starts_at <= now() AND expires_at > now()` belong to the current month. An active subscription and matching paid grant are required to reserve a render. Held credits count against the balance until the worker saves the clip or returns the credits. Deploy the Next.js app and Trigger.dev worker together after applying the migration. Verify payments, webhook replay, cancellations and renewals in test mode before enabling live billing.

## Motion Transfer

Run Next.js and `npx trigger.dev@latest dev` from the project root. The app needs the development `TRIGGER_SECRET_KEY`. Set the database and private R2 variables from `.env.example` in both environments and configure AI Gateway on the worker.

For [direct browser uploads to private R2](https://developers.cloudflare.com/r2/buckets/cors/), add this rule to the bucket's existing CORS policy. Replace the example origin with the exact Vercel app origin. Include localhost only on the development bucket.

```json
[
  {
    "AllowedOrigins": ["https://your-app.example", "http://localhost:3000"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 600
  }
]
```

Generate requests a ten-minute upload URL for one MP4 or MOV. Only local development can relay the file if the browser cannot connect to R2. Production requires direct uploads because [Vercel request limits](https://vercel.com/docs/functions/limitations#request-body-size) are below 100 MB.

Set a one-day expiration rule for the `uploads/motion/` prefix to remove abandoned uploads. Submitted clips use a private copy under `frames/` until the worker finishes. Keep the bucket private and exclude saved outputs under `videos/` from this rule.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
