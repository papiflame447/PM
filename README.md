# SenProp – Phase 1 Institutional Trust Engine

Production-grade MVP built with **Next.js 15 App Router + TypeScript + Tailwind + Supabase (Auth/DB/Storage)**.

## What is implemented

- Roles: **Owner** and **Worker** (no tenant login)
- Owner can create properties and assign at most **2 workers**
- Worker intake flow creates leases with mandatory:
  - ID card image
  - check-in video (enforced minimum 25 seconds)
- Lease lifecycle: `pending_approval -> active/rejected`
- Owner approval gate requires check-in video + manual “I viewed it” click
- Guest verification via `check_in_code + tenant_phone`
- Guest AI chat only for **active** leases
- AI messages logged in `ai_logs` and visible in owner property detail
- Private Supabase storage buckets with signed URL previews

## Tech stack

- Next.js 15 App Router
- React 19 + strict TypeScript
- Tailwind CSS with “Slate & Navy Institutional” tokens
- Supabase SSR (`@supabase/ssr`) for server/browser auth and DB

## Setup

### 1) Prerequisites

- Node 20+
- Supabase project

### 2) Environment variables (`.env.local`)

```bash
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
OPENAI_API_KEY=... # optional
```

### 3) Database migrations

Use Supabase CLI or SQL editor:

```bash
supabase db push
# OR paste supabase/migrations/20260214190000_init_senprop.sql in SQL editor
```

### 4) Storage buckets (private)

Create buckets:

- `private-kyc` (private) – ID images
- `audit-logs` (private) – videos and receipts

Recommended storage policies:

- allow authenticated uploads to scoped paths
- allow signed URL generation through server route handlers only
- disallow public read

### 5) Run app

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### 6) Deploy to Vercel

1. Push this repo to GitHub/GitLab/Bitbucket.
2. Import project in Vercel (Framework preset: **Next.js**).
3. Set environment variables for **Production / Preview / Development**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `OPENAI_API_KEY` (optional)
4. Redeploy after env changes.

Important:

- Keep Supabase buckets private.
- Do not expose service role key to client-side code.
- `middleware` is env-aware and will skip auth checks if env is missing during preview bootstrap.

## Auth / role workflow decision

Implemented invite strategy:

- Owner opens `/owner/workers`
- If worker slots < 2, owner gets invite link:
  - `/profile-setup?ownerId=<OWNER_UUID>`
- Worker signs up/login, visits link, selects worker role, profile is linked to owner via `worker_access`

Also supports owner self-onboarding via `/profile-setup` role=owner.

## Key routes

- Auth:
  - `/login`
  - `/profile-setup`
- Owner:
  - `/owner/dashboard`
  - `/owner/properties`
  - `/owner/properties/[id]`
  - `/owner/workers`
- Worker:
  - `/worker/home`
  - `/worker/properties/[id]/new-lease`
  - `/worker/leases/[id]`
- Guest:
  - `/guest/verify`
  - `/guest/chat/[leaseId]`

## API routes

- `POST /api/owner/properties`
- `POST /api/owner/leases/[id]/approve`
- `POST /api/worker/leases`
- `POST /api/worker/payments`
- `POST /api/guest/verify`
- `POST /api/ai/chat`
- `POST /api/storage/signed-url`

## Worker-seat enforcement

Hard limit is DB-enforced in trigger `enforce_worker_limit()`.
Insert #3 raises `WORKER_LIMIT_REACHED`.
Owner UI also displays exactly two slots and a modal instructing delete-before-add when full.

## Manual QA checklist

1. Add two workers under `/owner/workers`.
2. Attempt adding a third worker; verify friendly modal and DB trigger error (`WORKER_LIMIT_REACHED`).
3. Login as worker; verify `/worker/home` only lists assigned owner properties.
4. Worker creates lease intake with ID + >25s check-in video.
5. Verify lease appears as `pending_approval` on owner property detail.
6. Verify owner cannot approve without viewed checkbox and existing check-in video.
7. Approve lease; verify guest verify fails before approval and succeeds after approval.
8. Send guest AI chat messages; verify entries appear in owner AI Logs section.
9. Verify media previews are served via signed URLs and buckets remain private.

## Demo users (recommended)

Create two Supabase Auth users manually in dashboard:

- owner-demo@example.com
- worker-demo@example.com

Then use `/profile-setup` for owner, and invite link from owner workers page for worker.

## Limitations / notes

- Media recording uses browser `MediaRecorder`; Safari support can vary by codec.
- Guest portal currently relies on active lease checks in server API; no long-lived guest token yet.
- AI adapter returns fallback answer when `OPENAI_API_KEY` is missing.
- For production, add CSRF protections, stronger audit trails, and stronger signed URL authorization checks.
