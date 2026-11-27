# Nocturne Loom: 1980s World System Teletext Broadcast Studio (Kiroween 2026)

Resurrecting 1980s **CEEFAX / World System Teletext** (`40x24` mosaic packet framing with **Hamming 8/4** forward error correction) as a modern incident-status and runbook broadcast workstation, built end-to-end with **Kiro Spec-Driven Development** (`.kiro/specs/`, `.kiro/steering/`, `.kiro/hooks/`, and `.kiro/settings/mcp.json`).

## Quick Links & Zero-Login Local Play

- **Live Preview (GitHub Pages)**: https://inception-engine-systems.github.io/nocturne-loom/
- **Demo Video (1080p60 Walkthrough)**: `demo/nocturne_loom_demo.mp4`
- **Standalone Browser Studio**: Open `web/index.html` directly over HTTP (or run `npx serve .` and open `/web/`) with zero login and zero API keys required.
- **Automated Verification**: `npm test` (12 automated `node:test` assertions) and `npm run mcp:selftest`.

## Quick Start

```bash
npm test
npm run mcp:selftest
```

## Inspiration

During outages, modern status dashboards bury critical runbook commands under bloated charts and noisy alerts. In the 1980s, BBC CEEFAX and World System Teletext delivered crystal-clear, 40-column status bulletins across noisy broadcast airwaves inside a fixed `40x24` matrix protected by Hamming 8/4 parity nibbles. **Nocturne Loom** resurrects that resilient packet discipline for modern incident response and pairs it with a Midnight Phosphor CRT costume desk.

## What It Does

1. **40x24 Teletext Packet Compiler (`src/teletext_codec.mjs`)**: Transforms incident notes, severity codes, affected subsystems, and runbook steps into a strict `40x24` World System Teletext grid with 2x3 sixel mosaic block banners (`0x20..0x3F`, `0x60..0x7F`).
2. **Interactive Hamming 8/4 Bit-Flip Lab**: Encodes page headers into `[8,4,4]` extended Hamming codewords, injects single-bit channel noise on demand, and runs `correctHamming84()` to detect syndromes and heal corrupted nibbles live on screen.
3. **Hybrid Web AI + Offline Fallback (`src/ai_composer.mjs`)**: Compresses verbose incident narratives into crisp 40-column broadcasts via Chrome's built-in `window.LanguageModel` Prompt API (or optional Gemini REST adapter) and falls back deterministically offline with zero API keys.
4. **MCP Tool Server (`server/mcp_teletext_server.mjs`)**: Zero-dependency JSON-RPC 2.0 server wired via `.kiro/settings/mcp.json` exposing `compile_teletext_page`, `audit_hamming_frame`, and `export_tti_bundle`.
5. **Dual Export (`.tti` + `.json`)**: Downloads or copies genuine MRG Systems `.tti` teletext pages alongside structured JSON broadcast packets.

## Architecture & Kiro Workflow

- `.kiro/specs/teletext-resurrection/`: EARS requirements (`WHEN ... THE SYSTEM SHALL ...`), design spec, and completed task checklist for the Teletext codec and Hamming engine.
- `.kiro/specs/phosphor-costume-ui/`: EARS requirements, design tokens, and task checklist for the Midnight Phosphor CRT Broadcast Desk.
- `.kiro/steering/`: Always-included product, technical, and repository structure rules (`inclusion: always`).
- `.kiro/hooks/`: `PostFileSave` packet test runner and `Stop` layout/MCP audit hook.
- `.kiro/settings/mcp.json`: Registers `nocturne-loom-teletext` MCP tools directly for Kiro.
