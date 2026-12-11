# Customer Service Ticket UI — D72 / D73 (2026-11-16)

**D74 update:** the owner has now approved the PHP backend and hosted Ticket schema.
The customer routes use real, scoped sessions and APIs; Dev-only examples remain separate.
Email delivery is deferred, with Admin-issued one-use links available in the meantime.
See [current backend operations](../database/service-ticket-backend.md). The D72/D73
implementation notes below describe the original UI and its isolated example behavior.

The live workspace now polls while visible and preserves drafts read-only when access
expires. Admin public replies use the same chat UI with staff-side alignment, independent
command identities and bounded same-account/Ticket RAM draft recovery after Login.
Real Product tests use `npm run test:tickets:ui` with an isolated local PHP/SQL/Vite copy;
they never seed Hosting or send email. See the current backend operations document above.

The owner requested the customer tracking/status/reply screens first. This change builds
frontend UI and a clearly labelled Dev example. It does not approve or implement the D71
database design, ticket intake, customer authentication, email delivery or file storage.

## Routes and data boundary

- `/service-ticket/track`: opens a safe access-required screen.
- `/service-ticket/track/:ticketRef`: same screen without an authorized data provider.
  A number is never treated as proof of access. A supplied record with a different
  reference is not rendered.
- Dev only: `/service-ticket/track/example` opens a public example without Admin Login.
  The Dev form at `/service-ticket` links to it. The example route, data and link are
  removed from the production build.
- All customer screens are noindex/nofollow and excluded from the public sitemap.

`CustomerTicketWorkspaceContext` defaults to access_required. Future integration must
provide an already-authorized customer DTO plus an optional reply capability. The public
DTO has the original report, contact snapshot, public activity time, initial images and
customer/team messages only. It has no staff IDs, assignee, internal notes, audit events,
lock_version, storage keys or credentials. The example uses its own public data source,
not an Admin ticket. This UI boundary does not replace future server authorization and
whitelist serializers for messages, thumbnails, downloads and other customer endpoints.

The page supports loading/error/retry, unavailable-reference, expired-access and read-only
states. There is no pretend token verification, account creation, ticket-number lookup,
resend-email request or customer-session API. Access-link policies remain the D71 draft.

## UI behavior

The customer workspace has ESI branding, TH/EN controls and support contact links from
company data. There is no Admin account menu or corporate visitor-counter layout. Current
status and an explanatory message lead the page, followed by the conversation and reply
composer. A sidebar contains dates, system, coloured impact and the contact snapshot.
The original report and images stay available below the conversation. No invented SLA,
progress percentage or automatic team response is shown.

D73 changes the conversation to a Messenger-style chat: incoming white bubbles align
left; customer ESI-blue bubbles align right, with sender and timestamp outside each bubble.
The message history scrolls within a 360px phone / 420px larger-screen viewport. It follows
new replies while the reader is at the bottom, preserves their position when reading older
incoming messages, and offers a Latest messages button. Sending an own reply returns to
the latest message. Loaded message images keep the bottom anchored when following.

The compact composer stays below that viewport. It has an image button, removable preview
thumbnails, an expanding one-line textarea (up to 144px), and a round send button with
accessible labels and hover/pressed states. On a mouse/keyboard device, Enter sends and
Shift+Enter adds a line. Touch Enter adds a line; the send button submits. IME composition
does not send a message. The UI does not claim real-time transport, presence, typing or
read receipts.

Replies accept up to 5,000 characters and/or images. JPG/PNG/WebP selection reuses the
existing five-image/5 MB-per-image validation. Blank text without images cannot submit.
Sending locks inputs and guards double submission. The provider must update the canonical
record and return the added message ID before the composer clears its draft; focus then
returns to the composer without scrolling the page. Failures preserve text and selected files. Switching language keeps
the draft. Navigation/refresh protect unsent text/images. Message bodies and filenames
render as text, not HTML.

Closed tickets are read-only in this UI proposal. If a ticket closes while a draft exists,
the draft stays visible and read-only; reopening the Dev example restores editing without
discarding it. Submitted and initial images use the existing ImageViewer modal with Escape
and focus restoration.

## Dev example and local images

EXAMPLE-001 starts with the labelled customer's original report and a team reply requesting more information. Trying a reply
adds a customer message in mounted React state only. Waiting_customer becomes in_progress;
other open statuses remain unchanged. The example toolbar can select the four states and
reset the page. Reload or leaving the route discards all example replies and images.

Selected-image preview URLs belong to the composer. The example provider creates separate
URLs for accepted message images before the composer clears its previews. Message URLs
remain valid until the example unmounts, then are revoked. No files are uploaded or saved.
The shared image hook gains clear() and uses local counter IDs instead of crypto.randomUUID,
so valid attachment selection also works over the owner's HTTP LAN preview. These IDs are
UI keys, not credentials or database identifiers.

## Verification

Chrome browser QA over LAN covers TH/EN at 375/768/1024/1280/1440px: public status/thread,
text and image-only replies, duplicate-submit guard, image decoding/modal/focus/URL cleanup,
language/draft preservation, closed/reopened drafts, failure/retry and access/data states,
axe WCAG and overflow. It asserts no API requests from the customer example, including no
Admin session reads or ticket/email writes. A QA fixture additionally supplies extra private
fields and verifies that the customer screen does not render them.

Normal checks cover typecheck, lint, 59 existing unit tests, build and a clean full audit
of 30 routes × 4 widths. Audit uses its existing isolated auth database, with no Service
Ticket schema. Production output is checked for absence of the example module/EXAMPLE-001.
An additional reset check confirms beforeunload cancellation preserves the draft/images,
and a clean reset removes example replies/images and restores the initial status.
No server/PHP/database files or production deployment are changed by D72.

Screenshots and one-off browser checks are under `screenshots/customer-ticket/` and
`screenshots/verify-customer-ticket.mjs` (ignored QA artifacts).
D73 additionally checks chat alignment, bounded scrolling, incoming-message scroll behavior,
Latest messages, textarea growth/reset, desktop/touch Enter, Shift+Enter, IME, and composer
focus with an ignored memory-only fixture in `screenshots/verify-customer-chat.mjs`.
