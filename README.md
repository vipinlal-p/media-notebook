# Netflix Clone

A polished, fully working Netflix-inspired streaming demo built with React, TypeScript, Vite, Express, and Node's built-in SQLite. It ships with a fictional catalog, generated artwork and short local video clips, plus accounts, profiles, search, a watchlist, playback progress, and private media uploads.

> **Note:** This repository started as an encrypted desktop media vault. It has been rebuilt as a browser app. The old Electron vault code and its mock documentation were removed.

## Demo login

Open the app and use the seeded demo account:

```text
Email:    demo@netflix.local
Password: demo123
```

Two profiles are seeded: **Vipin** and **Kids**. The Kids profile only sees titles marked as kid-friendly.

## Features

- **Browse experience** — cinematic hero, horizontally scrollable rows, hover previews, genre rows, and responsive card grids.
- **Video player** — custom controls, seek, volume, fullscreen, resume from saved position, next-title shortcut, and keyboard controls (`Space`/`K`, arrows, `M`, `F`, `Esc`).
- **Accounts and profiles** — sign up/sign in, secure password hashing, HTTP-only cookie sessions, up to five profiles per account, profile creation/editing/deletion, and Kids profiles.
- **Search and My List** — filter by title, genre, description, or year; add/remove titles from a per-profile watchlist.
- **Continue Watching** — playback position is saved per profile and shown as progress bars on cards and in details.
- **Personal uploads** — upload MP4, WebM, MOV, MKV, images, or PDFs (up to 250 MB). Uploads are private to the signed-in account. Videos get an ffmpeg-generated thumbnail and detected duration; images and PDFs open in a built-in viewer.
- **Built-in demo catalog** — 24 fictional titles with generated SVG posters/backdrops and eight local MP4 clips. No external APIs, API keys, or scraped Netflix content are used.
- **Responsive UI** — works on desktop, tablet, and mobile widths.

## Screenshots

### Home

![Netflix clone home page with hero and rows](docs/screenshots/01-home.png)

### Title details

![Title detail modal with More Like This](docs/screenshots/02-details.png)

### Player

![Custom video player with controls](docs/screenshots/03-player.png)

### Search

![Search results for sci-fi titles](docs/screenshots/04-search.png)

### Profiles

![Profile picker with Vipin and Kids](docs/screenshots/09-profiles.png)

### Upload dialog

![Upload your own media dialog](docs/screenshots/06-upload.png)

### Uploads

![My Uploads grid containing a personal upload](docs/screenshots/07-uploads.png)

## Quick start

Requirements:

- Node.js **22.5+** (tested with Node 24; `node:sqlite` is used)
- npm

```bash
npm install
npm run dev
```

Open <http://localhost:5173>. The Vite dev server proxies `/api` to the Express API on port 3001.

The database is created and seeded automatically on first launch. To check or re-create the demo data explicitly:

```bash
npm run seed
```

## Production build

```bash
npm run build
npm start
```

Then open <http://localhost:3001>. Express serves the built React app from `dist/` and exposes the API from the same origin.

Optional environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3001` | HTTP port for the production server |
| `DB_PATH` | `data/app.db` | SQLite database file |
| `DATA_DIR` | `data/` | Parent directory for the database and uploads |
| `WEB_DIST` | `dist/` | Built frontend directory |
| `HTTPS` | unset | Set to `true` when served behind HTTPS so the session cookie gets the `Secure` flag |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run the API and Vite dev server together |
| `npm run dev:api` | Run only the TypeScript API with hot reload |
| `npm run dev:web` | Run only the Vite frontend |
| `npm run build` | Typecheck, build the frontend, and compile the server |
| `npm start` | Run the production build |
| `npm test` | Run the Node test suite |
| `npm run typecheck` | Typecheck client and server |
| `npm run seed` | Create/verify the local SQLite demo data |
| `npm run assets` | Regenerate demo posters, backdrops, and video clips (requires `ffmpeg`) |

## Tests

```bash
npm test
```

The suite uses an in-memory SQLite database and covers:

- empty and authenticated sessions
- signup, login failure, and logout
- cookie-backed session persistence
- seeded catalog visibility
- watchlist add/remove
- progress saving per profile
- profile creation, selection, Kids filtering, and deletion
- private image upload, catalog appearance, and upload deletion

## Architecture

```text
.
├── src/
│   ├── components/        # React UI: header, cards, rows, hero, player, modals
│   ├── lib/               # Typed API client and view types
│   └── shared/            # Types and fictional catalog data shared with the server
├── server/
│   ├── api.ts             # Express routes for auth, profiles, catalog, media, progress
│   ├── app.ts             # App factory, static hosting, error handling
│   ├── auth.ts            # scrypt password checks and cookie sessions
│   ├── db.ts              # SQLite schema, seeding, and row mapping
│   ├── index.ts           # Production entry point
│   └── seed.ts            # Demo data CLI
├── scripts/               # Demo artwork/clip generator
├── public/assets/         # Generated SVGs and MP4 clips
├── tests/                 # API integration tests
└── docs/screenshots/      # Screenshots used in this README
```

Storage is local and gitignored: `data/app.db` holds users, profiles, sessions, titles, watchlists, and progress; `data/uploads/` holds personal media. Password hashes use `scryptSync` with a random salt, and authenticated endpoints verify ownership of uploads before serving or deleting files.

## Demo scope

This project is a portfolio/demo app, not a production streaming service. It is not affiliated with Netflix, Inc. Before deploying publicly, add TLS termination, rate limiting, CSRF protection, and a durable database/object store. The included catalog and clips are fictional and generated locally.
