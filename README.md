# ZipPlay web client

React + Vite + Tailwind web app for ZipPlay by ZipTech. It plays the one-phone games offline in the browser, and joins or hosts online rooms through the ZipPlay server.

## Run

```bash
npm install
npm run dev        # http://localhost:5173 (expects the server on <same host>:4000)
npm test           # checks the synced shared copy + typechecks
npm run build      # production build in dist/ (Vercel: vercel.json handles SPA routes)
```

Set `VITE_SERVER_URL` (see `.env.example`) when the server isn't on the same host at port 4000.

**Deploying (Vercel):** import this repo and set `VITE_SERVER_URL` to the Render server address. The build fails on Vercel without it. The full walkthrough is in the server repo's `DEPLOY.md`.

## `src/shared/` is a copy: don't edit it here

`src/shared/engine` and `src/shared/content/bundle.json` are copied from the server project by `npm run sync` there. `npm test` and `npm run build` fail if they were edited by hand. Make the change in `server/`, then sync.

## Layout

| Path | What |
|---|---|
| `src/pages/` | Home (group picker), Tier, Games, GameSetup, Join, HostRoom, RoomPage |
| `src/play/` | One-phone games (`TimedPlay`, `DeckPlay`), which publish watch-mode views when hosting |
| `src/room/` | Online room screens: Lobby, Imposter, Most Likely To, Two Truths, MirrorWatch |
| `src/lib/room.tsx` | Socket connection, seat storage and auto-resume |
| `src/lib/stats.ts` | Anonymous play/like queue (kept in the browser while offline), recommendations |
| `src/lib/auth.tsx` | Host sign-in (for public rooms; admins get `/admin`) |
| `src/pages/Admin.tsx` | Stats dashboard: plays and likes per game, group and mode, daily plays, reports. Chart colours validated for colour-blind readers |
