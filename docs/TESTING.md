# Testing — Memory Room

## Unit tests (Vitest)

Located in `tests/*.test.ts`, run with `pnpm test`. These cover pure logic that doesn't require a live database
or network call — the highest-leverage tests for a token/permission-based system:

- **`roomCode.test.ts`** — code shape, generation uniqueness at scale, hash/verify round-trip, case-insensitivity,
  rejection of incorrect or truncated codes.
- **`tokens.test.ts`** — owner token hash/verify round-trip, rejection of forged/unrelated tokens, contributor
  token isolation (one visitor's token never validates against another's content).
- **`validation.test.ts`** — room creation Zod schema (participant count bounds, required title), letter creation
  (empty body rejected, basic script-injection rejected), memory metadata (URL validation), and
  `validateFileServerSide` (image/video size limits enforced server-side regardless of client claims, disallowed
  mime types rejected).

These map directly to the "at minimum test" list in the brief: room code generation/verification, owner and
contributor permission verification, invalid code handling, room/letter/memory validation, and upload
authorization (`validateFileServerSide` is the function the upload-signature route calls before ever issuing a
Cloudinary signature).

`archive-room permission enforcement` and full request-level authorization are exercised at the **integration**
level (see below) rather than as pure unit tests, since they depend on `next/headers` cookies and a live room
document.

## Integration tests (not included, documented path)

The Route Handlers themselves (`app/api/**/route.ts`) are thin and call directly into the tested `lib/` functions,
but exercising them end-to-end requires either:

1. **`mongodb-memory-server`** to spin up an ephemeral MongoDB instance per test run, plus a way to invoke Next.js
   Route Handlers directly (e.g. `next-test-api-route-handler` or calling the exported `GET`/`POST` functions with
   constructed `NextRequest` objects and a mocked `next/headers` cookie jar), or
2. Running the real dev server against a disposable Atlas test cluster and hitting it with `fetch` (this is what
   the Playwright suite does, and is the recommended approach for this MVP's size).

This is intentionally left as a documented next step rather than shipped with a mocked-Mongo test harness, to
avoid adding a second, divergent way of standing up the database in the test environment.

## End-to-end tests (Playwright)

`tests/e2e/critical-path.spec.ts`, run with `pnpm test:e2e` against a running `pnpm dev` server configured
with real `.env.local` values (a disposable/test MongoDB Atlas cluster and Cloudinary account are recommended
rather than production credentials). Covers the six flows called out in the brief:

1. Create a room → land on the success screen with a code and QR code.
2. Room code + QR are both rendered and copyable.
3. A second, cookie-less browser context enters the room using only the code — proving the code (not a cookie
   or URL parameter) is what grants access.
4. Add a letter and see it appear in the letters list.
5. *(Documented, not scripted)* — Cloudinary upload via the real signed-upload flow works in manual testing;
   automating a real file upload through Cloudinary in CI needs either a recorded network fixture or a
   Cloudinary sandbox account, which is a reasonable follow-up rather than an MVP blocker (see the manual upload
   checklist below in the meantime).
6. Visiting `/settings` as a visitor (code-only access, no owner cookie) shows "Owner access needed" instead of
   the settings form.

## Manual test checklist

### Upload flow

- [ ] Upload a single JPG under 15 MB — appears in gallery with a thumbnail.
- [ ] Upload a HEIC photo from an iPhone — converts/displays correctly.
- [ ] Upload a 20 MB image — rejected with a clear message, no partial DB record created.
- [ ] Upload a 6-minute video — rejected for duration before any network upload starts.
- [ ] Upload a 150 MB video — rejected server-side even if a modified client claims it's smaller.
- [ ] Start an upload, then refresh the page mid-upload — no orphaned "half-saved" memory appears.
- [ ] Upload multiple images at once — each gets its own caption field and progress bar.
- [ ] Turn off Wi-Fi mid-upload — a clear "connection interrupted" error appears, not a silent hang.

### Permission testing

- [ ] Room owner can edit room title/theme/description in Settings.
- [ ] Room owner can rotate the code; the old code stops working immediately for new entries.
- [ ] Visitor (entered via code, no owner cookie) cannot reach `/settings` (redirected to an "owner access
      needed" message).
- [ ] Visitor can delete a memory they uploaded from the same browser.
- [ ] Visitor **cannot** delete a memory someone else uploaded (403 `FORBIDDEN`).
- [ ] Clearing `localStorage` (simulating a new device) makes previously-owned contributions no longer
      editable/deletable by that browser — expected MVP limitation, documented in `docs/DECISIONS.md`.
- [ ] Archiving a room as the owner makes it inaccessible to the owner too (by design for MVP).

### Mobile testing

- [ ] Landing page hero and CTAs are fully visible without horizontal scroll on a 375px-wide viewport.
- [ ] Room code input is easy to tap and type on a phone keyboard (numeric/letter friendly, large tap target).
- [ ] Upload dialog's "choose files" button opens the native camera/photo picker on iOS and Android.
- [ ] Gallery grid reflows to 2 columns on small phones, more on tablets, without layout shift.
- [ ] Full-screen media viewer supports swipe-equivalent tap-through via the on-screen prev/next controls (swipe
      gesture is a documented roadmap enhancement — see `docs/DECISIONS.md`).
- [ ] Letter envelope tap-to-open animation is smooth at 60fps on a mid-range Android device, and is instant
      (no animation) when the OS-level "reduce motion" setting is on.
- [ ] Printable QR card page produces a clean single-page result from both a mobile browser share sheet and a
      desktop print dialog targeting A4.
