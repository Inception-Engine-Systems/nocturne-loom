import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  TELETEXT_COLS,
  TELETEXT_ROWS,
  encodeHamming84,
  correctHamming84,
  injectBitError,
  encodeHammingHeaderStream,
  auditHammingStream,
  encodeSixelMosaic,
  decodeSixelMosaic,
  rasterizeSixelCell,
  compileTeletextPage,
  exportTtiBundle,
} from '../src/teletext_codec.mjs';
import { composeIncidentBroadcast } from '../src/ai_composer.mjs';
import { handleJsonRpcRequest, runSelfTest } from '../server/mcp_teletext_server.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('mandatory .kiro directory tree exists and .gitignore keeps .kiro tracked', () => {
  const requiredKiroFiles = [
    '.kiro/specs/teletext-resurrection/requirements.md',
    '.kiro/specs/teletext-resurrection/design.md',
    '.kiro/specs/teletext-resurrection/tasks.md',
    '.kiro/specs/phosphor-costume-ui/requirements.md',
    '.kiro/specs/phosphor-costume-ui/design.md',
    '.kiro/specs/phosphor-costume-ui/tasks.md',
    '.kiro/steering/product.md',
    '.kiro/steering/tech.md',
    '.kiro/steering/structure.md',
    '.kiro/hooks/verify-teletext-packets.json',
    '.kiro/hooks/audit-ui-layout.json',
    '.kiro/settings/mcp.json',
  ];

  for (const rel of requiredKiroFiles) {
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `Missing Kiro artifact: ${rel}`);
  }

  const gitignore = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  assert.ok(!/^\.kiro\/?$/m.test(gitignore), '.gitignore must not ignore .kiro');
  assert.match(gitignore, /!\.kiro\//);
});

test('Kiro steering, EARS specs, hooks, and mcp.json declarations are valid and wired', () => {
  for (const name of ['product.md', 'tech.md', 'structure.md']) {
    const body = fs.readFileSync(path.join(ROOT, '.kiro/steering', name), 'utf8');
    assert.match(body, /inclusion:\s*always/);
  }
  const req = fs.readFileSync(path.join(ROOT, '.kiro/specs/teletext-resurrection/requirements.md'), 'utf8');
  assert.match(req, /WHEN .* THE SYSTEM SHALL/);

  const verifyHook = JSON.parse(fs.readFileSync(path.join(ROOT, '.kiro/hooks/verify-teletext-packets.json'), 'utf8'));
  const auditHook = JSON.parse(fs.readFileSync(path.join(ROOT, '.kiro/hooks/audit-ui-layout.json'), 'utf8'));
  assert.equal(verifyHook.when.type, 'postFileSave');
  assert.equal(auditHook.when.type, 'stop');
  assert.match(auditHook.then.command, /mcp_teletext_server\.mjs --selftest/);

  const mcpCfg = JSON.parse(fs.readFileSync(path.join(ROOT, '.kiro/settings/mcp.json'), 'utf8'));
  const srv = mcpCfg.mcpServers['nocturne-loom-teletext'];
  assert.equal(srv.command, 'node');
  assert.ok(fs.existsSync(path.join(ROOT, srv.args[0])));
});

test('compileTeletextPage enforces exact 40x24 matrix bounds under oversized inputs', () => {
  const page = compileTeletextPage({
    pageNumber: '999',
    serviceName: 'VERY_LONG_SERVICE_NAME_OVERFLOW',
    title: 'MASSIVE MULTI-REGION TRANSIT DEGRADATION ACROSS EDGE CLUSTERS',
    severity: 'SEV-1',
    summary:
      'Packet loss exceeded thresholds across multiple peering points while automated failover shifted active traffic toward secondary relays without dropping live sessions.',
    systems: ['EDGE-A', 'EDGE-B', 'REDIS-PRIMARY', 'BGP-CORE', 'DNS-AUTH'],
    runbookSteps: [
      'Drain degraded edge POPs immediately and inspect link saturation counters',
      'Verify Redis replica promotion lag remains under 150ms globally',
      'Confirm P99 latency returns below 90ms before closing incident',
    ],
  });

  assert.equal(page.rows.length, TELETEXT_ROWS);
  for (const row of page.rows) {
    assert.equal(row.length, TELETEXT_COLS);
  }
});

test('2x3 sixel mosaic codec maps all 64 patterns cleanly into 0x20..0x3F and 0x60..0x7F', () => {
  for (let bits = 0; bits < 64; bits += 1) {
    const encoded = encodeSixelMosaic(bits);
    assert.ok(
      (encoded >= 0x20 && encoded <= 0x3f) || (encoded >= 0x60 && encoded <= 0x7f),
      `Byte out of Teletext mosaic range: 0x${encoded.toString(16)}`,
    );
    const decoded = decodeSixelMosaic(encoded);
    assert.equal(decoded, bits);
    const grid = rasterizeSixelCell(decoded);
    assert.equal(grid.length, 3);
    assert.equal(grid[0].length, 2);
  }
});

test('Hamming 8/4 codec corrects every single-bit flip across all 16 nibbles and 8 bit positions', () => {
  for (let nibble = 0; nibble < 16; nibble += 1) {
    const encoded = encodeHamming84(nibble);
    const clean = correctHamming84(encoded);
    assert.equal(clean.nibble, nibble);
    assert.equal(clean.corrected, false);
    assert.equal(clean.doubleError, false);

    for (let bit = 0; bit < 8; bit += 1) {
      const corrupted = injectBitError(encoded, bit);
      const healed = correctHamming84(corrupted);
      assert.equal(healed.nibble, nibble, `Nibble ${nibble} bit ${bit} recovery failed`);
      assert.equal(healed.corrected, true);
      assert.equal(healed.doubleError, false);
      assert.equal(healed.errorBit, bit);
      assert.equal(healed.cleanByte, encoded);
    }
  }
});

test('Hamming 8/4 detects all 28 double-bit error pairs per codeword across all 16 nibbles', () => {
  let testedPairs = 0;
  for (let nibble = 0; nibble < 16; nibble += 1) {
    const encoded = encodeHamming84(nibble);
    for (let b1 = 0; b1 < 8; b1 += 1) {
      for (let b2 = b1 + 1; b2 < 8; b2 += 1) {
        const twoBitFault = injectBitError(injectBitError(encoded, b1), b2);
        const res = correctHamming84(twoBitFault);
        assert.equal(res.doubleError, true);
        assert.equal(res.valid, false);
        testedPairs += 1;
      }
    }
  }
  assert.equal(testedPairs, 448);
});

test('auditHammingStream reports clean and single-bit healed header streams', () => {
  const header = encodeHammingHeaderStream('204', '0003');
  const noisy = [...header];
  noisy[2] = injectBitError(noisy[2], 4);
  noisy[5] = injectBitError(noisy[5], 0);
  const report = auditHammingStream(noisy);
  assert.equal(report.correctedCount, 2);
  assert.equal(report.doubleErrorCount, 0);
  assert.equal(report.healthy, true);
});

test('exportTtiBundle outputs valid MRG .tti lines and structured JSON packet', () => {
  const page = compileTeletextPage({ pageNumber: '120', title: 'Cache Warmup' });
  const bundle = exportTtiBundle(page);
  assert.match(bundle.tti, /^DE,Cache Warmup/m);
  assert.match(bundle.tti, /^OL,0,P120/m);
  assert.match(bundle.tti, /^OL,23,/m);
  assert.equal(bundle.json.dimensions.cols, 40);
  assert.equal(bundle.json.dimensions.rows, 24);
});

test('ai_composer falls back deterministically offline with zero API keys', async () => {
  const out = await composeIncidentBroadcast({
    title: 'Queue Consumer Lag',
    severity: 'SEV-2',
    systems: 'QUEUE-A, WORKER-POOL',
    notes: 'Consumer lag climbed to 45k messages in region us-east.',
    languageModel: null,
  });
  assert.equal(out.source, 'deterministic-teletext-compiler');
  assert.equal(out.page.rows.length, 24);
  assert.ok(out.bundle.tti.includes('QUEUE-A'));
});

test('ai_composer integrates mocked window.LanguageModel cleanly and recovers from malformed JSON', async () => {
  let destroyed = false;
  const mockLanguageModel = {
    async availability() {
      return 'available';
    },
    async create() {
      return {
        async prompt() {
          return JSON.stringify({
            summary: 'Primary gateway saturated; traffic shifted cleanly to backup POP.',
            runbookSteps: ['Check POP telemetry', 'Verify BGP convergence', 'Confirm P99 < 80ms'],
          });
        },
        destroy() {
          destroyed = true;
        },
      };
    },
  };

  const out = await composeIncidentBroadcast({
    title: 'Gateway Burst',
    languageModel: mockLanguageModel,
  });
  assert.equal(out.source, 'on-device-languagemodel');
  assert.equal(destroyed, true);
  assert.ok(out.page.rows.some((r) => r.includes('Primary gateway saturated')));

  const brokenModel = {
    async availability() {
      return 'available';
    },
    async create() {
      return {
        async prompt() {
          return 'not-valid-json';
        },
        destroy() {},
      };
    },
  };
  const recovered = await composeIncidentBroadcast({
    title: 'Fallback Recovery',
    notes: 'Deterministic fallback ensures 40x24 resilience.',
    languageModel: brokenModel,
  });
  assert.equal(recovered.source, 'deterministic-teletext-compiler');
  assert.equal(recovered.page.rows.length, 24);
});

test('ai_composer supports optional Gemini REST adapter cleanly', async () => {
  const mockFetch = async () => ({
    ok: true,
    async json() {
      return {
        candidates: [
          {
            content: {
              parts: [
                {
                  text: '{"summary":"Transit fiber degraded; backup link active.","runbookSteps":["Verify BGP","Drain POP","Confirm TTL"]}',
                },
              ],
            },
          },
        ],
      };
    },
  });

  const out = await composeIncidentBroadcast({
    title: 'Fiber Cut',
    languageModel: null,
    geminiApiKey: 'demo-test-key',
    fetchImpl: mockFetch,
  });
  assert.equal(out.source, 'gemini-rest-adapter');
  assert.ok(out.page.rows.some((r) => r.includes('Transit fiber degraded')));
});

test('MCP JSON-RPC server completes initialize, tools/list, compile, audit, and export round-trip', () => {
  const list = handleJsonRpcRequest({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} });
  assert.equal(list.result.tools.length, 3);
  const self = runSelfTest();
  assert.equal(self.ok, true);
  assert.equal(self.rows, 24);
  assert.equal(self.correctedCount, 1);
});

test('MCP server executes real Content-Length framed stdio JSON-RPC over child process', async () => {
  const child = spawn('node', ['server/mcp_teletext_server.mjs'], {
    cwd: ROOT,
    stdio: ['pipe', 'pipe', 'pipe'],
  });

  const sendFramed = (payload) => {
    const body = Buffer.from(JSON.stringify(payload), 'utf8');
    child.stdin.write(`Content-Length: ${body.length}\r\n\r\n`);
    child.stdin.write(body);
  };

  const responses = await new Promise((resolve, reject) => {
    let buf = Buffer.alloc(0);
    const out = [];
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error('MCP stdio timeout'));
    }, 5000);

    child.stdout.on('data', (chunk) => {
      buf = Buffer.concat([buf, chunk]);
      while (true) {
        const str = buf.toString('utf8');
        const idx = str.indexOf('\r\n\r\n');
        if (idx === -1) break;
        const m = str.slice(0, idx).match(/Content-Length:\s*(\d+)/i);
        if (!m) break;
        const len = Number(m[1]);
        const bodyStart = Buffer.byteLength(str.slice(0, idx + 4), 'utf8');
        if (buf.length < bodyStart + len) break;
        const msg = JSON.parse(buf.slice(bodyStart, bodyStart + len).toString('utf8'));
        buf = buf.slice(bodyStart + len);
        out.push(msg);
        if (out.length === 2) {
          clearTimeout(timer);
          child.kill();
          resolve(out);
          break;
        }
      }
    });

    sendFramed({ jsonrpc: '2.0', id: 10, method: 'initialize', params: {} });
    sendFramed({
      jsonrpc: '2.0',
      id: 11,
      method: 'tools/call',
      params: {
        name: 'compile_teletext_page',
        arguments: { pageNumber: '250', title: 'Stdio Framing Check', severity: 'SEV-1' },
      },
    });
  });

  assert.equal(responses[0].id, 10);
  assert.equal(responses[0].result.serverInfo.name, 'nocturne-loom-teletext');
  assert.equal(responses[1].id, 11);
  assert.equal(responses[1].result.structuredContent.rows.length, 24);
});

test('Midnight Phosphor UI boots in pristine activePreset = none first-time slate with Fastext & zero-scroll CSS', () => {
  const appSource = fs.readFileSync(path.join(ROOT, 'web/app.mjs'), 'utf8');
  const htmlSource = fs.readFileSync(path.join(ROOT, 'web/index.html'), 'utf8');
  assert.match(appSource, /activePreset:\s*'none'/);
  assert.match(htmlSource, /Load Sample Broadcast/);
  assert.match(htmlSource, /fastextRedBtn/);
  assert.match(htmlSource, /syndromeTableBody/);
  assert.match(htmlSource, /height:\s*100dvh/);
});
