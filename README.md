# CEO JACK LEARNING HUB

The Learning Hub is a Next.js App Router site with optional Supabase authentication and database persistence. When Supabase is not configured, the learner profile and sample lesson use browser storage for local demos. Account access is disabled rather than simulated.

## Local development

Requirements: Node.js 20+ and npm.

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Set the keys for the services you want to use.
4. Start the app with `npm run dev` and open `http://localhost:3000`.

## Supabase setup

Create a Supabase project, then set these values in `.env.local` and in the hosting provider's environment settings:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

The publishable key is designed for browser use. Never put a Supabase secret or service-role key in a `NEXT_PUBLIC_` variable or in client code. The app uses signed-in user sessions and Postgres Row Level Security; it does not need a service-role key.

## Contact form email

The contact form submits to `/api/contact` and sends messages through Resend without opening the visitor’s email application. Add a server-only `RESEND_API_KEY` in `.env.local` and in the hosting provider’s production environment. The verified `ceojacklearninghub.com` sender is `CEO JACK LEARNING HUB <info@ceojacklearninghub.com>`; the visitor’s address is set as `Reply-To` so replies go back to them. Keep the key out of client code and never prefix it with `NEXT_PUBLIC_`.

Apply these SQL files to the project using the Supabase SQL Editor or Supabase CLI, in order:

- `supabase/migrations/202610310001_initial_learner_backend.sql` creates the learner profile and lesson progress tables, grants access only to authenticated users, and adds policies that scope each operation to `auth.uid()`.
- `supabase/migrations/202611160001_verified_member_cards.sql` creates verified member cards, public lookup, and photo storage.
- `supabase/migrations/202611220001_learner_profile_fields.sql` adds display name, email, hobby, avatar, learning level, and AI memory columns used by the profile and AI routes.

In Supabase Authentication settings:

- Set the site URL to the deployed site origin.
- Add local and deployed `/auth/callback` URLs to the allowed redirect URLs.
- Enable Google OAuth and configure the provider credentials if Google sign-in should be available.
- Choose and document email confirmation and password policies before inviting learners.

After applying the migration and Auth settings, create an account, confirm it if required, complete onboarding, and finish the sample lesson. The dashboard reads the saved profile and completion across sessions. The account sign-out control clears the Supabase session.

## Backend routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/profile` | `GET` | Read the signed-in learner's profile |
| `/api/profile` | `PUT` | Validate and upsert profile choices |
| `/api/progress` | `GET` | Read the signed-in learner's lesson results |
| `/api/progress` | `POST` | Save a passing result for an allow-listed lesson |
| `/auth/callback` | `GET` | Exchange the Supabase PKCE code for a cookie session |
| `/auth/signout` | `POST` | Sign out and clear the session |

Private pages verify signed claims on the server. The Next.js 16 `src/proxy.ts` refreshes Supabase cookies; API handlers independently authenticate requests, validate payloads, and rely on database RLS as a second authorization boundary.

## JACK AI providers

JACK AI can use Groq or OpenAI. Provider API keys are server secrets: add them to `.env.local` for local development and to the deployment environment settings for production. Never add an AI key to a `NEXT_PUBLIC_` variable or browser code.

JACK AI uses OpenAI as its primary provider for normal replies and live web searches. If an OpenAI request fails before streaming starts, it automatically retries through Groq as a backup (without live web search). Search is activated for clear web research or current-information requests, not just because a message mentions Google. Each provider bills usage through its own account.

Example two-provider setup:

```dotenv
OPENAI_API_KEY=paste_your_openai_api_key_here
OPENAI_MODEL=gpt-6-luna
GROQ_API_KEY=paste_your_groq_api_key_here
GROQ_MODEL=openai/gpt-oss-20b
```

Both API keys stay server-only. `OPENAI_API_KEY` is the primary; `GROQ_API_KEY` is used only as automatic backup. `OPENAI_MODEL` and `GROQ_MODEL` can override the model names. `AI_PROVIDER` and `AI_SEARCH_PROVIDER` are no longer needed. Restart the local development server after editing `.env.local`; for production, add the variables in Vercel Project Settings → Environment Variables and redeploy.

JACK AI keeps its sign-in requirement, learner profile context, mode prompts, and rate limit. Conversation history and work plans remain on the learner's device; they are not included in Supabase persistence.

## Checks

Run `npm run lint` and `npm run build` before deployment. Review deployment logs and configure Supabase redirect URLs for the exact production origin.

## Production launch gates

- Apply the migration to the production project and verify that two separate accounts cannot read or change one another's rows.
- Test email confirmation, sign-in, Google OAuth, sign-out, and expired-session refresh against the deployed origin.
- Before onboarding children, implement and verify the required parent or guardian consent process. The current site does not verify that consent.
- Add a documented account deletion and data export workflow. The AI route now has a basic per-user limit; review it before broad public access.
- Review the Privacy Policy and Terms against the actual provider configuration, retention, consent and support process.
