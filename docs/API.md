# API reference — Memory Room

All endpoints are Next.js Route Handlers under `/api`. All request/response bodies are JSON. All mutating
endpoints validate input with Zod and return `{ error, code }` on failure. Authentication is entirely
cookie-based — there is no `Authorization` header or API key for end users. Contributor-owned mutations (editing
your own memory/letter) additionally require an `x-contributor-token` header set to the value stored in the
browser's `localStorage`.

Common error codes: `VALIDATION_ERROR` (400), `ROOM_NOT_FOUND` (404), `ACCESS_REQUIRED` (403, no room-access
cookie), `OWNER_ONLY` (403), `FORBIDDEN` (403, not the contributor who created this item), `RATE_LIMITED` (429),
`FILE_REJECTED` (422), `CONTRIBUTOR_TOKEN_REQUIRED` (400).

---

### `POST /api/rooms`

Create a room. Public — no cookies required.

**Body:**
```json
{
  "title": "Tomi & Ada's Little Space",
  "roomType": "couple",
  "participantNames": ["Tomi", "Ada"],
  "theme": "soft-pink-diary",
  "description": "optional",
  "specialDate": { "label": "anniversary", "date": "2024-06-01" }
}
```

**Response `201`:**
```json
{
  "room": { "publicId": "room_...", "shareSlug": "abc123", "title": "...", "theme": "soft-pink-diary" },
  "roomCode": "BLOOM-7K9P-X4",
  "shareUrl": "https://your-app.com/r/abc123"
}
```
`roomCode` is returned **only in this response** — it cannot be retrieved again. Sets `mr_owner_<shareSlug>` and
`mr_access_<shareSlug>` HttpOnly cookies. Rate limit: 10/hour per IP.

---

### `POST /api/rooms/enter`

Validate a room code and grant a room-access session.

**Body:** `{ "roomCode": "BLOOM-7K9P-X4", "shareSlug": "abc123" }` (`shareSlug` is required — see
`docs/DECISIONS.md` for why bare-code-only lookup isn't supported).

**Response `200`:** `{ "room": { "shareSlug", "title", "theme" } }`. Sets `mr_access_<shareSlug>` cookie.
**Errors:** `400 SLUG_REQUIRED`, `404 ROOM_NOT_FOUND`, `401 INVALID_CODE`, `429 RATE_LIMITED` (8 attempts / 5 min
per IP — deliberately the strictest limit in the app).

---

### `GET /api/rooms/[shareSlug]`

Fetch safe room details. Requires room access (owner or viewer cookie).

**Response `200`:**
```json
{
  "room": {
    "publicId": "...", "shareSlug": "...", "title": "...", "roomType": "...",
    "participantNames": ["..."], "description": "...", "theme": "...",
    "specialDates": [], "memoryCount": 12, "letterCount": 3,
    "isOwner": true, "roomCodeDisplayHint": "BL••M-••••-••"
  }
}
```
`roomCodeDisplayHint` only present when `isOwner` is true. **Errors:** `403 ACCESS_REQUIRED`, `404 ROOM_NOT_FOUND`.

---

### `PATCH /api/rooms/[shareSlug]`

Owner-only. Update `title`, `description`, `theme`, `coverMediaId`, `specialDates`.
**Errors:** `403 OWNER_ONLY`, `400 VALIDATION_ERROR`.

---

### `POST /api/rooms/[shareSlug]/rotate-code`

Owner-only. Generates a new code, invalidates the old one immediately.
**Response:** `{ "roomCode": "NEW-CODE-HERE", "warning": "..." }` — shown once, same as creation.

---

### `POST /api/rooms/[shareSlug]/archive`

Owner-only. Sets `archivedAt`; the room becomes inaccessible to everyone, including the owner, via the app.
**Response:** `{ "archived": true }`.

---

### `GET /api/rooms/[shareSlug]/memories`

Paginated gallery fetch. Requires room access.
**Query params:** `page` (default 1), `pageSize` (default 24, max 48), `mediaType` (`image`|`video`),
`sort` (`createdAt` default | `memoryDate`).
**Response:** `{ "items": [...], "page", "pageSize", "total", "hasMore" }`.

---

### `POST /api/rooms/[shareSlug]/uploads/signature`

Request a signed Cloudinary upload. Requires room access. Requires `{ mediaType, originalFilename, mimeType,
bytes }` in the body; the server independently validates size (15 MB images / 100 MB videos) and mime type —
client-reported values are never trusted alone. Rate limit: 40 / 10 min per room per IP.
**Response:** `{ "signature": { "signature", "timestamp", "apiKey", "cloudName", "folder", "publicId", "eager" } }`.
**Errors:** `422 FILE_REJECTED` with a human-readable message.

---

### `POST /api/rooms/[shareSlug]/memories`

Save metadata for an already-uploaded Cloudinary asset. Requires room access + `x-contributor-token` header.
**Body:** media type, Cloudinary URLs/public id, file metadata, optional `caption`, `contributorName`,
`memoryDate`. **Response `201`:** `{ "memory": { ... } }`.

---

### `PATCH /api/memories/[publicId]`

Update `caption`/`memoryDate`. Allowed for the room owner **or** the original contributor (verified via
`x-contributor-token` against the stored hash). **Errors:** `403 FORBIDDEN`.

### `DELETE /api/memories/[publicId]`

Soft-deletes the memory and best-effort destroys the Cloudinary asset. Same permission rule as `PATCH`.

---

### `GET /api/rooms/[shareSlug]/letters`

List letters (title, recipient, author, style, dates, a short preview — not the full body). Requires room access.

### `POST /api/rooms/[shareSlug]/letters`

Create a letter. Requires room access + `x-contributor-token`. Rate limit: 20 / 10 min per room per IP.
**Body:** `{ title, recipientName, authorName, body, style, letterDate? }`.

### `GET /api/letters/[publicId]`

Full letter detail (including body). Requires room access.

### `PATCH /api/letters/[publicId]` / `DELETE /api/letters/[publicId]`

Owner or original contributor only, same pattern as memories.

---

### `POST /api/report`

Basic abuse-report placeholder. **Body:** `{ shareSlug?, reason, details?, contactEmail? }`. Rate limit: 5/hour
per IP. Logs server-side; wire to email/Slack/a review queue before relying on it in production — see
`docs/DECISIONS.md`.
