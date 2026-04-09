# signalrgb-bridge

A Matter virtual light that bridges smart home ecosystems (Alexa, Google Home, Apple Home, Flic) to [SignalRGB](https://signalrgb.com) lighting.

## Setup
### Add Windows Firewall rules
Matter uses UDP port 5540 for device communication and UDP port 5353 for mDNS discovery. Windows Firewall blocks inbound traffic to WSL2 by default, so these ports must be explicitly allowed.

In an elevated PowerShell prompt:
```powershell
New-NetFirewallRule -DisplayName "Matter (TCP 5540)" -Direction Inbound -Protocol TCP -LocalPort 5540 -Action Allow
New-NetFirewallRule -DisplayName "Matter (UDP 5540)" -Direction Inbound -Protocol UDP -LocalPort 5540 -Action Allow
New-NetFirewallRule -DisplayName "Matter (UDP 5353)" -Direction Inbound -Protocol UDP -LocalPort 5353 -Action Allow
```
