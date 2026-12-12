# BuffetQR integration and compatibility report

## Inspected source
Public repository: https://github.com/pranodan/buffetqr, main tree commit `bb0426bc92d699957fd0288a45b23b38d3897558` (inspection in this session).
Inspected README, repository tree, initial SQL migration, dinner migration, AuthContext, IndexedDB store, sync pipeline, token generator, QR renderer, CSV utilities, redemption service and scanner route. Some large files were truncated by the web tool; this was not a full security audit or execution of BuffetQR.

Current runtime: React 19, TanStack Start/Router, Supabase Auth/PostgreSQL, Vercel Nitro. Historic Base44 files remain but the README identifies them as inactive. Connect remains React 18/Vite/OnSpace Cloud; neither framework nor backend is switched. Access to public source does not connect GitHub write permissions or authenticate to the deployed BuffetQR database. Use OnSpace's GitHub toolbar for source-control connection; it does not perform application-data integration.

## Verified contracts from source
- `participants.participant_id`: opaque text IDs (e.g. SP-prefixed registration IDs).
- Printed `qr_token`: **32 lowercase hexadecimal characters, 128 random bits**, generated with browser crypto. It is stored raw in BuffetQR; Connect stores only the SHA-256 hash of imported credentials.
- `token_status`: ACTIVE / REVOKED.
- Separate `day1`, `day2`, `dinner` eligibility, redemption flags, timestamps and scan-generation/reset fields.
- Redemption uniqueness is participant + session; transaction IDs support retry safety.
- IndexedDB `buffet_access_supabase_db`, version 2; participants, redemptions, audits, tokens, outbox, meta and staff.
- Sync preserves pending changes and scan generations. Existing reserve-pass assignment and manual day switching stay inside BuffetQR.
- Roles: admin, registration, buffet. Supabase staff records are assigned to registered emails.

## Implemented least-risk integration
**An explicit event-scoped snapshot adapter, not a shared database or live API bridge.**
1. Leave BuffetQR running unchanged and retain existing printed badges.
2. In Connect's Cloud registration desk, choose `BuffetQR snapshot` import mode.
3. Upload a secure CSV from the operational participant store with participant_id, full_name and qr_token. Include optional category, institution, token_status, day1/day2/dinner eligible and redeemed columns. A regular public/report export may omit tokens; such an export cannot preserve QR compatibility.
4. Preview validation, ID/token duplicates and records. Each batch is 1–500 rows, maximum 1 MB; the API caps request bodies at 700 KB.
5. Connect maps `(event_id, legacy_id)` explicitly, hashes the unchanged token, copies entitlements and imports already-redeemed sessions as durable check-ins. Existing mapped IDs are skipped rather than silently overwritten. Names are never cross-event merged.
6. Imported printed tokens work in Connect's hospitality scanner and in the event landing token field. A raw legacy QR is NOT a browser URL and does not automatically launch the attendee page; use the event URL and paste/scan the original token.
7. Configure the existing HTTPS BuffetQR deployment URL in event setup to open the original service from hospitality.

Ordinary CSV imports do not create retrievable plaintext QR tokens; issue a credential through Manage. Connect reissue/revocation changes only Connect. It does not revoke the corresponding credential in BuffetQR.

## Cutover and synchronization safety
**Do not run disconnected meal authorities simultaneously.** A snapshot is not live synchronization: later BuffetQR revocations, reserve-token assignments, manual resets, redemptions and new walk-ins do not propagate. Existing scan-generation history, unassigned reserve passes, legacy audit history and original redemption timestamps are not migrated. Imported accepted records retain a reason identifying their source and a Connect import timestamp.

For a controlled event cutover: export a backup; stop legacy meal scanning; capture a final consistent snapshot; validate row counts/eligibility/already-redeemed counts and representative badges in a staging event; then select one authoritative scanner system. Keep BuffetQR as the rollback source. Do not reprint badges unless a deliberate credential reissue is approved. Do not reset or delete the legacy database.

A genuine live bridge requires a deployed, authenticated API/edge function in BuffetQR, an event mapping protocol and server-side credentials. The public repository alone provides none of these. No credentials were requested or invented in this implementation. A bridge should call BuffetQR as the sole meal source of truth, preserve scan generations and offline reconciliation, and be tested before dual operation. This remains pending owner configuration and implementation.

## Tests
`tests/buffetCompatibility.test.mjs` tests the actual adapter's token format, mapping, eligibility defaults, repeated identifiers and Connect URL parsing. `tests/connect.integration.sql` exercises event-scoped credentials, quiz/lifeline/scoring, hospitality, game-player limits and revocation using rollback-only fixtures and a verified test account. These test files were created, not executed here. No compatibility/load/security certification is claimed.
