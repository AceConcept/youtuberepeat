# YouTube Video Looper — Project Overview

A Next.js web app that loads any YouTube video and loops a chosen time range, with a repetition counter and browser-stored history.

**Live:** [https://youtuberepeat-aces-projects-bfa9cb46.vercel.app](https://youtuberepeat-aces-projects-bfa9cb46.vercel.app)  
**Repo:** [https://github.com/AceConcept/youtuberepeat](https://github.com/AceConcept/youtuberepeat)

---

## Purpose

Practice or study a specific section of a YouTube video (music, language, sports, etc.) by looping start → end without manually scrubbing the timeline.

---

## How It Works

1. **Load a video** — Paste a YouTube URL (`youtube.com/watch`, `youtu.be`, or embed). The app extracts the video ID and loads it into an embedded YouTube IFrame Player. Loaded links are saved to recent history.
2. **Set loop points** — Enter start and end as minutes + seconds (seconds support tenths). Confirm with **Set Loop Points**.
3. **Start looping** — Playback seeks to the start time and plays. Every ~100ms the app checks current time; when it reaches or passes the end time, it seeks back to the start and increments the counter.
4. **Stop or reset** — **Stop Looping** pauses and ends the loop. **Reset Counter** clears the repetition count (also cleared when a new video loads).

The full UI (player, loop controls, counter) is always visible. Controls stay disabled until a video is loaded.

---

## Main Features

| Feature | Behavior |
| --- | --- |
| YouTube playback | Official YouTube IFrame API |
| Precise loop range | Start/end in min + sec; start must be before end |
| Loop counter | Counts how many times the section has repeated |
| Recent history | Up to 20 videos in `localStorage`; click to reload, remove one, or clear all |
| Always-on UI | Full layout on load; controls disabled until a link is entered |
| Live time display | Current playback time and total duration |
| Keyboard shortcuts | **Space** — play/pause · **L** — start/stop looping (when not typing in an input) |
| Notifications | Short success/error toasts for load, loop, and validation |

---

## User Flow

```
Paste URL → Load Video → Set start/end → Set Loop Points → Start Looping
                                                              ↓
                                              seek to start → play → hit end
                                                              ↓
                                              increment counter → seek to start (repeat)
```

---

## Tech Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15.5.18 (Pages Router, static export) |
| UI | React 19 |
| Video | YouTube IFrame API |
| Hosting | Vercel |
| Node | 22.x (pinned in `package.json` engines) |
| Storage | Browser `localStorage` (`youtube-looper-history`) |

Looping is entirely client-side against the player API. There is no server-side video processing.

---

## Project Structure

```
youtuberepeat/
├── pages/
│   ├── _app.js          # App wrapper, global CSS
│   ├── _document.js     # HTML document + Inter font
│   └── index.js         # Main looper UI and logic
├── styles/
│   ├── globals.css      # Base styles, gradient background
│   └── Home.module.css  # Component styles
├── legacy/              # Original vanilla HTML/JS + Express (reference only)
├── next.config.js       # Static export (`output: 'export'`)
├── vercel.json          # Vercel Next.js framework preset
├── package.json
├── README.md
└── OVERVIEW.md          # This file
```

---

## Key Implementation Notes

- **Hybrid refs + state** — Loop start/end and `isLooping` are mirrored in refs so the 100ms polling interval always reads current values (avoids stale React closures).
- **History** — Deduped by video ID, newest first, max 20 entries.
- **Time parsing** — Minutes + seconds → total seconds; seconds must be in `0–59`.
- **Static export** — `next.config.js` uses `output: 'export'` for Vercel static hosting.

---

## Scripts

```bash
npm install
npm run dev      # Local development (http://localhost:3000)
npm run build    # Production build
npm run start    # Serve production build
npm run lint     # ESLint via next lint
```

For USB / another PC: see **USB-SETUP.md**. Use `pack-for-usb.ps1`, then `setup.bat` + `start.bat` on the other machine.

---

## Deployment

- Git remote: `origin` → `AceConcept/youtuberepeat`
- Vercel project: `youtuberepeat` (linked locally via `.vercel/`)
- Push to `main` triggers a Vercel production deploy when Git is connected
- Manual deploy: `npx vercel` or `npx vercel --prod`

---

## Legacy

`legacy/` holds the original Express + static HTML/JS version (`index.html`, `script.js`, `styles.css`, servers). It is not used by the current Next.js app.
