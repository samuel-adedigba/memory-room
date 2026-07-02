# Product — Memory Room

## Vision

A private digital memory box, not a social network. Memory Room exists for the handful of moments and words that
two people, three siblings, or a small friend group want to keep somewhere just for them — without setting up
accounts, without a feed, without anyone else seeing it.

The emotional target is closer to a shared shoebox of photos and letters than to Google Photos or WhatsApp.

## Target users

- Couples marking anniversaries, trips, or everyday moments
- Close friend groups keeping a shared scrapbook
- Siblings or family members preserving memories across distance
- Classmates documenting a shared chapter (a class, a trip, a graduating year)

Memory Room is **not** built for: public sharing, large groups, professional media management, or long-term
archival at scale. It's for 2–5 people who trust each other with a code.

## MVP scope

In scope:

- Room creation with title, type, participant names (2–5), theme, optional description and special date
- Room entry via human-friendly code + QR code, no accounts
- Owner vs. contributor permission model via signed tokens (see below)
- Photo/video upload with captions, gallery, timeline
- Letters with five stationery styles
- Six visual themes affecting background, accents, cards, and letters
- QR code generation, download, and a printable card
- Owner settings: edit details, rotate code, archive room
- Rate limiting, server-side file validation, sanitized input, secure cookies

## Non-goals (explicitly out of MVP)

- User accounts, login, email verification
- Feeds, likes, follows, public profiles, comments, chat, subscriptions
- Push notifications or reminders for special dates
- End-to-end encryption
- Real-time collaborative editing
- Full moderation dashboard (only a basic report endpoint)
- Mobile native app (the web app is mobile-first and installable-adjacent, but no App/Play Store build)

## Primary user flows

1. **Create:** Landing → "Create a Memory Room" → fill form → room created → success screen shows code + QR
   (shown once) → "Open Room."
2. **Enter via code:** Landing → "Enter a Memory Room" → paste code + link → "Open Memory Room" → room dashboard.
3. **Enter via QR:** Scan → branded room landing screen → user must still type the code and click
   "Open Memory Room" — a URL alone never grants access.
4. **Contribute:** Inside a room, any visitor with access can upload photos/videos, write letters, and edit/delete
   only what they personally added (via a lightweight per-browser contributor token).
5. **Owner management:** The creator can edit room details, rotate the code, and archive the room, all gated behind
   an owner cookie no one else has.

## Permissions model (summary)

| Action | Owner | Visitor/Contributor |
|---|---|---|
| View memories & letters | ✅ | ✅ |
| Upload photos/videos | ✅ | ✅ |
| Write letters | ✅ | ✅ |
| Edit/delete their own memory or letter | ✅ | ✅ |
| Edit/delete anyone's memory or letter | ✅ | ❌ |
| Edit room title/description/theme/cover | ✅ | ❌ |
| Rotate room code | ✅ | ❌ |
| Archive room | ✅ | ❌ |
| View owner settings | ✅ | ❌ |

Full detail in `docs/ARCHITECTURE.md` → "Cookie/token session model."
