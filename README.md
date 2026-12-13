# WILZION EEG NeuroSim AI

A simulated EEG mental-state classification system (Garden City University HCI project), built with React, Vite, Tailwind and the Base44 SDK.

## Run in GitHub Codespaces

1. On GitHub, open this repo and choose **Code → Codespaces → Create codespace on main**.
2. The devcontainer installs dependencies and starts the dev server on port **5173**; open the forwarded port when VS Code offers it.
3. If it doesn't start by itself, run `npm install` then `npm run dev`.

## Backend / login (Base44)

The login, profiles, history and admin pages talk to a Base44 backend. Without one the UI loads but `/api` calls fail.

1. Copy `.env.example` to `.env.local` and set `VITE_BASE44_APP_ID` (from your Base44 Builder URL, `app.base44.com/apps/<id>/...`) and `VITE_BASE44_APP_BASE_URL` (your published app URL).
2. Restart `npm run dev`.

Alternatively use the Base44 CLI: `npm install -g base44@latest`, then `base44 login`, `base44 link`, `base44 dev` (requires [Deno](https://docs.deno.com/runtime/getting_started/installation/)). Local entity data is in-memory only.

## Neon database (analysis sessions)

Saved analysis sessions and reports are stored in Neon Postgres through the Vercel function `api/neon-sessions.js`. Login, profiles and the activity log still use Base44.

1. In the Neon SQL Editor run `db/neon-schema.sql`.
2. In Vercel, add the environment variable `DATABASE_URL` (Neon connection string) for Production and Preview, then redeploy.
3. The function verifies each request with the user's Base44 token, so users only see their own sessions (admins can see all).

The Vite dev server does not run `/api` functions; test on a Vercel preview deployment or with `vercel dev`.

## Scripts

- `npm run dev` – start the dev server
- `npm run build` – production build to `dist/`
- `npm run lint` – ESLint

## Layout

- `src/pages/neuro/` – the NeuroSim detector, history and HCI tabs
- `src/pages/` – login, register, profile, database and admin pages
- `base44/entities/` – entity schemas; `base44/functions/analyseState/` – analysis backend function
