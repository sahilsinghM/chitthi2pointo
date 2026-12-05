# CLAUDE.md

## What this is

A self-hosted, Beehiiv-like newsletter platform MVP: auth, publications, posts,
subscribers, queue-based email sending and basic analytics. A `Source` module
(feed URLs) exists but nothing fetches them yet — it is not part of the MVP
scope in `README.md`.

## Commands

- `npm run dev` — dev server on :3000
- `npm run test:unit` — vitest (API, component, unit)
- `npm run test:e2e` — Playwright; needs a running server + seeded DB (`PW_WEBSERVER=1`)
- `npm run build` — production build (uses the WASM workaround on this dev machine)
- `npm run worker` — send-queue processor; required for actual delivery
- `npx prisma migrate deploy` — apply migrations

## Local build gotcha

`scripts/force-wasm.js` + `useWasmBinary` work around SIGBUS on native SWC on the
dev machine. On a normal Linux server build with `NEXT_USE_NATIVE_SWC=1 npx next build`
so the native binary is used.

## Deployment (VPS)

Target is the shared VPS (`ssh vps`, root@178.104.65.133), **not Vercel**.
Vercel Git deploys are disabled by `vercel.json` (`git.deploymentEnabled: false`).

- App: `/root/chitthi2pointo`, systemd `chitthi.service`, `next start` on
  `127.0.0.1:3002` (3000/3001 belong to compound). Log: `/root/chitthi2pointo/app.log`
- DB: Docker container `chitthi-db` (`postgres:17-alpine`) on `127.0.0.1:5433`,
  database/user `chitthi`
- Env: `/root/chitthi2pointo/.env` (never committed). Must include
  `AUTH_TRUST_HOST="true"` — Auth.js v5 rejects otherwise.

Redeploy:

```sh
rsync -az --delete --exclude .git --exclude node_modules --exclude .next \
  --exclude .env --exclude '.qa*' --exclude tests ./ root@vps:/root/chitthi2pointo/
ssh vps 'cd /root/chitthi2pointo && npx prisma migrate deploy \
  && NEXT_USE_NATIVE_SWC=1 npx next build \
  && systemctl restart chitthi.service'
```

The app is deliberately **not publicly exposed** (no nginx vhost/cert). Verify via
`ssh -N -L 3002:127.0.0.1:3002 vps` and a browser at `http://127.0.0.1:3002`.

## Email sending

`lib/email.ts` uses SES via the SDK default credential chain, so the env names are
`AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` (not `SES_*`). The sender
(`publication.fromEmail`) must be a verified SES identity, and new accounts are
sandboxed to verified recipients until production access is granted. Sending also
needs `chitthi-worker.service` (not yet created).

## Conventions

- Multi-tenant: every API route scopes by `requirePublication(user.id)`; never trust an id from the body.
- New features need a test that fails if the logic breaks; API tests mock `lib/auth` and `lib/prisma`.
- Before calling UI work done, check it at 390px and 1280px in every state (empty, loading, populated, error).
