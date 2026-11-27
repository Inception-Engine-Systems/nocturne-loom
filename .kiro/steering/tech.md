---
inclusion: always
---

# Technical Steering: Nocturne Loom

## Stack & Runtime
- Pure ES Modules (`"type": "module"`, Node.js `>=20.0.0`) with zero external npm dependencies.
- Built-in `node --test` suite (`tests/nocturne_loom.test.mjs`) validating codec geometry, Hamming 8/4 single-bit correction, double-bit detection, Web AI fallback, and MCP JSON-RPC tools.
- Zero-dependency MCP server (`server/mcp_teletext_server.mjs`) speaking JSON-RPC 2.0 over `stdio` and exposing `--selftest`.

## UI Constraints
- Lock desktop layout to `100dvh` (`overflow: hidden`) and adapt cleanly under `900px` with `@media (max-width: 900px)` and `@container`.
- Keep all CSS transitions compositor-only (`transform`, `opacity`, `<= 180ms`), never `transition: all` or `scale(0)`.
- Enforce `>= 44px` interactive targets and `min-width: 0` on header flex/grid children.
