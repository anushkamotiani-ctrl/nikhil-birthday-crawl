# Nikhil's Birthday Crawl

A mobile-first Next.js web app for Nikhil's birthday treasure hunt and pub golf crawl across Khar and Bandra West, watched over by Koki Chai.

## What is built

- Team login with rotating pub routes, locked future locations, and editable team names.
- Clue solving with time-decay points.
- Pub details unlock only after the correct answer.
- Pub golf rules, editable par/drinking rules, QR code support, WhatsApp proof checkbox, and challenge completion.
- Master side-quest checklist with WhatsApp proof checkbox and admin approval.
- Player screens show only that team's score, clue, and progress.
- Hidden organizer dashboard with every team's current location, points, route progress, manual points, submissions, penalties, route skips, and ending the game.
- Final awards screen: Best Team, Fastest Team, Most Creative, Most Unhinged, Pub Golf Champion.
- Koki Chai mascot and a more mature midnight blue/gold birthday-crawl visual system.

## Run locally

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

Demo team codes:

- `BLUE28`
- `GOLD28`
- `PINK28`

Organizer PIN:

- `KOKI28`

If you already opened an older version in the browser, enter admin and click `Reset demo` once to load the updated starter team names and colors.

## Realtime production setup

The UI runs against a browser-local store when no environment keys are present, so the full game can be tested immediately. For production, create a Supabase project, run `supabase/schema.sql`, and create `.env.local` from `.env.example`. With those keys present, `lib/realtime.ts` reads/writes the shared `app_state` row and subscribes to Supabase Realtime updates.

The app now uses a simple `Sent on WhatsApp` confirmation instead of media uploads. If you later want uploads back, point proof files at the `proof_uploads` storage bucket.
