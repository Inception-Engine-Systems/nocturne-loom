# Requirements: Midnight Phosphor Costume UI

## Introduction
The Midnight Phosphor Broadcast Desk pairs 1980s CRT Teletext tactility with a modern zero-scroll (`100dvh`) editorial workstation tailored for the Kiroween Costume Contest track.

## Requirements (EARS Notation)

### Requirement 1: Pristine First-Time Slate
1. WHEN the application loads for the first time, THE SYSTEM SHALL initialize with `activePreset = 'none'` and display an uncluttered broadcast desk ready for input or a single-click `"Load Sample Broadcast"` trigger.
2. WHEN the user clicks `"Load Sample Broadcast"`, THE SYSTEM SHALL populate a complete incident runbook and immediately render the live 40x24 CRT phosphor canvas.

### Requirement 2: Zero-Scroll Viewport Fit & Responsive Adaptation
1. WHEN viewed on desktop (`1440x900`) or mobile (`360x640` / `390x844`), THE SYSTEM SHALL lock the workspace to `100dvh` with `overflow: hidden` on desktop and responsive single-column stacking below `900px`.
2. WHEN header titles or status pills narrow on mobile viewports, THE SYSTEM SHALL enforce `min-width: 0` containment so text truncates cleanly without overlapping controls.

### Requirement 3: Interactive Hamming Bit-Flip Lab & Live CRT Canvas
1. WHEN the user triggers `"Inject Bit-Flip Noise"`, THE SYSTEM SHALL corrupt random bits in the Hamming 8/4 page header stream and highlight detected parity faults on the live CRT canvas.
2. WHEN the user triggers `"Heal Hamming Frame"`, THE SYSTEM SHALL run `correctHamming84` across the corrupted stream and display exact recovered nibbles and bit positions.

### Requirement 4: Accessible Tactile Motion & Ergonomics
1. WHEN animating drawers, buttons, or CRT scanlines, THE SYSTEM SHALL restrict CSS transitions to `transform` and `opacity` at `180ms` and maintain `>= 44px` minimum touch target sizes.
