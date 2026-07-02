# Setup — Memory Room

## 1. MongoDB Atlas

1. Create a free or shared cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. **Database Access** → add a database user with a strong password (read/write on this project).
3. **Network Access** → add `0.0.0.0/0` for quick start, or restrict to Vercel's IP ranges / use Atlas's
   "Allow access from anywhere" only temporarily while developing.
4. **Database → Connect → Drivers** → copy the connection string, e.g.
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority`.
5. Append a database name before the query string: `.../memory-room?retryWrites=true&w=majority`.
6. Put that full string in `MONGODB_URI`.

No manual collection/index creation is required — Mongoose creates collections on first write, and the indexes
declared in each model (`models/*.ts`) are created automatically on first connection in development. For
production, consider running `Model.syncIndexes()` once during deploy if you want indexes created ahead of first
traffic rather than lazily.

## 2. Cloudinary

1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. **Dashboard** → copy `Cloud name`, `API Key`, `API Secret` into `CLOUDINARY_CLOUD_NAME`,
   `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
3. This app uses **signed** uploads exclusively — you do not need to create an unsigned upload preset for it to
   work. `CLOUDINARY_UPLOAD_PRESET` in `.env.example` is optional and only relevant if you want to pre-configure
   folder rules or eager transformations at the account level; the app already sets `folder` and `eager` per
   request in `lib/cloudinary.ts`.
4. Recommended dashboard settings for this use case:
   - **Settings → Upload → Allowed formats**: restrict to `jpg,png,webp,heic,heif,mp4,mov,webm` to match the
     server-side validation in `lib/validation.ts`.
   - **Settings → Security**: keep "Signed uploads" behavior as default (this app never uses unsigned presets).
   - **Settings → Media Optimization**: automatic format/quality is already requested per-upload
     (`quality: auto`, `fetch_format: auto`); no extra dashboard configuration is required.

## 3. Environment variables

Copy `.env.example` to `.env.local` and fill in every value. Generate the four secret values with:

```bash
openssl rand -base64 32
```

Use a **different** random value for each of `ROOM_TOKEN_SECRET`, `OWNER_TOKEN_SECRET`,
`CONTRIBUTOR_TOKEN_SECRET`, and `RATE_LIMIT_SECRET` — they're intentionally isolated so a leak of one doesn't
compromise the others.

## 4. Local development

```bash
pnpm install
pnpm dev
```

Visit `http://localhost:3000`. Create a room, note the generated code, then open the room link in a private/
incognito window and enter the code to simulate a second visitor.

## 5. Deployment (Vercel)

1. Push the repository to GitHub/GitLab/Bitbucket.
2. In Vercel, **Add New Project** → import the repo. Framework preset: Next.js (auto-detected).
3. **Environment Variables** → add every variable from `.env.example` for both **Production** and **Preview**
   environments. Set `NEXT_PUBLIC_APP_URL` to your actual deployed URL (e.g. `https://memory-room.vercel.app`) —
   this is used to build share links and QR code payloads, so it must match the real domain.
4. Deploy. Vercel builds with `next build` and serves Route Handlers as serverless functions automatically — no
   extra configuration needed for the API.
5. After the first deploy, open the app and create a test room to confirm MongoDB and Cloudinary are both wired
   up correctly end-to-end.

### Custom domain

Set `NEXT_PUBLIC_APP_URL` to the final custom domain **before** generating any QR codes you intend to print —
QR codes encode the full share URL at generation time and won't update retroactively for already-printed codes.

### Cookies in production

Cookies are set with `Secure: true` when `NODE_ENV === "production"` (see `lib/session.ts`), which requires
HTTPS — Vercel provides this automatically, so no extra setup is needed there.
