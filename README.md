# Southwest Virginia Chihuahua Puppy Portal

Premium client-facing puppy journey portal for Southwest Virginia Chihuahua families.

The app implements the corrected Puppy Portal concept renders: persistent left sidebar, high-end ivory/blush/teal design system, Sarah Johnson sample family data, Luna Belle puppy journey records, and every requested portal tab.

## Stack

- Next.js App Router
- React + TypeScript
- Tailwind CSS v4
- Supabase client setup
- Supabase Postgres migrations, RLS helpers, private storage buckets
- Supabase Edge Function stubs for Zoho webhook/event logging

## Routes

- `/portal`
- `/portal/login`
- `/portal/signup`
- `/portal/application`
- `/portal/my-puppy`
- `/portal/pupdates`
- `/portal/documents`
- `/portal/payments`
- `/portal/messages`
- `/portal/transportation`
- `/portal/resources`
- `/portal/profile`

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000/portal](http://localhost:3000/portal).

## Production Build

```bash
npm run build
npm start
```

## Supabase Setup

Run the migration:

```bash
supabase db push
```

Seed demo data:

```bash
supabase db seed
```

The migration creates all requested enums, portal tables, helper functions, RLS enablement, core policies, indexes, and these private buckets:

- `profile-photos`
- `puppy-media`
- `documents`
- `message-attachments`
- `resource-files`

Private file flows should use signed URLs. Full payment card numbers, CVV, and bank account numbers are intentionally not represented in the schema.

## Login, Signup, and Mock Portal Data

The seeded Sarah/Luna Belle portal is the public preview experience at `/portal`, so prospective families can see the design, navigation, and workflows before creating an account.

- `/portal` opens the complete mock portal in preview mode.
- `/portal/login` signs in with Supabase Auth when Supabase env vars are present.
- `/portal/signup` creates a Supabase Auth user when configured, and also creates a local mock session for preview/dev.
- Without live Supabase env vars, auth works in mock mode through `localStorage`.
- A new signup uses the Sarah/Luna mock journey as the template, then fills user-facing family/profile fields with the signup data.

The backend migration `002_auth_signup_bootstrap.sql` adds an `auth.users` trigger that creates:

- `profiles`
- `portal_families`
- `family_members`
- `family_household_details`
- `notification_preferences`

## Zoho Integration Notes

Supabase is the portal runtime system of record. Zoho One remains the operations system of record for CRM, Forms, Sign, Books, WorkDrive, Desk, Flow, Mail, and Analytics.

Webhook entry point:

```text
supabase/functions/zoho-webhook
```

The stub verifies `ZOHO_WEBHOOK_SECRET`, writes the raw event to `integration_events` first, and is ready for idempotent handlers keyed by `external_event_id`.

Portal action/audit entry point:

```text
supabase/functions/portal-action
```

This creates audit rows for meaningful user actions after Supabase Auth validation.

## Environment Variables

See [.env.example](./.env.example).

Required for live Supabase:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

Required for live Zoho:

- `ZOHO_CLIENT_ID`
- `ZOHO_CLIENT_SECRET`
- `ZOHO_REFRESH_TOKEN`
- `ZOHO_CRM_ORG_ID`
- `ZOHO_BOOKS_ORG_ID`
- `ZOHO_SIGN_ORG_ID`
- `ZOHO_DESK_ORG_ID`
- `ZOHO_WEBHOOK_SECRET`

## Current Implementation Notes

- The UI is fully route-complete and renders from typed sample data.
- The corrected render assets are copied into `public/portal-assets` for design reference and handoff.
- Supabase live reads can replace the mock data layer in `lib/portal-data.ts`.
- RLS helper functions and family-scoping policies are included; expand table-specific family policies as admin tooling moves from blueprint to live operations.
- Payment UI displays masked payment method data only.
- Edge Functions are integration-ready stubs, not live Zoho API clients yet.

## Verified

```bash
npm run build
```

Route smoke test against local dev server:

- `/portal` 200
- `/portal/application` 200
- `/portal/my-puppy` 200
- `/portal/pupdates` 200
- `/portal/documents` 200
- `/portal/payments` 200
- `/portal/messages` 200
- `/portal/transportation` 200
- `/portal/resources` 200
- `/portal/profile` 200

Auth smoke test:

- `/portal` opens the Sarah/Luna seeded preview without requiring login.
- Preview mode exposes Login and Sign Up actions from the portal topbar.
- Fresh signup personalizes the Sarah/Luna mock portal with the new family profile data.
- Sign out returns to the auth screen.
- Mock login restores the personalized portal and lands on `/portal`.
