# Design: Teletext Resurrection Engine

## Architecture
The resurrection core separates pure packet framing (`src/teletext_codec.mjs`), AI/deterministic editorial compilation (`src/ai_composer.mjs`), and an MCP JSON-RPC automation bridge (`server/mcp_teletext_server.mjs`).

### 1. Frame Geometry (`40x24`)
- Row 0: Broadcast header (`P100`, service callsign, UTC clock, Hamming protection badge).
- Rows 1-3: 2x3 sixel mosaic masthead and severity status bar.
- Rows 4-19: Incident summary, affected subsystems, and numbered runbook steps wrapped to 38-40 columns.
- Rows 20-23: Fastext color links (`RED`, `GREEN`, `YELLOW`, `CYAN`) and Hamming frame checksum footer.

### 2. Extended Hamming `[8,4,4]` Codec
Codewords pack `[d3, d2, d1, d0, p3, p2, p1, p0]` with parity equations:
- `p0 = d0 ^ d1 ^ d3`
- `p1 = d0 ^ d2 ^ d3`
- `p2 = d1 ^ d2 ^ d3`
- `p3 = d0 ^ d1 ^ d2 ^ d3 ^ p0 ^ p1 ^ p2`

Syndrome `(s0, s1, s2)` plus overall parity `s_all` uniquely identifies every single-bit flip across all 8 bit positions and flags any 2-bit burst error.

### 3. Hybrid Web AI + Deterministic Fallback
`composeIncidentBroadcast()` prioritizes:
1. Chrome Built-in `LanguageModel.create()` when available.
2. Optional Gemini REST endpoint when caller supplies an explicit endpoint/key.
3. Zero-key deterministic incident compiler producing clean 40x24 CEEFAX summaries.
