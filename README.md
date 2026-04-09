# signalrgb-bridge

A Matter virtual light that bridges smart home ecosystems (Alexa, Google Home, Apple Home, Flic) to [SignalRGB](https://signalrgb.com) lighting.

## Prerequisites

- [Bun](https://bun.com/docs/installation) installed in WSL2
- [SignalRGB](https://signalrgb.com) running on Windows

## Setup

### 1. Enable WSL2 mirrored networking
By default, WSL2 runs behind a NAT with its own virtual network. Matter requires mDNS multicast (UDP) to reach your home LAN for device discovery. Mirrored networking makes WSL2 share your Windows host's network interfaces directly, so multicast traffic reaches physical devices on the network.

Create `%USERPROFILE%\.wslconfig` with content:

```ini
[wsl2]
networkingMode=mirrored
```

Then restart WSL: `wsl --shutdown`

### 2. Add Windows Firewall rules
Matter uses UDP port 5540 for device communication and UDP port 5353 for mDNS discovery. Windows Firewall blocks inbound traffic to WSL2 by default, so these ports must be explicitly allowed.

In an elevated PowerShell prompt:
```powershell
New-NetFirewallRule -DisplayName "Matter (TCP 5540)" -Direction Inbound -Protocol TCP -LocalPort 5540 -Action Allow
New-NetFirewallRule -DisplayName "Matter (UDP 5540)" -Direction Inbound -Protocol UDP -LocalPort 5540 -Action Allow
New-NetFirewallRule -DisplayName "Matter (UDP 5353)" -Direction Inbound -Protocol UDP -LocalPort 5353 -Action Allow
```

### 3. Install and run
```bash
bun install && bun run src
```

On first run, a QR code URL and manual pairing code are printed. Use these to commission the device in your smart home app.

Commissioning state persists to `~/.matter/signalrgb-bridge/` — no re-pairing needed after restarts.

### 4. Run on startup (via systemd user service)

  1. Create the service file (replace `<WINDOWS_USER>` and `<WSL_USER>` with your usernames):
```bash
mkdir -p ~/.config/systemd/user

cat > ~/.config/systemd/user/signalrgb-bridge.service << EOF
[Unit]
Description=SignalRGB Matter Bridge
After=network-online.target

[Service]
Type=simple
WorkingDirectory=/mnt/c/Users/<WINDOWS_USER>/Development/signalrgb-bridge
ExecStart=/home/<WSL_USER>/.bun/bin/bun run src/index.ts
Restart=on-failure
RestartSec=5

[Install]
WantedBy=default.target
EOF
```

  2. Enable and start:

```bash
systemctl --user daemon-reload
systemctl --user enable signalrgb-bridge
systemctl --user start signalrgb-bridge
```

  3. Enable lingering so the service starts without a login session:

```bash
sudo loginctl enable-linger $USER
```

  4. Check status / logs:

```bash
systemctl --user status signalrgb-bridge
journalctl --user -u signalrgb-bridge -f
```

> **Note:** WSL2 must be running for the service to work. If you have Docker Desktop set to start on login, it keeps WSL2 alive. Otherwise, add a Windows Task Scheduler task that runs `wsl.exe -d Ubuntu -- true` at logon.