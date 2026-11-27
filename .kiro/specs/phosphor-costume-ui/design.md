# Design: Midnight Phosphor Costume UI

## Visual Costume System
- **Obsidian Plum (`#130E18`)** deep cathode backdrop with subtle phosphor noise grain and radial CRT bloom.
- **Smoked Velvet (`#1D1526`)** modular desk surfaces framed by crisp 1px hairline dividers.
- **Phosphor Lime (`#C6F953`)** primary live signal accent and single dominant CTA (`Compile & Broadcast`).
- **Signal Coral (`#FF6B57`)** alert and bit-flip corruption indicator.
- **Warm Bone (`#F2EFE9`)** high-contrast editorial ink.

## Typography & Cadence
- Display: `Syne`
- Editorial Serif: `Fraunces`
- Teletext / Telemetry Mono: `Azeret Mono`
- Spacing Scale: Fibonacci (`8px`, `13px`, `21px`, `34px`)

## Modular Layout
- **Top Broadcast Masthead**: `min-width: 0` brand lockup, frame parity status badge, and drawer triggers (Settings, Packet Inspector).
- **Left Composition Console**: Incident form, AI/Offline compiler trigger, 1-click `"Load Sample Broadcast"` button, and Hamming fault injection/healing controls.
- **Right Live CRT Monitor**: `requestAnimationFrame` `<canvas>` rendering 40x24 cells, 2x3 sixel mosaics, subtle phosphor glow, and scanline sweep.
- **Bottom Export Rail**: `.tti` and `.json` download/copy actions plus live status telemetry.
