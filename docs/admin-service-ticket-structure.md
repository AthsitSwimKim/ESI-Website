# Admin Service Ticket Product UI — D67 (2026-11-12)

**D75 update:** the owner removed the View example ticket action from the Admin list.
The public intake action remains; the direct Dev-only example route is retained for QA.

**D74 update (2026-11-16):** the owner has approved and implemented the real Ticket backend
and hosted schema. Admin list/detail, public chat, separate internal notes, management,
manual customer access links and revocation now use authenticated PHP APIs. See
[current backend operations](../database/service-ticket-backend.md). The D67 notes below
are historical; the earlier restriction on building the Ticket database has been superseded.

The owner requested Product UI to avoid repeatedly revising a scaffold. D67 replaces the
D66 list/detail scaffold; the earlier instruction **not to build the Ticket database**
still applies. This delivers frontend screens and a data-provider contract in Dev.

## Routes and access

- `/admin-portal-update/service-tickets`: status summaries, filters and ticket list.
- `/admin-portal-update/service-tickets/:ticketId`: details for a supplied ticket record.
- Dev only: `/admin-portal-update/service-tickets/example` is a labelled interactive example,
  using the existing Login and the same detail renderer. Its link appears only in Dev.
- The old `/service-tickets/preview` redirects to the list; no preview button remains.
- Both screens remain children of `AdminAuthLayout`, requiring the existing Login.
- Existing account menu, Audit Log role checks, logout and project editing guards remain.
- Both screens are noindex and excluded from the public sitemap.

## Product behavior

Counts and rows use the same collection. An empty ready collection displays zero counts
and “No tickets yet”; filtered empty results display “No matching tickets” with Clear.
Search matches number, subject and contact fields; status/system/impact filters combine
with AND. URL state survives reload/back/forward. Clear resets applied and unsaved filters.
Records sort newest first, with 25 per page. Desktop uses a contained keyboard-scrollable
table; mobile uses cards. Status cards toggle that filter and reset pagination.

D68 adds an informational impact legend between status cards and filters. Its three blocks
reuse public-form impact options: green for system-use questions, yellow for partially
working, red for unavailable. Labels remain visible, with accessible foreground contrast.
Colour tokens live in `@theme`; the legend wraps/stacks on small screens and supports TH/EN.
D69 adds the number of tickets and record unit inside each block. These totals use the
full workspace collection, including closed tickets, independently of filters/pagination,
matching the status summaries. Empty ready data shows zero; loading/error show an em dash.
Unrecognised impact values are not silently counted in a different impact category.

Details render the record's contact information, issue, attached images, notes, assignee
and activity. Image thumbnails open the existing accessible ImageViewer modal with Escape,
focus restoration and a close button. An unknown record renders a normal not-found state.
Loading/error/retry states are available for a future connected provider. TH/EN labels use
both dictionaries and existing public-form system/impact/contact definitions.

D70 promotes the subject, status, coloured impact, created time and assignee into a summary
card. Section jump links keep management/images/history reachable on narrow screens.
Issue information appears before contacts. Image counts and a read-only site label are
included. List-row navigation carries the list's query/page in route state; the return
helper accepts only list query keys and always returns to the fixed internal list route.

## Dev detail example

The explicit `EXAMPLE-001` example is separate from the live workspace. Every example
identity/event is labelled, its email uses `example.test`, and images reuse the existing
owner-supplied CCTV illustrations. Its provider changes only mounted React state: status,
assignment, internal notes and activity can be tried; reload/reset starts over. The example
notice explains this behavior. Existing dirty-edit protection also covers leaving/reset.
The example does not create live records, change list totals, send emails or call Ticket
APIs. `import.meta.env.DEV` removes its route, link and module/data from production builds.
This is not a fallback writer for real tickets; the real route still requires its own
authorized data provider before it can write.

## Data and write boundary

`src/lib/adminTicketWorkspace.ts` defines the provider: phase, tickets, assignees, optional
retry, and optional authorized update function. The current default is an empty read-only
frontend collection. It does **not** report the state of a connected database. No fabricated
ticket records, customer names, staff names, numbers, history or timestamps enter the live collection.
No Ticket schema, migration, PHP endpoint, API request or persistence has been added.

Without a writer, management is read-only. With an authorized writer, the same screen shows
status, assignee and internal-note controls. It awaits the writer before reporting success;
failure keeps edits and enables retry. Unchanged/saving forms cannot submit. Dirty forms
confirm navigation and protect refresh/closing. The provider must update authoritative
records after success. There is no pretend-save fallback or browser-storage persistence.

The public `/service-ticket` form remains the previously approved Dev review form: no real
submission, ticket creation, email, customer-reply flow or attachment upload is enabled.
Server authorization, durable storage, validation, attachment access, concurrency handling
and notifications belong to future integration work.

## Verification

Normal checks cover typecheck, lint, unit tests, build and the full route audit. The audit
uses existing isolated auth SQL, without Ticket tables. Separate browser QA injects fixture
records/providers only through an ignored harness under `screenshots/admin-ticket-product/`;
this harness is not imported by the application or included in the production build.
It exercises populated/empty views, filtering, pagination, details, image modal, read-only
mode, loading/retry, save success/failure and discard guards, plus TH/EN accessibility and
overflow at 375/768/1024/1440px. Real anonymous routes still require Login. UI auth fixtures
are isolated to browser test contexts and do not change application authentication.

Verified 2026-11-12: typecheck/lint/Prettier, 57 unit tests and production build passed;
TH/EN Product UI browser flows passed at all four widths. The final full audit passed
26 routes × 4 widths with no axe violations. QA records are absent from `dist`.

D70 verified 2026-11-13: 59 tests/build/typecheck/lint, TH/EN detail flows at
375/768/1024/1280/1440px, no Ticket API writes, preserved list query/page, and no example
module or `EXAMPLE-001` data in `dist`. The full audit passes 27 routes × 4 widths.
