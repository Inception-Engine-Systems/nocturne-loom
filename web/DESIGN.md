# DESIGN.md - Nocturne Loom (`nocturne-loom`)

## 1. Overview & Brand Purpose
- **Plan ID**: `DP-NOCTURNE-LOOM-77a17e6a`
- **Intent**: 1980s World System Teletext (CEEFAX 40x24 mosaic packet framing + Hamming 8/4 error correction) incident-status and runbook broadcast studio.
- **Scroll & Stage Architecture**: `zero_scroll_paged` (Locked `100dvh` viewport across phone, tablet, and desktop; zero vertical page scroll).

## 2. Color Palette & Functional Tints
- **Canvas Ground (`--plum-obsidian`)**: `#130E18` (Obsidian Plum)
- **Surface Elevated (`--velvet-smoked`)**: `#1D1526` (Smoked Velvet)
- **Raised Control (`--velvet-raised`)**: `#261C32`
- **Primary Accent (`--phosphor-lime`)**: `#C6F953` (Phosphor Lime)
- **Fault / Alert Accent (`--signal-coral`)**: `#FF6B57` (Signal Coral)
- **Primary Ink (`--warm-bone`)**: `#F2EFE9` (Warm Bone)
- **Secondary Ink (`--bone-muted`)**: `rgba(242, 239, 233, 0.72)`
- **Structural Hairline (`--hairline`)**: `rgba(242, 239, 233, 0.15)`

## 3. Typography (Display, Body & Telemetry)
- **Display Font**: `Syne` (`600, 700, 800`)
- **Editorial / Body Font**: `Fraunces` (`500, 700`)
- **Telemetry / Tabular Mono**: `Azeret Mono` (`400, 500, 600, 700`, `tabular-nums`)

## 4. Layout & Grid Schema
- **Mobile Portrait (`390 x 844`) & Tablet (`768 x 1024`)**:
  - Locked `100dvh` shell with compact header (`<= 52px`) and responsive segmented pane switcher (`Compose` | `CRT Monitor` | `Hamming Lab`) at `<= 900px`.
- **Desktop Studio (`1280 x 800` / `1920 x 1080`)**:
  - Asymmetric 2-column Broadcast Desk (`minmax(310px, 0.95fr) minmax(360px, 1.25fr)`), Fibonacci spacing (`4, 8, 13, 21, 34px`), and slide-over Packet Inspector & Settings drawers.

## 5. Elevation & Shadows
- Hairline `1px solid` structural borders, subtle radial phosphor bloom behind the CRT bezel, and `2px solid #C6F953` focus indicators.

## 6. Shapes & Border Radii
- Shell & Panel Radii: `10px` to `12px`; Controls & Hamming Byte Cells: `6px` to `8px`; Parity Pill: `999px`.
- Touch Ergonomics: Minimum `44x44px` hit targets on all buttons, Fastext keys, Hamming byte cells, and drawer triggers.

## 7. Motion Curves & Springs
- **Calibration Curve**: `cubic-bezier(0.22, 1, 0.36, 1)` (`180ms` compositor-only `transform` and `opacity`).
- **Live Kinetic Layer**: `requestAnimationFrame` CRT phosphor scanline sweep and Hamming parity indicators, honoring `prefers-reduced-motion`.

## 8. Brand Voice & Copy Guidelines
- Direct, warm, plain-English copy. Zero internal jargon, zero em-dashes, and zero desktop keyboard hints on touch viewports.

## 9. Component Taxonomy
- **Masthead**: Brand lockup, live parity pill, Packet Inspector button, Settings button.
- **Incident Broadcast Desk**: Form composer, Sample/Compile actions, clickable Hamming 8/4 8-byte strip.
- **40x24 Midnight Phosphor CRT**: Live `<canvas>` display, 2x3 sixel mosaic banner, clean `activePreset = 'none'` first-time slate, Fastext `[R][G][Y][C]` rail.
- **Slide-Over Drawers & Persistence**: Packet Inspector (`.tti` + Hamming syndrome table), Settings (`localStorage` persisted scanline & compiler mode, Reset Slate).
