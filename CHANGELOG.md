# Changelog

## 2026-12-06

### Added
- Sources management: `Source` model + migration `0003_add_sources`, `/api/sources`
  CRUD scoped per publication, and `/dashboard/sources` UI.
- API tests (create, validation, credential stripping, duplicate, list scoping,
  delete not-found, auth), `SourceManager` component tests, and a sources e2e smoke test.
- `app/icon.svg` favicon.
- `CLAUDE.md` with build, deploy and email-sending notes.

### Changed
- Campaign/publication/subscriber dynamic routes use Next 15 async `params`.
- Dashboard layout is responsive: header wraps, email hides below `sm`, nav stacks on phones.
- Prisma schema no longer requires the undocumented `DIRECT_URL` (Supabase-only variable).
- `prisma db seed` and `npm run worker` work outside the dev machine (ts-node config moved to `tsconfig.json`).
- WASM/SWC workaround is gated behind `NEXT_USE_NATIVE_SWC`.
- Vercel Git deployments disabled (`vercel.json`); the VPS is the deploy target.

### Fixed
- React 18 does not track `startTransition(async …)`, so the Add-source button was
  never disabled and double-clicks raced the unique constraint; replaced with explicit state.
- Source create/delete now surface errors, guard against stale loads, and avoid the
  empty-state flash.
- URL input length-capped and stripped of credentials; duplicate URLs return 409;
  delete returns 404 when nothing matched; auth failures return 401, operational 500.
- Build blockers: unescaped apostrophe lint error and NextAuth v5 credentials typing.

### Deployed
- First working deployment: systemd `chitthi.service` on `127.0.0.1:3002`, Postgres 17
  in Docker on `127.0.0.1:5433`, migrations applied and seeded. Private by choice.
- Verified login, Sources, Overview, Posts, New post, Subscribers and Settings at
  390px and 1280px with no console errors.

### Known gaps
- SES credentials and a worker service are not configured, so delivery is untested.
- Sources are stored but not fetched; the fetcher needs an SSRF/egress guard first.
