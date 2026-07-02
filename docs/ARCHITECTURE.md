# Architecture — Memory Room

## Overview

Memory Room is a single Next.js 14 App Router application. There is no separate backend service: API routes are
implemented as Next.js Route Handlers under `app/api/`, running on the same deploy as the frontend. This keeps the
MVP simple to run and deploy while still being cleanly layered enough to extract a standalone API later (see
"Scaling path" below).

```
Browser ──HTTPS──▶ Next.js (Vercel)
                     ├── App Router pages (React Server + Client Components)
                     ├── Route Handlers (app/api/**) ──▶ MongoDB Atlas (Mongoose)
                     │                                └▶ Cloudinary (signed uploads, transformations)
                     └── Signed HttpOnly cookies (owner / room-access sessions)
```

## Why "monorepo-shaped" instead of a literal Turborepo

The product brief specifies a Turborepo layout (`apps/web`, `packages/ui|config|types`). This build ships as one
Next.js app at the repo root — `app/`, `lib/`, `models/`, `components/` are exactly what would live in `apps/web`.
Introducing Turborepo, a `packages/ui` library, and a shared `packages/types` package is mechanical (move folders,
add `turbo.json`, adjust `tsconfig` path aliases) but adds real overhead for a single-app MVP. It's the first item
in the roadmap in `docs/DECISIONS.md` and is trivial to do once there's a second consumer (e.g. a mobile app) that
actually needs shared code.

## Frontend architecture

- **Server Components by default** for data-bearing pages (`app/r/[shareSlug]/page.tsx` reads cookies and queries
  Mongo directly, no client-side fetch waterfall for the initial room view).
- **Client Components** for anything interactive: forms, dialogs, the gallery, the media viewer, the upload flow.
  These fetch through the same Route Handlers the pages could otherwise call server-side, since e.g. the gallery
  needs pagination and permission-aware mutations after the initial load.
- **No global client state library.** Each page owns its own `useState`/`useEffect` data fetching; the app is small
  enough that Context or Zustand would add indirection without benefit. If the app grows (e.g. optimistic UI across
  many components), React Query is the natural next step — see roadmap.

## Backend architecture

- **Route Handlers** under `app/api/` are thin: validate → authorize → touch the DB → return typed JSON. Shared
  logic (permission resolution, rate limiting, token hashing) lives in `lib/`.
- **`lib/roomAuth.ts`** is the single source of truth for "what can this request do to this room," used by every
  room-scoped route. It resolves one of `notFound | owner | viewer | none` purely from cookies plus the DB record —
  there is no session table to keep in sync.
- **Validation** is centralized in `lib/validation.ts` using Zod schemas, shared between API routes and (where
  applicable) client-side forms via `@hookform/resolvers/zod`.

## Data flow: creating and entering a room

1. `POST /api/rooms` — server generates `publicId`, `shareSlug` (opaque, non-sequential), a human-friendly
   `roomCode`, and an `ownerToken`. Only `hashRoomCode(roomCode)` and `hashOwnerToken(ownerToken)` are persisted.
   The raw `roomCode` is returned to the client **once** in the response body; the raw `ownerToken` is written to an
   HttpOnly cookie server-side and never appears in a URL, log line, or response body field the client reads twice.
2. The client stores the returned `roomCode` only in `sessionStorage` (not `localStorage`, not the URL) just long
   enough to render the one-time success screen, then discards it.
3. To enter later, the client submits `{ roomCode, shareSlug }` to `POST /api/rooms/enter`. The server looks the
   room up by `shareSlug` (O(1), indexed) and verifies the code via `verifyRoomCode` (constant-time HMAC compare).
   On success it sets a room-scoped `mr_access_<shareSlug>` cookie.
4. Every subsequent room-scoped request resolves permission from cookies via `loadRoomWithPermissions`, never from
   anything in the URL or request body.

## Cookie / token session model

No accounts, three independent credential types, each cookie/token scoped as narrowly as possible:

| Credential | Where stored | Scope | Used for |
|---|---|---|---|
| `ownerToken` | HttpOnly cookie `mr_owner_<shareSlug>` | One room | Proves room creation; gates settings, code rotation, archive, delete-anything |
| `roomAccessToken` | HttpOnly cookie `mr_access_<shareSlug>` | One room | Proves a valid code was entered; gates viewing + contributing |
| `contributorToken` | Browser `localStorage` (client-generated, one per browser) | Global to the browser, checked per-item | Lets a visitor edit/delete only the memories/letters they personally added |

All cookies are `HttpOnly`, `SameSite=Lax`, and `Secure` in production. None of the three raw secrets are ever
stored in the database — only salted HMAC-SHA256 hashes (`lib/tokens.ts`), compared with `crypto.timingSafeEqual`
to avoid timing attacks. Rotating a room's code re-hashes and replaces `roomCodeHash`, immediately invalidating the
old code for anyone who hasn't refreshed their access cookie against the new one — existing *access* cookies still
work (they don't encode the code itself), by design: the owner is rotating the *entry* code, not revoking people
who are already in.

## Cloudinary upload flow

Client never touches the Cloudinary API secret.

1. Client asks the server for permission + a signature: `POST /api/rooms/[shareSlug]/uploads/signature` with
   `{ mediaType, originalFilename, mimeType, bytes }`.
2. Server checks room access, rate limits, and **re-validates size/mime server-side** (`validateFileServerSide`) —
   the client-side check is a UX nicety, not the security boundary.
3. Server generates a Cloudinary-signed payload (`cloudinary.utils.api_sign_request`) scoped to a folder named
   after the room's `shareSlug`, with an `eager` transformation for automatic thumbnail generation, and returns it.
4. Client uploads directly to Cloudinary's REST endpoint with that signature (`XMLHttpRequest` for progress events).
5. On success, client calls `POST /api/rooms/[shareSlug]/memories` with the returned Cloudinary URLs/metadata; the
   server persists only metadata — Cloudinary remains the source of truth for the actual bytes.

## Security decisions

- High-entropy, non-sequential `publicId`/`shareSlug` (nanoid) — no raw MongoDB ObjectIds in any URL.
- Room codes are hashed at rest; only ever shown in full once (creation) or once (rotation).
- Rate limiting on room creation, room entry (strictest — this is the only "password" in the app), uploads, and
  letter creation, keyed by IP + action + (where relevant) room.
- All mutating input validated with Zod; letter/caption text is length-capped and screened for obvious `<script`
  injection at the schema layer, with React's default output escaping as the primary XSS defense at render time.
- No arbitrary external URLs are accepted from user input — all media URLs are server-generated Cloudinary URLs.
- Secure headers set in `next.config.js` (`X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`,
  `Permissions-Policy`).
- CSRF-safe pattern: all mutations are same-origin fetches from the app's own pages using `SameSite=Lax` cookies;
  there are no state-changing GET routes.

## Scaling path

- **Rate limiting:** `lib/rateLimit.ts` is intentionally a thin interface over a Mongo collection with a TTL index.
  Swap the implementation for Redis `INCR`/`EXPIRE` (e.g. Upstash) without touching any call site.
- **Turborepo split:** move `components/`, `lib/`, `models/` into `packages/*`, keep `app/` as `apps/web`, add a
  `packages/types` package for the Zod-inferred types so a future mobile app or standalone API can import them.
- **Standalone API:** because Route Handlers are already thin wrappers around `lib/` functions, they can be lifted
  into a separate Express/Fastify service with minimal rewrites if a native mobile app needs a dedicated API surface.
- **Media storage:** Cloudinary already handles CDN delivery, responsive transformations, and video streaming, so
  this doesn't need to change as usage grows — only quota/plan.
- **Database:** MongoDB Atlas scales vertically/horizontally without schema changes; the indexes defined in
  `docs/DATABASE.md` cover the query patterns this MVP needs.
