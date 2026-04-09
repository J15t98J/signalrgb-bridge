# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

SignalRGB Bridge exposes PC case RGB lighting (controlled by SignalRGB) as a Matter virtual smart light. This lets Alexa, Google Home, Apple Home, Flic, and other Matter-compatible ecosystems control the lights — primarily for inclusion in home automation routines (e.g. cinema mode).

## Commands

- **Install:** `bun install`
- **Run:** `bun run src/index.ts` (must run in WSL2, not native Windows — see Known Issues)

## Architecture

```
Alexa / Google / Apple Home / Flic
       |
       | (Matter protocol)
       v
┌──────────────────────────────────────────────┐
│           signalrgb-bridge (Bun + TS)        │
│                                              │
│  Matter Device (matter.js)                   │
│    - DimmableLightDevice or                  │
│      ColorTemperatureLightDevice             │
│  SignalRGB Client (fetch localhost:16038)     │
└──────────────────────────────────────────────┘
       |
       | (HTTP to localhost:16038)
       v
   SignalRGB (localhost:16038)
```

### Key layers
- **Matter device** (`matter.js` ServerNode) — presents as a dimmable/colour-temperature light to smart home ecosystems. Paired via QR code in the Alexa/Google/Apple app. Flic buttons also support Matter natively, so no separate HTTP API is needed.
- **SignalRGB client** — typed fetch wrapper around the SignalRGB REST API at `http://localhost:16038/api/v1/`.

### Matter → SignalRGB mapping
- `OnOff.on()` → `PATCH /lighting/enabled` with `{"enabled": true}`
- `OnOff.off()` → `PATCH /lighting/enabled` with `{"enabled": false}`
- `LevelControl.moveToLevel(N)` → `PATCH /lighting/global_brightness` with `{"global_brightness": Math.round(N / 254 * 100)}`
- (P1) `ColorControl` → map to Solid Color presets

## Tech Stack

- **Runtime:** Bun on Linux (WSL2) — not native Windows due to Bun bugs (see Known Issues)
- **Language:** TypeScript with strict mode, ESNext target
- **Key dependencies:** `@matter/main` (import devices from `@matter/node/devices/*`, not `@matter/main/devices/*` — the latter uses `#` subpath imports that Bun can't resolve)
- **Module system:** ESM with `verbatimModuleSyntax` — always use `import type` for type-only imports
- **TypeScript strictness:** `noUncheckedIndexedAccess` is enabled (indexed access returns `T | undefined`), `allowImportingTsExtensions` is on (use `.ts` extensions in imports)

## SignalRGB REST API Reference

Base URL: `http://localhost:16038/api/v1/`

- `GET /lighting` — current effect, brightness, canvas state
- `PATCH /lighting/global_brightness` — `{"global_brightness": 0-100}`
- `PATCH /lighting/enabled` — `{"enabled": true|false}` (canvas toggle)
- `GET /lighting/effects` — list installed effects
- `GET /lighting/effect/:id/presets` — list presets for an effect
- `PATCH /lighting/effect/:id/presets` — apply preset: `{"preset": "Name"}`
- `POST /lighting/effect/:id/apply` — apply an effect

Full docs: https://docs.signalrgb.com/developer/signalrgb-api/lighting

No direct "set colour" endpoint — colour is controlled by applying pre-configured Solid Color presets.

## File Structure

```
src/
├── index.ts            # Entry point — starts Matter device, prints commissioning info
├── matter-device.ts    # Matter virtual light (matter.js DimmableLightDevice on ServerNode)
└── signalrgb-client.ts # Typed wrapper around SignalRGB REST API
```

## Runtime Requirements

- Must run in **WSL2** with `networkingMode=mirrored` in `%USERPROFILE%\.wslconfig` for Matter mDNS to reach the LAN
- Windows Firewall rules needed: UDP 5353 (mDNS), UDP 5540 (Matter), TCP 5540 (Matter)
- SignalRGB must be running on the Windows host (the bridge connects to `localhost:16038` via mirrored networking, or `SIGNALRGB_HOST` env var)
- Matter commissioning state persists to `~/.matter/signalrgb-bridge/` — survives restarts without re-pairing

## Known Issues / TODOs

- **Bun Windows: `#` subpath imports broken** — Bun on Windows can't resolve `#` subpath imports in `@matter/main`, forcing us to run in WSL2. Tracked at https://github.com/oven-sh/bun/issues/26069
- **Bun Windows: `EPERM` on atomic file rename** — `matter.js` `StorageBackendDisk` writes a `.tmp` file then renames over the target. On Windows, `rename()` fails with `EPERM` when the target already exists. Patched in `@matter/nodejs` (`patches/@matter%2Fnodejs@0.16.10.patch`) to `rm` the target before renaming.
- **Docker Desktop: host networking doesn't expose mirrored interfaces** — `network_mode: host` in Docker Desktop doesn't give containers the LAN IP, so mDNS can't reach the network. Tracked at https://forums.docker.com/t/host-networking-not-working-on-docker-desktop-in-wsl2-with-mirrored-mode/147994
- **Standalone Windows exe** — once the Bun Windows bug above is fixed, use `bun build --compile src/index.ts --outfile signalrgb-bridge.exe` to ship a single executable. This would eliminate the WSL2/mirrored networking/systemd setup entirely — just run the exe natively or as a Windows service.
- **(P1) ColorControl** — map to Solid Color presets for colour control via voice

## Project Notes

Detailed design notes, research, and decision rationale are maintained in Obsidian at `Projects/SignalRGB Automation.md`. Check there for the latest plans via the Obsidian MCP.