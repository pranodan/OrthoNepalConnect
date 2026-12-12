# OrthoNepal Connect

OrthoNepal — by Dr PP. Responsive conference operations with a preserved local demo and a separate **OnSpace Cloud workspace**.

## Start
- `/` — clearly labeled browser-local demo, retained without uploading/replacing existing records.
- `/cloud` — authenticated organizer/staff workspace; create an email account, verify the four-digit code and set a password.
- `/cloud/events/:eventId` — event setup, registration, quiz/lifeline, hospitality, sponsor metadata and audit activity.
- `/event/:eventId` — public schedule and secure attendee credential exchange.
- `/event/:eventId/display` — sanitized public conference display.

The Cloud implementation includes service-only scoped SQL APIs, hashed QR credentials, revocation/session checks, server-deadline quiz answers, distinct lifeline distribution/answer release, single-award scores, persistent meal check-ins, a durable offline scanner queue and original two-player Tic-Tac-Toe rooms. Static PWA assets are emitted during the build; public schedules work offline after a successful online visit. No offline quiz submissions are accepted.

## BuffetQR
Inspected https://github.com/pranodan/buffetqr. Its Supabase/TanStack deployment and printed 32-hex badges remain untouched. Connect adds an explicit event-scoped CSV snapshot adapter preserving token hashes, participant IDs and D1/D2/dinner eligibility/already-redeemed state, plus an optional link to the existing deployment. **This is not a live database/API connection**; public source access alone provides no deployed service credentials. Do not run independent meal authorities concurrently. Read docs/BUFFETQR_INTEGRATION.md before cutover. Use OnSpace's GitHub toolbar for repository source-control connection.

## Development and verification
Use Node 20+ in a writable export/checkout. Existing package/lock/config files are retained. Imports may be resolved automatically by OnSpace. Run `npx vite --host 0.0.0.0 --port 8080`, `npx tsc --noEmit -p tsconfig.app.json`, `npx vite build`, `node --test tests/*.test.mjs` and the configured lint command. The SQL integration suite requires a verified staging test user and is rollback-only; see docs/DEPLOYMENT.md.

**No terminal/build runner is available in this editor. These commands, browser tests, installation tests, load tests and the functional SQL fixture suite were not run.** Database schema/function execution and direct-access grant/RLS assertions were performed; they are not full security or production-readiness verification.

## Source map
- `src/pages/Cloud*`, `EventLanding` — persisted staff/public routes; existing demo pages remain separate.
- `src/components/forms` and `features` — validated task workflows, access/error/connection states and camera/QR UI.
- `src/stores/AuthContext`, `src/lib/auth.ts`, `api.ts` — one PKCE Supabase client, email authentication and typed gateway invocation.
- `src/hooks/useCloudData`, `useEventSnapshot`, `useOnline` — React Query polling, mutations and connectivity.
- `src/lib/buffetCompatibility`, `offlineQueue` — legacy mapping and persistent designated-device scan queue.
- `supabase/migrations/0001–0006` — additive schema/service APIs and grants; no existing user/BuffetQR data deleted.
- `supabase/functions/connect-api` — CORS/public dispatch, staff JWT verification, rate limits and structured errors.
- `pwa.plugin.ts`, `src/lib/pwa.ts` — build-emitted manifest/icon/worker and explicit safe-update notification.
- `tests` — demo/legacy adapter Node tests and rollback-only SQL integration fixtures.

## Documentation
- IMPLEMENTATION_STATUS.md — implemented milestones, actual verification and remaining master-spec scope.
- docs/CLOUD_OPERATIONS.md — registration, quiz/lifeline, hospitality, games, sponsors, display and offline operator guide.
- docs/BUFFETQR_INTEGRATION.md — inspected contracts, snapshot steps and limitations.
- docs/DEPLOYMENT.md — environment, portable frontend deployment, migration/backup/restore and test guide.

## Safety and limitations
Do not claim full production readiness. Full platform/organization governance, score adjustments, remote display pairing, ad creatives/rotation/analytics, other network games, live BuffetQR bridge, retention automation and exhaustive accessibility/concurrency/security tests remain pending. No stage-team scoring is performed. Service-only answer keys are not supplied to attendee/display snapshots before release. Public schedule is cached, not private profiles/answers; protect staff browsers and offline queue storage. QR retry receipts are encrypted at rest with a service-only key. Use only designated offline scanners and reconcile every conflict explicitly.

The frontend is static-hostable with HTTPS and SPA fallback. The implemented backend is OnSpace Cloud/Supabase-compatible PostgreSQL RPC and Deno Edge code, not a conventional Node/Python server. This project does not switch to BuffetQR's separate Supabase backend. Existing demo records remain in `orthonepal-demo-v1`; server records never use that key. No destructive reset or migration command is provided.
