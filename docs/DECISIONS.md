# Decisions — Memory Room

## Why no user accounts in the MVP

The product's emotional promise is "fast, frictionless, private" — a room should be usable within a minute of
landing on the site. Account creation (even passwordless magic-link auth) adds a step that doesn't map to how
these rooms are actually shared in practice: someone sends a code or QR in a text message, and the recipient
should be inside the room within seconds. Token-based, cookie-scoped permissions (owner / viewer / contributor)
deliver the permission model the product needs — "only the creator can change settings," "you can only delete
what you added" — without the infrastructure or friction of accounts. The tradeoff (documented below under
"Privacy limitations") is that access is tied to a browser, not a person.

## Why MongoDB

The data model is document-shaped and permission-light (a room with embedded special dates, memories and letters
that reference it) with no complex relational joins — a natural fit for MongoDB. Atlas's free/shared tier is
sufficient for an MVP's traffic, and Mongoose gives us schema validation, TypeScript inference, and TTL indexes
(used for the rate-limit collection) with minimal setup.

## Why Cloudinary

Photo/video storage for a consumer product needs three things out of the box: secure signed uploads without
exposing secrets to the browser, automatic format/quality optimization, and thumbnail/poster generation for
video — all without building a media pipeline. Cloudinary provides all three plus a CDN, which keeps this MVP's
infrastructure surface to "one database, one media service, one deploy target."

## Why QR-code sharing

QR codes match how these rooms are actually handed off in real life — scanned off a phone screen in person, or
printed and stuck somewhere physical (a shared journal, a fridge, a card). Combined with a short human-typeable
code as a fallback (for when scanning isn't convenient, e.g. sharing over a phone call), this covers the realistic
sharing paths for a 2–5 person private room without needing contact-list integration or invite emails.

## Privacy limitations (please read)

Memory Room is **private by link and code, not end-to-end encrypted**. This means:

- Anyone who has the room code or share link can view and add memories — the app cannot distinguish "the right
  person" from "anyone holding the code."
- Data at rest in MongoDB and Cloudinary is protected by those providers' standard encryption-at-rest and access
  controls, but is not encrypted in a way that makes it unreadable to the application itself (i.e. Anthropic-style
  E2EE is out of scope for this MVP).
- Contributor ownership (who can edit/delete a specific memory or letter) is tied to a **browser's localStorage**,
  not a person. Clearing browser data, switching devices, or using a private/incognito window means that browser
  loses the ability to edit/delete its own past contributions — the content itself is unaffected, just the
  "this is mine" attribution from that specific browser.
- Room codes, once rotated, are fully invalidated — there is no way to recover an old code. Archiving a room is
  similarly final within the app's UI (no "unarchive" button in the MVP).

This is stated plainly in the UI (room creation success screen, share page) rather than only in documentation.

## Other MVP simplifications worth naming explicitly

- **Rate limiting** is Mongo-backed rather than Redis-backed. Fine for MVP traffic; documented swap path in
  `docs/ARCHITECTURE.md`.
- **`POST /api/rooms/enter` requires a `shareSlug`.** Because room codes are stored as one-way hashes (by design,
  for security), the server cannot look up "which room has this code" without first knowing which room to check —
  there's no reverse index from code to room. In practice this is a non-issue: every real entry path (QR scan,
  shared link, "Open Room" button) already carries the `shareSlug`. The one gap is a hypothetical "type in a bare
  code with no link at all" flow, which the MVP's `/enter` page handles by asking for the room link alongside the
  code rather than supporting blind code-only lookup.
- **Archiving is one-way in the UI.** A support/admin path to unarchive (direct DB edit, or a future admin tool)
  exists at the data layer (`archivedAt` is just a field), but there's no unarchive button in the MVP.
- **No push notifications for special dates** — a person has to open the room to see an upcoming anniversary.
- **Abuse reporting** (`POST /api/report`) logs server-side only; it is not wired to email/Slack/a review
  dashboard in this deliverable.

## Assumptions made during this build

- A single Next.js app stands in for the specified Turborepo layout (see `docs/ARCHITECTURE.md` for why, and how
  to split it later).
- UI primitives (Button/Input/TextArea) are hand-rolled in the visual spirit of shadcn/ui rather than generated via
  the shadcn CLI, to keep the deliverable dependency-light and self-contained.
- "Download all media" (a listed owner capability) is available per-item from the gallery/viewer; a bulk
  "download everything as a zip" action is not implemented in the MVP and is listed in the roadmap.
- Swipe gestures in the media viewer are not implemented; previous/next buttons cover the same interaction on
  mobile. Swipe is a small, well-scoped roadmap addition.
- Integration tests against a live database are documented (see `docs/TESTING.md`) rather than shipped, to avoid
  bundling a second, divergent test-database setup alongside the real Atlas-based local/dev workflow.

## Future roadmap (explicitly not MVP)

- Split into a true Turborepo (`apps/web`, `packages/ui|types|config`) once a second app (e.g. mobile) needs
  shared code.
- Swap the Mongo-backed rate limiter for Redis (Upstash) under real traffic.
- Bulk "download all memories as a zip" for room owners.
- Swipe gestures in the full-screen media viewer.
- Optional reminders/notifications for special dates (would need a notification channel — email or web push —
  which is a meaningfully bigger scope addition).
- A real abuse-report review flow (dashboard or email/Slack webhook) instead of server-side logging only.
- Optional room cover image selection UI (the data model already supports `coverMediaId`).
- `mongodb-memory-server`-backed integration tests for the Route Handlers themselves.
- Consider optional lightweight "claim this room" recovery (e.g. a one-time recovery link emailed at creation, if
  an email is ever optionally provided) for owners who lose their owner cookie — currently there is no recovery
  path if the owner clears cookies or switches devices, which is an accepted MVP tradeoff of the no-accounts model.
