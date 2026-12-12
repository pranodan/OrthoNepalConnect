# Setup, deployment, backup and verification

## Environment
Frontend: React 18/Vite/Tailwind/TypeScript. OnSpace Cloud is enabled and ready. `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are provided automatically; never replace them with BuffetQR's separate backend or a service key. The edge function uses preconfigured SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY. No third-party keys or AI provider are needed.

Additional library imports: @supabase/supabase-js, @tanstack/react-query, @zxing/browser, qrcode.react, papaparse, plus existing React Router, forms/zod, sonner and lucide libraries. The platform resolves imports; package/lockfiles are read-only here. Do not add Vitest: previous dependency metadata resolution failed. Node's built-in test runner and existing TypeScript compiler are used instead.

## OnSpace
Migrations 0001–0006 were applied in this session. Deploy `supabase/functions/connect-api/index.ts` with JWT verification disabled at the gateway because public snapshot/QR endpoints exist; it verifies staff JWTs internally. Every operational RPC is service-role-only; do not grant browser roles RPC/table privileges to bypass an error. Configure Auth redirect URLs for the published domain if needed. No OAuth providers are requested/enabled.

Publish over HTTPS for camera and installation. The Vite build emits manifest.webmanifest, sw.js and the bundled generated icon using pwa.plugin.ts; no read-only public asset files are changed. Configure static hosting SPA fallback and serve sw.js with revalidation/no-cache. On nginx use `try_files $uri $uri/ /index.html;`. Do not cache API responses, tokens, personalized profiles or auth responses in a CDN.

## Local frontend / compatible backend checkout
Use Node 20+, install dependencies in a writable exported checkout, then `npx vite --host 0.0.0.0 --port 8080`. Use public environment variables for the intended backend. Run ordered SQL migrations only on a staging/empty compatible database after checking extension/function availability. The user_profiles table, Auth email OTP/password configuration and profile sync triggers are prerequisites supplied by OnSpace Cloud. Migration files do not recreate auth.users or overwrite user_profiles.

The frontend can be self-hosted as static dist assets. SQL and Deno Edge source are included, but a conventional server/container backend, cookie-session implementation and full self-hosting rehearsal are not delivered. This workspace cannot switch its backend or run a Node/Python server. BuffetQR retains its own TanStack/Supabase/Vercel deployment.

## Verification commands (not executed here)
```
npx tsc --noEmit -p tsconfig.app.json
npx vite build
node --test tests/*.test.mjs
# Run existing configured lint command.
psql "$STAGING_DATABASE_URL" -v actor='VERIFIED-TEST-ACCOUNT-UUID' -f tests/connect.integration.sql
```
The SQL suite uses a previously verified TEST user_profiles ID and rollback-only fixtures. Run it as a staging database administrator/service context; it checks functional SQL contracts, not the HTTP gateway or browser. Never substitute a production operator's account or disable RLS.

Required browser rehearsals: signup → verify → create/publish event → registration → QR exchange in independent attendee browser → live answer changes → lifeline confirm → close/distribution/release/complete → leaderboard → eligible/duplicate meal scans → offline restart/sync/conflict → two-browser game → revocation denial. Inspect participant/display network payloads before release; no correct/explanation field may exist. Test wrong-event IDs and revoked staff/session grants. Test installation/update/cache behavior on published HTTPS Android/iOS, keyboard accessibility, camera denial and reduced motion. Load-test response arrivals exactly at deadline before any real competition.

## Backup/restore and rollback
Before production migration/cutover: export all event operational tables, encrypted retry receipts and the service-only connect_secrets row in a protected backup. That key is required to decrypt retry receipts; never expose it to clients or source control. Also export Auth/profile associations through appropriate backend administration. Browser demo localStorage and scanner IndexedDB are NOT a full backend backup.

Use Cloud → Data to inspect/export records; complex SQL/automatic backups/rollback are not provided by the dashboard. A portable database deployment may use pg_dump/pg_restore under a DBA, with restore rehearsals and tenant/credential-count checks in staging. Secure encrypted backups and test access denial before restoring production traffic. Retention jobs are not implemented; configure operational retention separately before deployment.

All migrations are additive. Safe application rollback means stop Cloud operational writes, restore the previous compatible frontend and keep the new tables/functions for audit preservation. Never drop tables or run destructive down migrations. Data written after deployment cannot be safely erased by reverting code. Keep legacy BuffetQR untouched and choose one meal authority before cutover. Later cleanup requires separately approved backup and migration procedures.

## Known limitations
See IMPLEMENTATION_STATUS.md and docs/CLOUD_OPERATIONS.md. This delivery is not declared production-ready; compilation/browser/end-to-end/security/load tests are unverified. Optional future live BuffetQR credentials must be entered through secure server-side secret configuration, never VITE_* or conversation text.
