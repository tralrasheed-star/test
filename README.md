# CreatorClips

CreatorClips is an Expo (React Native) application paired with an Express backend that mirrors the TikTok-style reel workflow. It uses Supabase for auth/data and Mux for video ingest + playback.

## Project structure

```
.
├── apps
│   ├── backend     # Express + Supabase service role integrations
│   └── mobile      # Expo app using expo-router
├── supabase
│   └── schema.sql  # SQL definitions + RLS policies
└── README.md
```

## Environment variables

Copy the examples into real `.env` files and populate with the environment values you shared.

- `apps/mobile/.env`
  - `EXPO_PUBLIC_SUPABASE_URL`
  - `EXPO_PUBLIC_SUPABASE_ANON_KEY`
  - `EXPO_PUBLIC_BACKEND_URL`
- `apps/backend/.env`
  - `PORT`
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE`
  - `MUX_TOKEN_ID`
  - `MUX_TOKEN_SECRET`
  - `MUX_WEBHOOK_SIGNING_SECRET`

> **Never commit real keys.** The repo only contains `.env.example` files.

## Backend

```bash
cd apps/backend
cp .env.example .env # then fill values
pnpm install # or npm/yarn
pnpm dev
```

The backend exposes:

- `POST /api/upload-url` → creates a signed direct-upload URL with Mux and stores a pending reel in Supabase.
- `POST /api/mux/webhook` → verifies the Mux signature, updates reel rows when assets finish encoding, and marks them as published.
- `GET /health` → simple status check.

When running locally you must expose the webhook endpoint to Mux (e.g. with `ngrok`). Share the public URL with Mux and set `MUX_WEBHOOK_SIGNING_SECRET`.

## Mobile app (Expo)

```bash
cd apps/mobile
cp .env.example .env # add Supabase anon + backend URL
pnpm install
pnpm ios # builds iOS dev client for Xcode
```

Open the generated `ios/*.xcworkspace` in Xcode and run on a simulator or device. Required iOS permissions are declared for photo library, camera, and microphone access.

### Features implemented

1. **Auth** – Email/password with Supabase Auth, including profile bootstrap.
2. **Profiles** – Supabase `profiles` table with editable display name + bio in-app.
3. **Upload reels** – Pick a local video, request a signed Mux upload URL, stream the file to Mux.
4. **Feed** – Vertical feed pulling published reels from Supabase, playing HLS streams via Mux.
5. **Publish flow** – Webhook updates Supabase once Mux marks an asset ready.

## Supabase SQL

Apply `supabase/schema.sql` in the SQL editor or via migrations to create tables (`profiles`, `reels`, `likes`) and row-level security policies.

## Connectivity checklist

- [ ] Supabase anon key loads in the Expo app (sign-in succeeds).
- [ ] Service role key connects in the backend (upload URL endpoint returns 200).
- [ ] Mux token pair creates uploads successfully (upload URL response contains `url`).
- [ ] Webhook receives real events from Mux and updates Supabase rows (reel becomes published).

Mark each item once validated with your real environment.
