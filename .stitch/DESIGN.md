# Design System: Doona — Ghost Matrix Neon-Synth HUD
**Skill:** stitch-design-taste

---

## Configuration — Set Your Style

| Dial | Level | Description |
|------|-------|-------------|
| **Creativity** | `9` | High-impact Ghost-in-the-Shell / Blade Runner holographic cyberpunk deck: floating bottom polygon Cyber-Dock, diagonal 22px CNC-chamfered obsidian glass panels, dual-beam neon cyan & supernova pink synth waveforms, and hexagonal routing pulse radar. |
| **Density** | `8` | Cockpit-dense OpenWrt eBPF transparent-proxy telemetry console with oversized digital `Orbitron` throughput readouts and `JetBrains Mono` `tabular-nums` on every latency, packet velocity, IP/port, and rule counter. |
| **Variance** | `8` | Asymmetric `8.2 : 3.8` holographic deck splits, floating bottom command dock instead of a traditional left sidebar, and zero 3-column equal card rows. |
| **Motion Intent** | `7` | Fluid holographic scan sweeps, glowing neon path pulses, and crisp spring-physics dock/tab transitions (`transform` & `opacity` only, 60fps GPU-accelerated). |

---

## 1. Visual Theme & Atmosphere
A breathtaking, personal-edition **Ghost Matrix Neon-Synth Cyberpunk HUD** crafted for an OpenWrt Linux eBPF transparent-proxy and packet-routing deck (`honk` `:9527`). Traditional corporate admin sidebars and dull rectangular grey cards are completely abolished in favor of an immersive holographic neural command cockpit.

The canvas rests on an **Abyssal Obsidian Void** (`#05050D`) etched with a subtle `44px` translucent perspective cyber-grid and soft atmospheric radial bloom (`rgba(157, 78, 221, 0.16)` ultraviolet & `rgba(0, 245, 212, 0.12)` ghost cyan). Modular telemetry decks float above the grid in **Translucent Obsidian Holo-Glass** (`#0D0C1C` / `rgba(13, 12, 28, 0.84)`) with sharp **45-degree diagonal chamfered corners** (`clip-path` polygon cut-corners on top-right and bottom-left) and crisp `1px` neon hairline borders. Navigation lives inside a **Floating Bottom Holographic Cyber-Dock** paired with a slim `46px` **Top Telemetry Ribbon** flanked by `4px` Ghost Cyan (left) and Supernova Pink (right) laser end-caps.

---

## 2. Color Palette & Roles

### Abyssal Obsidian Surfaces
- **Abyssal Void** (`#05050D`) — Primary background canvas overlaid with faint `44px` holographic grid lines (`rgba(0, 245, 212, 0.05)` and `rgba(157, 78, 221, 0.06)`).
- **Obsidian Holo-Glass** (`#0D0C1C`) — Primary chamfered modular container fill (`rgba(13, 12, 28, 0.84)`), carrying subtle inner holographic ambient depth (`inset 0 0 32px rgba(157, 78, 221, 0.08)`).
- **Deep Cyber Well** (`#080814`) — Inset terminal cavities, node matrix cards, KPI micro-cells, and CodeMirror `dae` editor wells.
- **Elevated Synth Track** (`#15142B`) — Hovered rows, segmented mode selector wells, and active table headers.

### Neon Cyberpunk Holographic Accents
- **Ghost Laser Cyan** (`#00F5D4`) — Primary holographic signature color: active Cyber-Dock underline & glow, downlink (`RX`) neon waveform trace, primary HUD borders (`rgba(0, 245, 212, 0.3)`), active proxy node lock, and low-latency (`< 60ms`) readouts. Solid `#00F5D4` buttons use `#05050D` pitch-dark ink (`14.6:1` contrast).
- **Supernova Neon Pink** (`#FF2A85`) — High-energy counter-accent: active routing mode trigger (`linear-gradient(90deg, #FF2A85, #9D4EDD)` with crisp `#F4F6FF` text), uplink (`TX`) plasma waveform trace, blocked/rejected ICE rules, timeout states, and secondary HUD section headers (`rgba(255, 42, 133, 0.42)`).
- **Ultraviolet Holo-Pulse** (`#9D4EDD` / `#D0A9FF`) — Structural sub-panel borders (`rgba(157, 78, 221, 0.32)`), protocol badges (`VLESS`, `HY2`, `TUIC`, `ANYTLS`), medium-latency readouts, and gradient bridge.

### Holographic Typography Ink
- **Starlight White** (`#F4F6FF`) — Primary headings, node titles, active dock labels, and core metrics.
- **Cyber Lavender-Slate** (`#8D92B8`) — Secondary technical descriptions, domain metadata, inactive dock tabs, and table labels.
- **Muted Matrix Indigo** (`#4A4E74`) — Graticule coordinates, disabled states, and subtle dividers.

---

## 3. Typography Rules
- **Futuristic Display & Speedometer Numerals:** `Orbitron` (weights `600–800`, letter-spacing `0.06em`–`0.14em`). Used for the `GHOST // DOONA` brand lockup, giant hero downlink/uplink Mbps readouts (`2.5rem`–`2.75rem`), and proxy node `ms` latency badges.
- **Technical Headers & CJK Interface Copy:** `Noto Sans SC` paired with `Space Grotesk` (weights `400–700`, line-height `1.45`). Clean, sharp readability for Chinese and English routing rules, policy groups, and configuration controls.
- **Live Packet Telemetry & `dae` Code:** `JetBrains Mono` (weights `400–700`, `font-variant-numeric: tabular-nums` mandatory). Used for 100% of IPv4/IPv6 endpoints, ports, PPS counters, DNS `P50`/`P95`, section `// HEADER` prefixes, Floating Cyber-Dock tabs, and CodeMirror `dae` source code.
- **Banned Fonts:** `Inter`, `Roboto`, `Arial`, and all serif fonts are strictly BANNED.

---

## 4. Component Stylings
- **45° Chamfered Holo-Glass Panels:**
  - Every major deck uses diagonal polygon chamfered corners (`clip-path: polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px))`), `#0D0C1C` translucent fill, and a `1px` Ghost Cyan (`rgba(0, 245, 212, 0.28)`) or Supernova Pink (`rgba(255, 42, 133, 0.42)`) border.
  - Section headers (`36px` height) start with `//` monospace prefixes (e.g., `// OUTBOUND NODE MATRIX`, `// ROUTING PULSE RADAR`, `// NEURAL STREAM INTERCEPTOR`) over a subtle horizontal neon gradient wash.
- **Floating Bottom Holographic Cyber-Dock (Primary Navigation):**
  - Replaces traditional left sidebars completely! Centered fixed at bottom (`height: 52px`), hexagonal/pointed-end `clip-path` blade housing the core modules (`◈ 活动全息舱`, `⇄ 实时连接`, `❖ 分流星图`, `⚡ 策略与节点`, `⛨ 规则与 DNS`, `⌘ 内核编辑器`, `⚙ 系统终端`), with a `2px` glowing `#00F5D4` active underline and dual cyan/pink ambient halo.
- **Slim Top Telemetry Ribbon (`46px`):**
  - Left side displays `GHOST // DOONA` gradient wordmark + live `[ eBPF TPROXY · OPENWRT 25.12 ]` lock indicator; right side houses skewed parallelogram routing mode triggers (`RULE // 智能分流`, `GLOBAL // 全域代理`, `DIRECT // 物理直连`) and the `⟳ RELOAD ENGINE` button.
- **Dual-Beam Synth Spectrum & Hexagonal Pulse Radar:**
  - Smooth cubic-bezier glowing `#00F5D4` (RX) and `#FF2A85` (TX) waveforms with vertical neon gradient fills over dashed horizon gridlines, paired with hexagonal multi-axis radar polygons for traffic distribution across policy groups.
- **Chamfered Proxy Node Cards:**
  - Top-right `14px` cut-corner `#080814` cards with ultraviolet protocol badges (`HY2`, `VLESS`, `TUIC`), redacted subscription hostnames (never exposing secret tokens in hover tooltips), and bold `Orbitron` latency numbers on the right; selected node lights up with `#00F5D4` border & cyan-violet gradient wash.

---

## 5. Layout Principles
- **No Left Sidebar — Full-Width Holographic Stage:**
  - Every screen maximizes horizontal cockpit immersion between the `46px` Top Telemetry Ribbon and the `52px` Floating Bottom Cyber-Dock (`padding-bottom: 84px` safe clearance so the dock never covers content).
- **Asymmetric `8.2 : 3.8` & `7 : 5` Cyber-Deck Grids:**
  - Activity cockpit pairs an `8.2fr` left hero stack (Giant Dual-Rate Synth Waveform Deck on top + `4.5 : 5.5` Hexagonal Radar & Live SSE Stream Interceptor below) with a `3.8fr` right vertical Outbound Node Matrix.
  - Connections, Flows, Nodes, Rules, DNS, and Config screens use asymmetric split holographic decks (e.g., interactive topology/editor main bay + right-hand inspector/diagnostics blade) — strictly NO boring 3-equal-column SaaS card grids.
- **Zero Text Wrapping or Overlap:**
  - Dock buttons, mode switches, and latency badges enforce `white-space: nowrap` and dedicated grid tracks; full-height shells use `min-h-[100dvh]`.

---

## 6. Responsive Rules
- **Mobile & Compact Viewports (`< 768px`):**
  - Asymmetric multi-column decks collapse cleanly into a single-column vertical stack (`gap: 12px`, `padding: 12px 12px 84px 12px`) with zero horizontal overflow.
  - Floating Bottom Cyber-Dock becomes horizontally scrollable with `44px` minimum touch targets so all routes remain thumb-reachable on phones.

---

## 7. Motion & Interaction (Code-Phase Intent)
- **Holographic Spring Transitions:** Active dock indicators, skewed mode switches, and node selection cards animate with crisp spring damping (`cubic-bezier(0.22, 1, 0.36, 1)`, `180ms`).
- **Live Cyber-Pulse Micro-Loops:** Active waveform endpoints, radar vertices, and `SSE LIVE` badges pulse subtly via GPU-accelerated `opacity` and `transform` only (`prefers-reduced-motion` respected).

---

## 8. Anti-Patterns (Strictly Banned)
- NO traditional left vertical admin sidebar, NO plain white/grey SaaS cards, and NO Rosé Pine remnants or multiple theme switchers — **one unified Ghost Matrix Neon-Synth identity**.
- NO `Inter` font and NO serif fonts.
- NO unredacted subscription URLs in hover tooltips.
- NO 3-column equal card rows and NO overlapping or clipped text labels.
