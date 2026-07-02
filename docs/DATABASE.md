# Database — Memory Room

MongoDB Atlas via Mongoose. Four collections: `rooms`, `memories`, `letters`, `ratelimitrecords`.

## Room (`models/Room.ts`)

| Field | Type | Notes |
|---|---|---|
| `publicId` | string | Unique, indexed. Opaque external id (`room_xxxxxxxxxxxxxx`). |
| `shareSlug` | string | Unique, indexed. Opaque URL segment used in `/r/[shareSlug]`. Never derived from title. |
| `roomCodeHash` | string | Salted HMAC-SHA256 of the human-friendly code. Raw code is never stored. |
| `roomCodeDisplayHint` | string | Masked hint (`BL••M-••••-••`) shown to the owner only, for recognition. |
| `title` | string | Max 80 chars. |
| `roomType` | enum | `friends \| couple \| family \| classmates \| other` |
| `participantNames` | string[] | 2–5 entries, enforced at the schema and Zod layers. |
| `description` | string? | Max 300 chars. |
| `theme` | enum | One of the six theme ids in `lib/themes.ts`. |
| `coverMediaId` | string? | Optional `Memory.publicId` used as the room cover. |
| `specialDates` | array | `{ label, customLabel?, date }`. |
| `ownerTokenHash` | string | Salted HMAC-SHA256 of the owner's raw token. |
| `archivedAt` | Date? | Null unless archived. Archived rooms are treated as not-found by all read/write routes. |
| `storageUsageBytes` | number | Running total, incremented/decremented on upload/delete. |
| `totalMediaCount` / `totalLetterCount` | number | Denormalized counters, kept in sync via `$inc`. |
| `createdAt` / `updatedAt` | Date | Mongoose timestamps. |

**Indexes:** unique `publicId`, unique `shareSlug`, `createdAt` (desc, for any future admin listing),
`archivedAt` (for filtering active rooms). Room codes are intentionally **not** indexed in plaintext — lookups
always go through `shareSlug` first, then a hash comparison, so a raw code can never be searched for directly in
the database.

## Memory (`models/Memory.ts`)

| Field | Type | Notes |
|---|---|---|
| `publicId` | string | Unique, indexed (`mmy_xxxxxxxxxxxxxx`). |
| `roomId` | ObjectId | Ref `Room`, indexed. |
| `mediaType` | enum | `image \| video` |
| `cloudinaryPublicId` | string | For delete/transform calls against Cloudinary. |
| `optimizedUrl` / `thumbnailUrl` / `downloadUrl` | string | Cloudinary-delivered URLs. |
| `originalFilename`, `bytes`, `mimeType`, `width?`, `height?`, `duration?` | — | Captured from the upload. |
| `caption` | string? | Max 500 chars. |
| `contributorName` | string? | Free-text nickname, not an identity. |
| `contributorTokenHash` | string | Salted HMAC of the uploader's per-browser contributor token. |
| `memoryDate` | Date? | User-supplied "this happened on" date, used for timeline ordering when present. |
| `deletedAt` | Date? | Soft delete. |
| `createdAt` / `updatedAt` | Date | Mongoose timestamps. |

**Indexes:** `{ roomId: 1, createdAt: -1 }` for gallery pagination, `{ roomId: 1, memoryDate: -1 }` for
timeline ordering, unique `publicId`.

## Letter (`models/Letter.ts`)

| Field | Type | Notes |
|---|---|---|
| `publicId` | string | Unique, indexed (`ltr_xxxxxxxxxxxxxx`). |
| `roomId` | ObjectId | Ref `Room`, indexed. |
| `title`, `recipientName`, `authorName`, `body` | string | Max lengths 100/40/40/4000. |
| `style` | enum | One of the five letter styles. |
| `contributorTokenHash` | string | Same mechanism as `Memory.contributorTokenHash`. |
| `letterDate` | Date? | Optional user-supplied date, falls back to `createdAt` for ordering. |
| `deletedAt` | Date? | Soft delete. |

**Indexes:** `{ roomId: 1, createdAt: -1 }`, `{ roomId: 1, letterDate: -1 }`, unique `publicId`.

## RateLimitRecord (`models/RateLimitRecord.ts`)

| Field | Type | Notes |
|---|---|---|
| `key` | string | Unique, e.g. `enter-room:203.0.113.4`. |
| `windowStart` | Date | TTL-indexed at 3600s — stale records self-delete. |
| `count` | number | Attempts within the current window. |

This collection is intentionally disposable — it's a counter, not a record of user activity worth retaining.

## Relationships

```
Room 1 ──▶ * Memory   (Memory.roomId)
Room 1 ──▶ * Letter   (Letter.roomId)
```

No relationship table is needed between "people" and rooms, because there are no user accounts — a contributor's
relationship to a room exists only as long as their `roomAccessToken`/`contributorToken` cookies/localStorage
persist in their browser.

## Data lifecycle

- **Delete (memory/letter):** soft delete via `deletedAt`, immediately excluded from all reads. Cloudinary asset
  destruction is attempted best-effort in the same request; a Cloudinary failure does not block the user-facing
  delete from succeeding (logged for manual cleanup).
- **Archive (room):** sets `Room.archivedAt`. Archived rooms return 404-equivalent behavior (`ROOM_NOT_FOUND`) from
  every route, including to the owner — this is a deliberate MVP simplification (see `docs/DECISIONS.md`); there is
  no "unarchive" flow in the UI yet.
- **Rotate code:** replaces `roomCodeHash`/`roomCodeDisplayHint` in place; does not touch `Memory`/`Letter` data or
  existing `roomAccessToken` cookies.
- **Hard delete:** not implemented in the MVP UI (only soft-delete + archive). A scheduled job to purge
  soft-deleted/archived data after N days is a natural roadmap item once real usage data exists.
