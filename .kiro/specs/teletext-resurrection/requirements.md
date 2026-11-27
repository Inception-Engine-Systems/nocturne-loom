# Requirements: Teletext Resurrection Engine

## Introduction
Nocturne Loom resurrects 1980s World System Teletext (CEEFAX 40x24 mosaic packet broadcasting with Hamming 8/4 forward error correction) as a deterministic incident-status and runbook broadcast compiler.

## Requirements (EARS Notation)

### Requirement 1: Fixed 40x24 Page Matrix
1. WHEN an operator supplies an incident title, service list, severity, and runbook steps, THE SYSTEM SHALL compile a deterministic 24-row by 40-column character matrix matching World System Teletext Level 1 geometry.
2. WHEN any input line exceeds 40 columns, THE SYSTEM SHALL wrap or truncate cleanly without overflowing row boundaries or corrupting control attributes.

### Requirement 2: 2x3 Sixel Mosaic Graphics
1. WHEN encoding a 2x3 monochrome cell bitmask (0 through 63), THE SYSTEM SHALL emit a valid Teletext mosaic byte in the range `0x20..0x3F` or `0x60..0x7F` preserving separated bit 5.
2. WHEN decoding any emitted mosaic byte, THE SYSTEM SHALL reconstruct the exact 6-cell bitmask losslessly.

### Requirement 3: Extended Hamming 8/4 Forward Error Correction
1. WHEN encoding a 4-bit header or page-address nibble, THE SYSTEM SHALL emit an 8-bit extended Hamming `[8,4,4]` codeword with overall even parity.
2. WHEN a single bit is flipped in any encoded Hamming 8/4 byte, THE SYSTEM SHALL detect the syndrome and recover the original 4-bit nibble (`corrected: true`, `doubleError: false`).
3. WHEN two bits are flipped in an encoded Hamming 8/4 byte, THE SYSTEM SHALL flag `doubleError: true` rather than returning silent corruption.

### Requirement 4: Offline-First Broadcast Compilation and Export
1. WHEN `window.LanguageModel` or an optional Gemini endpoint is unavailable, THE SYSTEM SHALL deterministically compile incident narratives into 40x24 Teletext pages offline with zero API keys or login.
2. WHEN exporting a broadcast frame, THE SYSTEM SHALL produce both a `.tti` (MRG Teletext Page) file and a structured `.json` packet bundle.
