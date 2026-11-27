# Tasks: Teletext Resurrection Engine

- [x] 1. Implement 40x24 Teletext page matrix encoder and `.tti` + JSON bundle exporter in `src/teletext_codec.mjs`.
- [x] 2. Implement 2x3 sixel mosaic block rasterizer (`0x20..0x3F`, `0x60..0x7F`) with lossless encode/decode round-trip.
- [x] 3. Implement extended Hamming 8/4 encoder, syndrome decoder, single-bit corrector, and bit-flip injector.
- [x] 4. Implement `src/ai_composer.mjs` with `LanguageModel` Prompt API, optional Gemini REST adapter, and zero-key offline fallback.
- [x] 5. Expose `compile_teletext_page`, `audit_hamming_frame`, and `export_tti_bundle` over MCP JSON-RPC in `server/mcp_teletext_server.mjs`.
- [x] 6. Verify all codec, Hamming, AI fallback, and MCP invariants via `tests/nocturne_loom.test.mjs`.
