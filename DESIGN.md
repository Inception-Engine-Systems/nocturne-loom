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
- **Primary Ink (`--warm-bone`)**: `#F2EFE9` (Warm Bone, `>= 12:1` contrast on Obsidian Plum)
- **Secondary Ink (`--bone-muted`)**: `rgba(242, 239, 233, 0.72)`
- **Structural Hairline (`--hairline`)**: `rgba(242, 239, 233, 0.15)`

## 3. Typography (Display, Body & Telemetry)
- **Display Font**: `Syne` (Weights `600, 700, 800`, tight `-0.02em` tracking)
- **Editorial / Body Font**: `Fraunces` (Optical serif `500, 700` for human-readable slate guidance)
- **Telemetry / Tabular Mono**: `Azeret Mono` (`400, 500, 600, 700`, `font-variant-numeric: tabular-nums` for 40x24 CRT cells and Hamming hex nibbles)

## 4. Layout & Grid Schema
- **Mobile Portrait (`390 x 844`) & Tablet (`768 x 1024`)**:
  - Locked `100dvh` shell with compact 2-slot header (`<= 52px`), zero colliding center pills, and responsive segmented pane switcher (`Compose` | `CRT Monitor` | `Hamming Lab`) at `<= 900px` so the primary stage fills the viewport without vertical scrolling.
- **Desktop Studio (`1280 x 800` / `1920 x 1080`)**:
  - Asymmetric 2-column Broadcast Desk (`minmax(310px, 0.95fr) minmax(360px, 1.25fr)`), Fibonacci spacing (`4, 8, 13, 21, 34px`), and slide-over Packet Inspector & Settings drawers.

## 5. Elevation & Shadows
- Tactile `1px solid` structural hairlines (`rgba(242, 239, 233, 0.15)`), subtle radial phosphor bloom behind the CRT bezel, and high-contrast focal rings (`2px solid #C6F953`).

## 6. Shapes & Border Radii
- Shell & Panel Radii: `10px` to `12px`; Controls & Hamming Byte Cells: `6px` to `8px`; Parity Status Pill: `999px`.
- Touch Ergonomics: Every interactive button, Fastext key, Hamming cell, and drawer close trigger enforces `min-height: 44px; min-width: 44px` (`touch-action: manipulation`).

## 7. Motion Curves & Springs
- **Calibration Curve**: `cubic-bezier(0.22, 1, 0.36, 1)` (`180ms` compositor-only `transform` and `opacity`; zero `transition: all`, zero `scale(0)`).
- **Live Kinetic Layer**: Continuous `requestAnimationFrame` CRT phosphor scanline sweep and live Hamming parity visual feedback, honoring `@media (prefers-reduced-motion: reduce)`.

## 8. Brand Voice & Copy Guidelines
- Direct, warm, plain-English operational language. Zero internal diagnostics, zero em-dashes, and zero desktop-only hover instructions on touch screens.

## 9. Component Taxonomy
- **Masthead**: Brand lockup, live parity status pill, Packet Inspector trigger, Settings trigger.
- **Incident Broadcast Desk**: Page/Severity/Headline/Subsystems/Notes inputs, Sample & Compile actions, interactive Hamming 8/4 8-byte strip (click any byte to inject/inspect bit error).
- **40x24 Midnight Phosphor CRT**: Live `<canvas>` renderer with 2x3 sixel mosaic banner, pristine `activePreset = 'none'` first-time slate, and Fastext `[R][G][Y][C]` action rail.
- **Slide-Over Drawers & LocalStorage**: Packet Inspector (`.tti` + Hamming syndrome table), Settings (CRT scanline toggle, AI compiler mode, Reset Slate) persisted across reloads via `localStorage`.
