# ServiceWatch

A terminal-style desktop app for discovering local Windows processes and services, then streaming their output in a multi-panel log grid.

This repository is **source only**. Built installers under `release/` are gitignored and should not be committed.

## Stack

| Layer | Tech |
|---|---|
| Desktop shell | Electron 31 |
| UI | React 18 · TypeScript · Tailwind CSS |
| Build | electron-vite · Vite 5 · electron-builder (NSIS) |

## Requirements

- Node.js 20+
- Windows (discovery uses `netstat`, `tasklist`, and PowerShell `Get-Service`)

## Getting started

```powershell
npm install
npm run dev
```

| Script | What it does |
|---|---|
| `npm run dev` | Run the Electron app in development |
| `npm run build` | Compile main, preload, and renderer into `out/` |
| `npm run preview` | Preview the production build |
| `npm run pack` | Unpackaged app directory via electron-builder |
| `npm run dist` | Windows NSIS installer in `release/` (local only) |

## How to use

1. Choose a discovery mode in the sidebar.
2. Click **Discover** to scan the machine.
3. Optionally set a **Stream Command** (for example `tail -f app.log`). If you leave it blank, ServiceWatch runs a default `Get-Process` lookup for that PID.
4. Click a service to open a log panel. Click again or use the panel close control to remove it.

Discovery and stream commands run **on your machine** via the Electron main process (`spawn` with a shell). Only use commands you trust.

## Discovery modes

| Mode | Command | Shows |
|---|---|---|
| Net Listeners | `netstat -ano` | Listening / established TCP and UDP ports |
| Processes | `tasklist` | Running processes |
| Win Services | `Get-Service` | Windows services |
| Custom | whatever you type | Parsed line-by-line as a list |

## Project structure

```
src/
  main/          Electron main process (window, IPC, discovery, log streams)
  preload/       contextBridge API
  renderer/      React UI (sidebar + log panel grid)
```

## License

ISC. See [LICENSE](LICENSE).
