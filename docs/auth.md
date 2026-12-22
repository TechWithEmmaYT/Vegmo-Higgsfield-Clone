# Vegmo authentication

The existing sign-in dialog uses Better Auth’s [Next.js handler](https://better-auth.com/docs/integrations/next) and [Drizzle adapter](https://better-auth.com/docs/adapters/drizzle). Session and identity data live in Neon. Drafts and reference files remain on this device.

## Local development

1. Use Node 24 and run `npm ci`. For a new checkout, copy `.env.example` to `.env`. Keep the actual file private.
2. Set `DATABASE_URL` to the Neon Postgres connection string, `BETTER_AUTH_URL` to the app origin, and `BETTER_AUTH_SECRET` to an independent random secret of at least 32 bytes. Use a separate database and secret for production.
3. Run `npm run db:migrate` to apply the checked-in migrations. Start the app with `npm run dev`. The default origin is `http://localhost:3000`. If you use another host or port, update the origin to match and restart.
4. Open `/api/auth/ok` to check the handler. Create an account from the sign-in dialog to check the database connection. Sign out and sign back in to verify the session.

## Sign-in methods

Email/password registration starts a session immediately. The address is an identifier and remains unverified. Vegmo sends no mail and has no password reset flow. Automatic linking of accounts by email is off. Account deletion needs a recent session and explicit confirmation.

For [Google OAuth](https://better-auth.com/docs/authentication/google), create a Web application client. Register `http://localhost:3000/api/auth/callback/google` for local development and the matching HTTPS URL for production. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the server and restart. Never expose these secrets with a public environment prefix.

## Schema changes

After changing Better Auth plugins or schema options, run `npm run auth:generate`, then `npm run db:generate`. Review the generated SQL before running `npm run db:migrate`. The verification table supports provider state. Rate limits and sessions use Postgres.

The server returns a minimal account profile. New users have no paid credits. The payment ledger, checkout, remote media storage and video renders are separate implementation stages.
