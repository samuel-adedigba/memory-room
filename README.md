# Memory Room 💌

> A small private place for the moments you never want to lose.

Memory Room is a private, account-free digital memory space for friends, couples, siblings, classmates, and small
close groups. Create a room, share a code or QR, and fill it together with photos, videos, captions, notes, and
letters. No feeds, no likes, no accounts — just a room and the people it's for.

---

## Features

- **No accounts.** Create or enter a room with a human-friendly code (`BLOOM-7K9P-X4`) or a QR code.
- **Owner + contributor permissions**, enforced with signed, hashed, HttpOnly-cookie-based tokens — no passwords.
- **Photo & video uploads** via signed Cloudinary uploads (client never sees API secrets), with server-side size/type
  validation, thumbnails, and automatic optimization.
- **Gallery** with a responsive grid, full-screen viewer, keyboard navigation, and download.
- **Timeline** that merges memories and letters chronologically, grouped by month.
- **Letters** with five stationery styles and an envelope-opening animation, printable, editable/deletable only by
  their author or the room owner.
- **Six emotionally distinct themes** (Soft Pink Diary, Lavender Night, Golden Memories, Sunset Scrapbook, Blue
  Friendship Journal, Minimal Monochrome Film).
- **Owner settings**: edit room details, rotate the room code, archive the room, view activity counts.
- **Rate limiting** on room creation, room entry, uploads, and letters.
- **Accessible & responsive**: keyboard navigation, focus states, `prefers-reduced-motion` support, mobile-first.

## Tech stack

- **Next.js 14** (App Router) + **TypeScript**
- **Tailwind CSS** + hand-rolled UI primitives (Button/Input/TextArea) in the spirit of shadcn/ui
- **Framer Motion** for restrained, purposeful animation
- **MongoDB Atlas** + **Mongoose**
- **Zod** + **React Hook Form** for validation
- **Cloudinary** for signed media upload, transformation, and delivery
- **`qrcode`** for client-side QR generation
- **Lucide** icons, **Sonner** toasts
- **Vitest** for unit tests, **Playwright** for critical-path E2E tests

> **Note on the monorepo:** the brief asked for a Turborepo layout (`apps/web`, `packages/*`). This deliverable ships
> as a single Next.js app at the repository root to keep the MVP buildable and reviewable in one pass — everything
> under `app/`, `lib/`, `models/`, `components/` maps directly onto the `apps/web` structure described in the brief.
> See `docs/ARCHITECTURE.md` for how to split it into a true Turborepo later without touching business logic.

## Project structure

```
memory-room/
├── app/                    # Next.js App Router: pages + API route handlers
│   ├── api/                # Backend: rooms, memories, letters, uploads, report
│   ├── create/  enter/     # No-account entry flows
│   ├── r/[shareSlug]/      # Room dashboard, gallery, timeline, letters, share, print, settings
│   ├── layout.tsx  page.tsx  globals.css  not-found.tsx  error.tsx
├── components/              # Reusable UI (cards, dialogs, modals, form primitives)
│   └── ui/                  # Button, Input, TextArea
├── lib/                     # db, tokens, session cookies, cloudinary, rate limiting, zod schemas, themes
├── models/                  # Mongoose schemas: Room, Memory, Letter, RateLimitRecord
├── tests/                   # Vitest unit tests + Playwright E2E tests (tests/e2e)
├── docs/                    # PRODUCT, ARCHITECTURE, DATABASE, API, SETUP, TESTING, DECISIONS
└── .env.example
```

## Local setup

**Prerequisites:** Node.js 18.18+, a MongoDB Atlas cluster, a Cloudinary account.

```bash
git clone <this-repo>
cd memory-room
pnpm install
cp .env.example .env.local   # then fill in the values — see docs/SETUP.md
pnpm dev
```

Visit `http://localhost:3000`.

### Environment variables

See `.env.example` for the full list with inline explanations, and `docs/SETUP.md` for step-by-step MongoDB Atlas
and Cloudinary setup. Only `NEXT_PUBLIC_APP_URL` is exposed to the browser — everything else, including all
Cloudinary and token secrets, stays server-side.

## Running tests

```bash
pnpm test        # Vitest unit tests (room codes, tokens, validation)
pnpm test:e2e    # Playwright critical-path tests (needs `pnpm dev` running + real env vars)
```

See `docs/TESTING.md` for the full testing strategy and a manual QA checklist.

## Production build

```bash
pnpm build
pnpm start
```

## Deployment

Deploy to **Vercel** with **MongoDB Atlas** and **Cloudinary** as managed services. Set every variable from
`.env.example` in the Vercel project settings (Production + Preview). Full walkthrough in `docs/SETUP.md`.

## Documentation

- [`docs/PRODUCT.md`](docs/PRODUCT.md) — vision, target users, MVP scope, non-goals, permissions
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — system design, data flow, session model, scaling path
- [`docs/DATABASE.md`](docs/DATABASE.md) — Mongoose models, indexes, lifecycle
- [`docs/API.md`](docs/API.md) — every endpoint, request/response, auth behavior
- [`docs/SETUP.md`](docs/SETUP.md) — MongoDB Atlas, Cloudinary, environment, deployment
- [`docs/TESTING.md`](docs/TESTING.md) — testing strategy and manual checklists
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — key decisions, privacy limitations, roadmap

## Assumptions

See the end of `docs/DECISIONS.md` for the full list — the short version: no real-time collaboration, no push
notifications, single-region deploy, and rooms are private-by-link/code rather than end-to-end encrypted.
