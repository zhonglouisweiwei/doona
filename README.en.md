<div align="center">

# GHOST // DOONA

**Ghost Matrix Neon-Synth HUD web cockpit for the [honk](https://github.com/daeuniverse/honk) Linux eBPF transparent-proxy engine.**

[简体中文](README.md) / English

[Screenshots](#screenshots) / [Highlights](#highlights) / [OpenWrt Deployment](#openwrt-deployment) / [Development](#development) / [License](#license)

</div>

Doona (Ghost Matrix Edition) is a static web console built for the `honk` native API (`/api/v1`). It replaces traditional admin sidebars and multi-theme bloat with a singular **Top Telemetry Ribbon + Floating Bottom Cyber-Dock** holographic HUD, delivering live dual-beam throughput waveforms, flow topology maps, redacted subscription management, routing rule simulation, and `dae` configuration validation within strict OpenWrt flash size budgets.

![Activity Cockpit](docs/screenshots/01-activity-cockpit.png)

## Screenshots

### 1. Flow Topology & Live Session Stream

![Flows Topology](docs/screenshots/02-flows-topology.png)

![Live Connections](docs/screenshots/03-live-connections.png)

### 2. Redacted Subscriptions, Nodes & Policy Groups

![Nodes and Subscriptions](docs/screenshots/04-nodes-subscriptions.png)

![Policy Groups](docs/screenshots/05-policy-groups.png)

### 3. Routing Rules & DNS Telemetry

![Routing Rules](docs/screenshots/06-routing-rules.png)

![DNS Telemetry](docs/screenshots/07-dns-telemetry.png)

### 4. `dae` Kernel Config Editor, Live Logs & Settings

![Configuration Editor](docs/screenshots/08-config-editor.png)

![Live Logs](docs/screenshots/09-live-logs.png)

![System Settings](docs/screenshots/10-system-settings.png)

### 5. Responsive Mobile Cyber-Dock

<div align="center">
  <img src="docs/screenshots/11-mobile-cyber-dock.png" width="390" alt="Mobile Cyber-Dock">
</div>

## Highlights

- **Unified Ghost Matrix Neon-Synth HUD**: Abyssal obsidian grid, 45-degree chamfered holo-glass panels, glowing cyan/pink synth waveforms, and zero external CDN font requests for air-gapped LAN routers.
- **Credential & Diagnostics Hardening**: Subscription hover tooltips expose hostnames only; exported diagnostics scrub all proxy links and strip HTTP/HTTPS URLs to `origin`.
- **Resilient Live Streams**: Automatic low-frequency polling fallback on SSE disconnect and `Last-Event-ID` cursor continuity across log tab switches.

## OpenWrt Deployment

Build static assets locally and copy `dist/` to `/usr/share/doona` on your OpenWrt router:

```bash
pnpm install && pnpm build
scp -O -r dist/* root@<router-ip>:/usr/share/doona/
```

Set `ui: '/usr/share/doona'` under `experimental.native_api` in `/etc/honk/config.dae`, then run `/etc/init.d/honk restart`.

## Development

```bash
pnpm install
pnpm dev --host 127.0.0.1
pnpm check && pnpm build && pnpm check:size
```

## License

[GPL-3.0-only](LICENSE). Built upon [Zakkaus/doona](https://github.com/Zakkaus/doona) for [daeuniverse/honk](https://github.com/daeuniverse/honk).
