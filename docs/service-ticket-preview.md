# Service Ticket form preview — D64 (2026-11-12)

**D75 update:** the owner removed the customer tracking example button from the intake
screen. The form now exposes the actual request flow only; the direct Dev-only example
route remains available for QA. Email work remains deferred.

**D74 update (2026-11-16):** real PHP/SQL intake is now implemented and the seven hosted
Ticket tables are installed. Submit after review sends the original images, keeps an
idempotent request key on retries, and shows the saved reference only after server success.
Email is explicitly disabled for now. See
[current backend operations](../database/service-ticket-backend.md). The notes below are
the historical D64/D65 preview, superseded by D74 for live submission behavior.

The owner selected **form UI in Dev for review first**. The Contact banner links to
`/service-ticket` through React Router. This is a public form preview, not a working
ticket intake system. No PHP endpoint, database schema, SMTP connection or Hosting
configuration is added by this change.

D66 adds a separate authenticated Admin list/detail scaffold without connecting this
public form to ticket intake. See `admin-service-ticket-structure.md`.

## Current behavior

- Contact name, company, email and phone are required; site/location is optional.
- System choices derive from `src/data/services.ts`, with an Other / not sure option.
- Impact, subject and description are required. Browser validation handles empty fields
  and email syntax; input limits support reviewing a realistic form layout.
- Review details shows the entered information and lets the user return to edit it.
- D65 adds optional JPG/PNG/WebP attachments: up to 5 images, 5 MB per image, with
  thumbnails, filenames and removal. The same images appear on review and remain when
  editing. Selection is validated before applying the batch, including image decoding.
  Images are kept as original File objects and local blob URLs; no upload occurs.
  Removing an image or leaving the page revokes the owned URLs. Reloading starts empty.
- Submit request stays disabled. The preview notice explains that data is not sent,
  saved or emailed. There is no fake success message or generated ticket number.
- Form state exists only in React memory. It is not saved to localStorage, cookies,
  files or a database and is cleared by a reload or leaving the page.
- TH/EN labels and draft copy live in the dictionaries; field configuration lives in
  `src/data/serviceTicket.ts`. ESI contact details come from the existing company data.
- The preview page is `noindex, nofollow` and is not added to the public sitemap.

## Next work after owner review

D72 adds a separate [customer tracking/reply UI](customer-service-ticket-preview.md), with
a labelled Dev-only example linked from this form. It does not enable this form's Submit
request button or connect the form to any ticket data source.

Confirm fields, validation rules, image limits, the recipient/workflow and whether to
build real intake in Dev. Persistence, anti-spam controls, staff access, ticket status,
notifications and production deployment require their own implementation and checks.
Do not enable the Submit request button until real intake is available.

## Verification

The regular audit includes `/service-ticket`. Browser QA also covers Contact-banner
navigation, required/email validation, review/edit, language switching, focus handling,
no data submission/persistence, noindex cleanup after navigation, responsive layouts
and axe checks on the review screen. Test data is entered only in temporary browser
contexts and is not written to the project store or a database.
