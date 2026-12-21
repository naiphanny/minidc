# minidc

A modern, lightweight **Discord Rich Presence** desktop manager for Windows 10 and Windows 11, built with Electron, Vite, Tailwind CSS, Lucide Icons, and Discord RPC.

---

## Features

- **Discord RPC Integration** — Connect directly to your local Discord desktop client using an Application Client ID (no personal user tokens required or stored).
- **Full Rich Presence Customization** — Configure Activity Type (`Playing`, `Watching`, `Listening`, `Competing`), Details, State, Large & Small Images (asset keys or URLs) with tooltips, Party size/max/ID, Start & End timestamps, and optional Join/Match secrets.
- **Live Discord Preview** — Real-time activity card preview with live elapsed/remaining timer.
- **Presets System** — Save, load, rename, and delete Rich Presence profiles locally, plus automatic saving of your last configuration.
- **System Tray & Preferences** — Minimize to tray, start minimized, launch on Windows startup, and Dark / Light / System theme support.
- **Secure Electron Architecture** — `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, validated IPC handlers, and main-process-only RPC management.

---

## Setup Discord Application

1. Open the [Discord Developer Portal](https://discord.com/developers/applications).
2. Click **New Application**, give it a name (this name appears on your Discord profile), and create it.
3. Copy the **Application ID (Client ID)** from **General Information**.
4. *(Optional)* Go to **Rich Presence → Art Assets** to upload custom images and use their asset keys in `minidc` (or paste direct `https://` image URLs).

---

## Running in Development Mode

### Prerequisites
- **Node.js** (v18 or later)
- **Discord Desktop Client** running on Windows

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. Start Vite dev server + Electron app
npm run dev
```

---

## Building for Production (Windows Installer)

```bash
# Build frontend with Vite and package Windows NSIS installer (.exe)
npm run dist
```

The generated installer (`minidc-Setup-1.0.0.exe`) will be placed in the `release/` directory.

---

## Project Structure

```text
minidc/
├── assets/             # App icons (icon.png, icon.ico)
├── electron/
│   ├── main.js         # Electron main process, window, tray, IPC
│   ├── preload.js      # Secure contextBridge API
│   ├── discord-rpc.js  # Discord RPC client & validation
│   └── store.js        # Local JSON persistence
├── src/
│   ├── components/     # Live preview, modal, toast
│   ├── pages/          # Dashboard, Rich Presence, Presets, Settings, About
│   ├── styles/         # Tailwind CSS & theme variables
│   ├── utils/          # Formatting & Lucide icon helpers
│   └── main.js         # Renderer state & routing
├── index.html
├── package.json
├── tailwind.config.js
├── postcss.config.js
└── vite.config.js
```

---

## License

MIT
