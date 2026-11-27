---
inclusion: always
---

# Repository Structure Steering: Nocturne Loom

- `.kiro/specs/`: EARS requirements, architecture designs, and task checklists (`teletext-resurrection`, `phosphor-costume-ui`).
- `.kiro/steering/`: Always-included product, technical, and repository structure rules.
- `.kiro/hooks/`: Automated Kiro agent hooks (`verify-teletext-packets.json`, `audit-ui-layout.json`).
- `.kiro/settings/mcp.json`: MCP server configuration wiring `server/mcp_teletext_server.mjs`.
- `src/teletext_codec.mjs`: 40x24 matrix encoder, 2x3 sixel mosaic codec, extended Hamming 8/4 FEC, and `.tti` / JSON exporter.
- `src/ai_composer.mjs`: Chrome `LanguageModel` + optional Gemini REST + zero-key deterministic fallback compiler.
- `server/mcp_teletext_server.mjs`: Zero-dependency MCP JSON-RPC server.
- `web/index.html` & `web/app.mjs`: Midnight Phosphor Broadcast Desk UI and CRT `<canvas>` renderer.
- `tests/nocturne_loom.test.mjs`: Automated `node:test` verification suite.
