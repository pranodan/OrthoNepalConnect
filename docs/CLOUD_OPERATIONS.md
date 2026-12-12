# Cloud operator guide

## First use
Open **Secure Cloud workspace** from the demo header, or `/cloud`. Create an account with email + password, request a four-digit email code and verify it. Sign in with email/password thereafter. No Google/Apple OAuth is enabled. Auth passwords require at least six characters per the current backend configuration; use stronger passwords operationally.

Create a draft event. The creator owns that event, never the whole platform. Events and all operational records are distinct from demo localStorage. Configure access dates, modules, announcement and optional BuffetQR deployment URL. Publish to enable QR exchange and attendee participation. Archiving or an expired access window denies participant sessions. Newly issued QR expiration follows the event closing time at issuance; extending event access does not automatically extend older credentials.

## Team
Staff first register verified accounts. Event admin grants registration, quiz author, quiz operator, hospitality, display, score auditor or admin role to a verified email. One scoped role per staff/event in this milestone. Replacing roles is audited. Display staff may open the sanitized public display; score-auditor adjustment workflows and member removal are not yet implemented. Owners remain administrators independently of membership grants.

## Registration
Search first; minimum full name, optional institution and privacy-safe public display name. Distinct people with the same name need an explicit reason. Server generates a 256-bit QR and stores its hash. Download SVG or print. Credentials are deliberately not retrievable later; reissue invalidates all previous QRs and existing participant sessions. Credential views clear after two minutes. Avoid including tokens in emails/chat logs or analytics.

CSV append/update/skip previews validate file rows; name matching is exact case-insensitive and only within the event. Commit is transactional. An ordinary CSV import needs separate QR issuance; the BuffetQR mode preserves existing 128-bit badges and maps legacy IDs. There is no destructive full replacement or rollback button. Do not use name matching as clinical/professional identity verification.

## Quiz
Author a question with four non-empty options, correct option, explanation and 5–300-second duration. Keys live in a separate service-only table. Operators see a sanitized bank, not answer keys. Open an unused question. One incomplete question is allowed per event. Participants exchange their QR for an eight-hour session; answer changes are upserts. The server checks deadline and state under a row lock. Client score, correctness and timestamps are ignored.

Lifeline: record verbal request with team → confirm and restart poll (5–300 seconds) → latest answers remain editable → close (deadline automatically forbids later answers) → reveal distribution → separately release answer → complete. Points are awarded once on completion, never for a separate poll. Pause/resume retain server-controlled remaining time; reconnecting never stops timing. Reopen requires an unreleased question plus reason; void requires a reason and an incomplete question. A completed/void question cannot be reused in this milestone; author a new one.

Deadline state is materialized at the next server request/snapshot; responses are rejected at the deadline even if no browser is polling. There is no cron/background scheduler or WebSocket service. Polling uses two-second snapshots; display transitions may lag. The client's countdown is approximate (network delay affects it), while acceptance is server-authoritative. Ties use cumulative elapsed time on correctly answered questions, then earliest final-score achievement, then shared rank. Games never affect quiz points.

## Hospitality
D1, D2 and dinner sessions are created with each event. Normal scan resolves an active credential and session entitlement; online duplicates are rejected under a locked meal row. Camera permissions require HTTPS; paste a QR link or token as fallback. Admin may explicitly set entitlement or manually override with a reason. Existing accepted records are preserved.

Only an admin-designated device may queue offline scans. This is an operational device identifier, not a tamper-resistant hardware identity. Queues persist in IndexedDB across refresh/restart. An offline label is not server acceptance: disconnected systems cannot guarantee global duplicate prevention. Reconnect, sign in and select **Sync queued scans**. Successful entries are removed from the queue; conflicts remain visible and can be retried after operator review. There is no background-sync promise or automatic conflict deletion. Storage errors explicitly block offline admission. Do not clear browser data or sign out while an unreconciled queue remains.

## Games / sponsors / display
Two valid participants can create/join an eight-character Tic-Tac-Toe room. Third-player joins, wrong turns, occupied cells, duplicate/stale moves are guarded on the server. Refresh restores matches; disconnect does not automatically award a win. Results remain in the room's durable completed state. Rematch creates a new room. No public matchmaking or other games are enabled in Cloud yet.

Sponsors are labeled text partners on informational pages only. Gold and Platinum are configurable/audited; every quiz/display scene is ad-free. No empty sponsor container is rendered. Creative uploads, approvals, weighted serving/frequency caps and delivery analytics remain pending.

The public event display receives sanitized event snapshots and never unreleased answers or attendee contacts. Choose welcome, question, schedule or leaderboard and enter fullscreen. Last scene stays visible on network errors. Pairing, remote scene control and scoped revocable display credentials remain pending; use the public URL only where public event information is intended.

## Installation / offline
Publish over HTTPS. Chromium offers install; iPhone uses Safari → Share → Add to Home Screen. The build emits a manifest, PNG icon and versioned service worker without modifying read-only public files. Static shell/assets are cached; APIs, credentials, profiles and live answers are not cached by the worker. Only public event metadata/schedule are saved locally for offline reading. New app versions wait for explicit update acceptance. Avoid updating during active quiz/meal operations.
