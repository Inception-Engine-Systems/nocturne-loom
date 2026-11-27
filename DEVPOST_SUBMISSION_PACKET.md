# Devpost Submission Packet: Kiroween 2026 (Nocturne Loom)

- **Event**: Kiroween Hackathon (`$100,000` Prize Pool)
- **Tracks**: **Resurrection** + **Costume Contest**
- **Project Title**: `Nocturne Loom`
- **Tagline**: Resurrecting 1980s World System Teletext (40x24 CEEFAX mosaic framing + Hamming 8/4 parity) as a Midnight Phosphor incident-status and runbook broadcast studio built via Kiro Spec-Driven Development.
- **Live Preview URL**: https://inception-engine-systems.github.io/nocturne-loom/
- **Demo Video (1080p60 Walkthrough)**: `demo/nocturne_loom_demo.mp4`
- **GitHub Repository**: https://github.com/Inception-Engine-Systems/nocturne-loom

---

## Copy-Paste Devpost Submission Copy

### Inspiration
When production systems degrade, modern observability dashboards often overwhelm responders with slow charts and multi-megabyte bundles. In 1974-1988, BBC CEEFAX and World System Teletext solved low-bandwidth, high-noise broadcasting with a strict `40x24` character frame, `2x3` sixel mosaic graphics, and Hamming 8/4 forward error correction that healed single-bit transmission corruption in real time. Nocturne Loom resurrects that 1980s broadcast grammar for modern incident command under a custom Midnight Phosphor CRT costume.

### What It Does
- **Zero-Login Broadcast Studio (`web/index.html` + `web/app.mjs`)**: Opens in a pristine first-time slate (`activePreset = 'none'`) where operators can type any outage note or click **Load Sample Broadcast** for an instant live CRT render.
- **Real 40x24 Codec + 2x3 Sixel Mosaics (`src/teletext_codec.mjs`)**: Compiles incident metadata into an authentic 24-row by 40-column Teletext page with 6-bit mosaic blocks (`0x20..0x3F`, `0x60..0x7F`) and Fastext navigation links.
- **Live Hamming 8/4 Noise Injector & Healer**: Encodes page headers into `[8,4,4]` extended Hamming bytes, lets judges inject single-bit channel flips, and executes syndrome decoding (`correctHamming84`) to recover exact nibbles.
- **On-Device Web AI + Offline Compiler (`src/ai_composer.mjs`)**: Uses Chrome's built-in `window.LanguageModel` Prompt API (with an optional Gemini REST adapter) and guarantees an instant deterministic offline fallback with zero API keys or logins.
- **Native `.tti` & `.json` Broadcast Export**: Exports standard MRG `.tti` Teletext files and JSON packet bundles in one click.

### How We Built It
We built Nocturne Loom from scratch using Kiro Spec-Driven Development:
1. **EARS Specifications (`.kiro/specs/`)**: Locked formal `WHEN ... THE SYSTEM SHALL ...` requirements, architecture designs, and task checklists across `teletext-resurrection` and `phosphor-costume-ui`.
2. **Always-On Steering (`.kiro/steering/`)**: Defined product, technical, and repository structure guardrails (`inclusion: always`) covering 40x24 bounds, `[8,4,4]` Hamming parity, and `100dvh` zero-scroll viewport discipline.
3. **Kiro Agent Hooks & MCP Server (`.kiro/hooks/`, `.kiro/settings/mcp.json`, `server/mcp_teletext_server.mjs`)**: Wired `PostFileSave` and `Stop` verification hooks alongside a zero-dependency JSON-RPC 2.0 MCP server exposing `compile_teletext_page`, `audit_hamming_frame`, and `export_tti_bundle`.
4. **Midnight Phosphor Costume UI**: Crafted a bespoke Obsidian Plum (`#130E18`), Smoked Velvet (`#1D1526`), Phosphor Lime (`#C6F953`), Signal Coral (`#FF6B57`), and Warm Bone (`#F2EFE9`) studio with `Syne`, `Fraunces`, and `Azeret Mono` typography and a live `requestAnimationFrame` CRT `<canvas>` renderer.

### Quick Start
```bash
git clone https://github.com/Inception-Engine-Systems/nocturne-loom.git
cd nocturne-loom
npm test
npm run mcp:selftest
```

### Architecture
- `src/teletext_codec.mjs`: Pure ES module implementing `40x24` frame compilation, `2x3` sixel mosaic encoding/decoding, extended Hamming `[8,4,4]` encoding/correction, and `.tti` + JSON bundle serialization.
- `src/ai_composer.mjs`: Hybrid `LanguageModel` / optional Gemini / deterministic incident-to-Teletext compiler.
- `server/mcp_teletext_server.mjs`: Zero-dependency MCP JSON-RPC stdio server with `--selftest` verification.
- `web/index.html` & `web/app.mjs`: `100dvh` responsive Midnight Phosphor Broadcast Desk with live CRT `<canvas>`, Hamming fault lab, and Packet Inspector & Settings drawers.
- `tests/nocturne_loom.test.mjs`: Automated `node:test` verification suite covering `.kiro/` hygiene, codec bounds, Hamming recovery, AI fallback, and MCP round-trip.

### Built With
`kiro`, `teletext`, `mcp`, `languagemodel`, `gemini`, `javascript`, `html5`, `css3`, `canvas`, `node-js`

### Transparency & Tooling Disclosure
Built by Justin Aharoni (`@jaharoni`) for Kiroween 2026 using Kiro Spec-Driven Development and automated verification tooling. Released under the MIT License.
