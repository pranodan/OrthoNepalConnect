# OrthoNepal Connect — implementation status

## Classification
The original browser-local demo is retained. A separate, persisted OnSpace Cloud workspace is added. This is **not certification of the complete master specification or production readiness**. Cloud schema/functions were applied, but browser/build/load/security/end-to-end tests have not been run in this editor.

## Repository and integration assessment
- Existing React/Vite/TypeScript/Tailwind frontend retained; no local participant/demo data replaced.
- Package manifest read access was denied; no read-only package, lockfile, tsconfig, shadcn or public file was modified.
- Inspected public BuffetQR main tree, README, Supabase migrations, token/registration/scanner/redemption/IndexedDB/sync modules. It uses React 19/TanStack Start/Supabase/Vercel. Some large web responses were truncated; no complete audit is claimed.
- No remote repository write permissions, deployed BuffetQR API or database credentials were available. A public source URL is not live data connectivity.
- Added explicit event-scoped snapshot import preserving 32-hex printed tokens and D1/D2/dinner eligibility/already-redeemed state. Existing BuffetQR remains untouched. See docs/BUFFETQR_INTEGRATION.md.

## Architecture and data flow
Authenticated staff → AuthProvider/React Query → `connect-api` edge gateway → verified user ID + scoped action → service-only transactional PostgreSQL functions → RLS-protected tables.
Participant QR fragment → one-time resolution body → hashed credential → short-lived scoped session in sessionStorage → server validation on every profile/quiz/game request.
Live controls/attempts → row locks + server clock → latest answer → separate distribution/release → single-award score ledger → sanitized snapshots.
Scanner → camera/manual token → locked online check-in, or designated-device IndexedDB queue → explicit sync → visible conflict.
Public event schedule → sanitized local cache + built static shell/service worker → offline read-only agenda.
BuffetQR snapshot → validated preview → `(event_id, legacy_id)` mapping + token hash + entitlements/imported check-ins. No cross-service writes or automatic sync.

## Applied ordered migrations
- [x] 0001_connect_schema: event/member/participant/credential/session/schedule/question/key/live/attempt/score/meal/entitlement/check-in/sponsor/game/audit/idempotency/rate-limit tables, RLS/default-deny grants, crypto helpers.
- [x] 0002_connect_core: scoped event setup, staff grants, registration, secure QR lifecycle, transactional append/update/skip/BuffetQR imports, schedule and credential exchange.
- [x] 0003_connect_quiz: deadline checks, snapshots, authoring, attempts, lifeline, pause/resume/reopen/void, completion and ledger.
- [x] 0004_connect_operations: hospitality scanning/entitlements/manual override, two-player game validation, sponsor metadata and audit reads.
- [x] 0005_connect_gateway: service-only dispatch, transaction retry locking and encrypted idempotency receipts.
- [x] 0006_function_scope_hardening: resolve PL/pgSQL row-variable/table-alias collisions additively before operational use.
No destructive migration or external BuffetQR database change was made. Forward/rollback guidance is in docs/DEPLOYMENT.md.

## Implemented UI and workflows
- [x] Separate Cloud workspace with verified email OTP + password auth and protected routes; local demo remains labeled and separate.
- [x] Authorized event directory, draft creation, publication/archive, access dates, announcement, module toggles, role grants, schedule creation.
- [x] Staff registration/search, private server QR issue/download/print, reasoned reissue/revoke/suspend, file preview and transactional imports.
- [x] Attendee landing/profile, credential exchange without retaining raw token in URL, module navigation and distinct access errors.
- [x] Server-validated editable quiz responses, 2-second polling, guarded lifeline sequence, separate reveal, one-point ledger and privacy-safe leaderboard.
- [x] Sanitized public big screen with last-scene retention and fullscreen.
- [x] HTTPS camera/manual hospitality scan, server duplicate/eligibility checks, designated offline device, durable queue, explicit sync/conflicts, audited admin entitlement/manual override.
- [x] Original two-player Tic-Tac-Toe with persistent rooms/turn validation/move idempotency, reconnect snapshots, rematch, and no quiz-score coupling.
- [x] Persistent text sponsor metadata/tier/pause updates, informational-only labeled partners, zero-space empty placements and ad-free protected scenes.
- [x] Build-time PWA manifest/icon/worker, optional install prompt, explicit updates, static caching and public offline schedule.
- [x] Durable event audit viewer/export and operator/deployment/integration notes.

## Verification actually performed
- Schema discovery before changes: only user_profiles existed.
- Additive schema/functions executed successfully by database tool.
- Database queries confirmed Connect table RLS and denied anon/authenticated direct access to the gateway RPC and answer-key SELECT.
- Additional database guard assertions are recorded during this session; they are NOT concurrency or end-to-end verification.
- Added Node runner tests for demo rules and actual BuffetQR adapter; added rollback-only SQL integration fixture suite requiring a verified test account. Test files were not executed here.
- No terminal/build runner is available: TypeScript, Vite build, lint, Node tests, SQL fixture tests, two-browser flow, install/offline, camera and load tests remain unrun.

## Remaining master-spec work / limits
- [ ] Genuine live BuffetQR API bridge and scan-generation reconciliation; live data credentials/service setup and owner-approved authority policy.
- [ ] Full organization/platform-owner/ad-manager governance, action-grant catalog, multi-role membership, role removal, audited support access.
- [ ] Question editing/rounds/media, privileged current-key reads, score auditor adjustments, exhaustive lifecycle/clock concurrency verification, scheduled closure/outbox delivery.
- [ ] Paired/revocable remote display credentials and operator-controlled scene persistence.
- [ ] Sponsor uploads/approvals, Platinum video fallback, weighted rotation/frequency caps and aggregate delivery analytics.
- [ ] Other game adapters, public/random matchmaking, ready/countdown/grace clocks, separate game leaderboard and comprehensive two-client tests.
- [ ] Complete setup wizard, event clone, import rollback, advanced duplicate resolution, registration inactivity beyond QR view, configurable brand/retention policy.
- [ ] Full report pagination above current 1,000-row/100-audit/100-leaderboard limits, retention cleanup and export/restore rehearsals.
- [ ] HttpOnly cookie sessions (current implementation uses supported browser bearer auth and custom scoped participant header), penetration/CSRF/XSS/load/accessibility audits, automated CI and verified self-hosted backend deployment.

## Risk register
| Risk | Treatment / remaining requirement |
|---|---|
| Legacy credentials/data | Snapshot mappings preserve tokens; do not dual-run meal authorities. Later legacy resets/revocations are not synchronized. |
| Answer secrecy | Restricted table and explicit release-only public fields; database grant checks passed, network/browser adversarial tests still required. |
| Timing/fairness | Server deadline and row lock; polling/latency affects presentation and tiebreaks. No offline live-quiz fairness claim. |
| Offline duplicates | One operational designated device + durable queue; untrusted device IDs or separate legacy scanners can still conflict. |
| Tenant isolation | Verified actor and scoped service functions + default-deny table grants; integration/tampering tests pending. |
| Portability | Static frontend portable; Cloud backend uses Supabase-compatible RPC/Edge APIs. No conventional Node/Python runtime or backend switch is claimed. |
| Data privacy | Tokens hashed; encrypted retry receipts; public-only schedule cache. Protect operator devices, browser storage and backup files. |
