# Run on another computer (USB)

Copy this project folder to the other PC, then install dependencies there. Do **not** copy `node_modules`, `.next`, `out`, `.vercel`, or `.env.local` — those are large, machine-specific, or unnecessary for local use.

## On the other computer

### 1. Install Node.js

Install **Node.js 22 LTS** from [https://nodejs.org](https://nodejs.org)  
(Open a new terminal after installing and check with `node -v`.)

### 2. Open the project folder

```bash
cd path\to\youtuberepeat
```

### 3. Install and run

**Windows (easiest):** double-click `setup.bat`, then `start.bat`.

**Or in a terminal:**

```bash
npm install
npm run dev
```

Open **http://localhost:3000** in your browser.

## What to put on the USB

From this machine, run:

```powershell
.\pack-for-usb.ps1 -Destination E:\youtuberepeat
```

Replace `E:` with your USB drive letter. That copies a clean project folder (no `node_modules`).

Or copy the folder manually and **delete** these before/after copy if they exist:

- `node_modules` (~500MB+)
- `.next`
- `out`
- `.vercel`
- `.env.local`
- `.git` (optional — only needed if you want git history)

## Requirements on the other PC

| Need | Why |
| --- | --- |
| Node.js 22+ | Runs the Next.js app |
| Internet | YouTube player |
| ~600MB free disk | After `npm install` |

## Troubleshooting

- **`npm` not found** — Node isn’t installed or the terminal wasn’t restarted.
- **Port 3000 in use** — Next will use 3001; check the terminal for the URL.
- **Wrong folder** — Run commands inside the folder that contains `package.json`.
