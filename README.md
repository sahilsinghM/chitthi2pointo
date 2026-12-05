# chitthi2pointo
Goal: Beehiiv-like newsletter platform MVP
MVP scope:
- Auth
- Publications
- Posts
- Subscribers
- Email sending
- Basic analytics

## Architecture (MVP)
### Stack
- Next.js (App Router) + TypeScript
- Postgres + Prisma
- Amazon SES for email delivery
- Queue-based sending for campaign dispatch
- Multi-tenant model (users → publications)

### App folder outline
```
/app
  /(auth)
    /login
    /signup
  /(dashboard)
    /[publicationSlug]
      /overview
      /campaigns
        /new
        /[campaignId]
      /subscribers
      /segments
      /settings
  /api
    /auth
      /login
      /logout
    /publications
    /subscribers
    /segments
    /campaigns
    /send
  /subscribe
    /[publicationSlug]
```

### Core models (Prisma)
See `prisma/schema.prisma` for:
- Users + sessions
- Publications + memberships (multi-tenant)
- Subscribers, tags, segments
- Campaigns + queue-based send jobs

### MVP API routes / server actions
- Auth: login, logout, session refresh
- Publications: CRUD, update sender settings
- Subscribers: import, CRUD, tag management, unsubscribe
- Segments: CRUD and recompute segment members
- Campaigns: CRUD, schedule, publish, send
- Send: enqueue jobs, worker to process jobs, webhook to record SES events

### Background jobs
- Campaign fan-out: create SendJob rows for targeted subscribers
- SendJob processor: pull queued jobs, send via SES, update status
- SES webhook processor: update bounces/complaints/unsubscribes
- Segment recompute: refresh SegmentMember rows from filters
- Subscriber cleanup: mark inactive or dedupe

### Required environment variables
- `DATABASE_URL`
- `NEXTAUTH_SECRET` (or custom auth secret)
- `NEXT_PUBLIC_APP_URL`
- `AWS_REGION` (or `SES_REGION`)
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `SES_CONFIGURATION_SET` (optional)
- `EMAIL_FROM` (for magic link auth, optional)
- `EMAIL_FROM_DEFAULT` (sender default for seed data)
- `SEED_USER_EMAIL` (seed admin email, optional)
- `SEED_USER_PASSWORD` (seed admin password, optional)
- `SEED_PUBLICATION_NAME` (seed publication name, optional)
- `QUEUE_WORKER_INTERVAL_MS`
- `QUEUE_BATCH_SIZE`
- `S3_UPLOAD_BUCKET` (if storing uploads/media)

## MVP test checklist
- [ ] Create a publication (verify slug, sender identity, and membership).
- [ ] Add subscribers (manual add + CSV import + tag assignment).
- [ ] Send test email (enqueue campaign, worker processes batch send).
- [ ] Open + click tracked (tracking pixel and link redirects record events).
- [ ] Unsubscribe works (tokenized link marks subscriber unsubscribed and logs event).

## Local auth
- Seeded credentials are created via `npx prisma db seed`.
- Sign in with `SEED_USER_EMAIL` + `SEED_USER_PASSWORD` (defaults in seed file).

## Deployment (VPS + Postgres + SES sandbox)
### 1) Provision Postgres
- Run Postgres (the deployment uses a Docker container on `127.0.0.1:5433`).
- Set `DATABASE_URL` and run `npx prisma migrate deploy`.
- Seed a starter user + publication (`npx prisma db seed`).

### 2) Configure Amazon SES (sandbox)
- Verify a sender identity (email or domain) in SES. The sender is the publication's `fromEmail`.
- Keep SES in sandbox for initial testing; only verified recipients can receive emails.
- Create IAM credentials with `ses:SendEmail` and set `AWS_REGION` + `AWS_ACCESS_KEY_ID` + `AWS_SECRET_ACCESS_KEY`.
- Request production access before sending to unverified recipients.

### 3) Deploy the Next.js app
- Deploy to the VPS: rsync the repo to `/root/chitthi2pointo`, then build and restart
  `chitthi.service` (see `CLAUDE.md` for the exact commands).
- Set environment variables:
  - `DATABASE_URL`
  - `NEXTAUTH_SECRET`
  - `AUTH_TRUST_HOST=true` (required by Auth.js v5 outside Vercel)
  - `NEXT_PUBLIC_APP_URL`
  - `AWS_REGION`
  - `AWS_ACCESS_KEY_ID`
  - `AWS_SECRET_ACCESS_KEY`
  - `EMAIL_FROM_DEFAULT`
  - `QUEUE_WORKER_INTERVAL_MS`
  - `QUEUE_BATCH_SIZE`
- Build with `NEXT_USE_NATIVE_SWC=1` on a normal Linux server.

### 4) Run the worker process
- Run `npm run worker` as a second service (on the VPS: a `chitthi-worker.service` systemd unit).
- Ensure the worker shares the same `DATABASE_URL` and SES credentials.
