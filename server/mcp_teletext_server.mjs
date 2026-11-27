#!/usr/bin/env node
/**
 * Nocturne Loom Zero-Dependency MCP JSON-RPC 2.0 Server
 * Exposes:
 *  - compile_teletext_page
 *  - audit_hamming_frame
 *  - export_tti_bundle
 */

import { pathToFileURL } from 'node:url';
import {
  compileTeletextPage,
  auditHammingStream,
  exportTtiBundle,
  encodeHammingHeaderStream,
  injectBitError,
} from '../src/teletext_codec.mjs';

export const MCP_TOOLS = [
  {
    name: 'compile_teletext_page',
    description: 'Compile an incident title, severity, systems, and runbook into a 40x24 World System Teletext frame with Hamming 8/4 header bytes.',
    inputSchema: {
      type: 'object',
      properties: {
        pageNumber: { type: 'string' },
        serviceName: { type: 'string' },
        title: { type: 'string' },
        severity: { type: 'string' },
        summary: { type: 'string' },
        systems: { type: 'array', items: { type: 'string' } },
        runbookSteps: { type: 'array', items: { type: 'string' } },
      },
      required: ['title'],
    },
  },
  {
    name: 'audit_hamming_frame',
    description: 'Audit and single-bit heal an array of 8-bit Hamming 8/4 Teletext header bytes.',
    inputSchema: {
      type: 'object',
      properties: {
        bytes: { type: 'array', items: { type: 'integer' } },
      },
      required: ['bytes'],
    },
  },
  {
    name: 'export_tti_bundle',
    description: 'Export a compiled 40x24 Teletext frame as both MRG .tti text and structured JSON broadcast bundle.',
    inputSchema: {
      type: 'object',
      properties: {
        pageNumber: { type: 'string' },
        title: { type: 'string' },
        severity: { type: 'string' },
        summary: { type: 'string' },
      },
    },
  },
];

export function handleJsonRpcRequest(msg) {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return {
      jsonrpc: '2.0',
      id: msg?.id ?? null,
      error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request' },
    };
  }

  const { id = null, method, params = {} } = msg;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        serverInfo: { name: 'nocturne-loom-teletext', version: '1.0.0' },
        capabilities: { tools: {} },
      },
    };
  }

  if (method === 'notifications/initialized') {
    return null;
  }

  if (method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: { tools: MCP_TOOLS },
    };
  }

  if (method === 'tools/call') {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === 'compile_teletext_page') {
      const page = compileTeletextPage(args);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(page) }],
          structuredContent: page,
        },
      };
    }

    if (toolName === 'audit_hamming_frame') {
      const bytes = Array.isArray(args.bytes) ? args.bytes : [];
      const report = auditHammingStream(bytes);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(report) }],
          structuredContent: report,
        },
      };
    }

    if (toolName === 'export_tti_bundle') {
      const page = compileTeletextPage(args);
      const bundle = exportTtiBundle(page);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(bundle) }],
          structuredContent: bundle,
        },
      };
    }

    return {
      jsonrpc: '2.0',
      id,
      error: { code: -32601, message: `Unknown tool: ${toolName}` },
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

export function runSelfTest() {
  const initRes = handleJsonRpcRequest({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} });
  const listRes = handleJsonRpcRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  const compileRes = handleJsonRpcRequest({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: {
      name: 'compile_teletext_page',
      arguments: {
        pageNumber: '100',
        title: 'Selftest Broadcast',
        severity: 'SEV-2',
        summary: 'Automated MCP round-trip verification.',
      },
    },
  });
  const header = encodeHammingHeaderStream('100', '0001');
  const noisy = header.map((b, i) => (i === 1 ? injectBitError(b, 5) : b));
  const auditRes = handleJsonRpcRequest({
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: { name: 'audit_hamming_frame', arguments: { bytes: noisy } },
  });
  const exportRes = handleJsonRpcRequest({
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: { name: 'export_tti_bundle', arguments: { title: 'Selftest Broadcast' } },
  });

  const ok = Boolean(
    initRes?.result?.serverInfo?.name === 'nocturne-loom-teletext' &&
      listRes?.result?.tools?.length === 3 &&
      compileRes?.result?.structuredContent?.rows?.length === 24 &&
      auditRes?.result?.structuredContent?.correctedCount === 1 &&
      auditRes?.result?.structuredContent?.healthy === true &&
      exportRes?.result?.structuredContent?.tti?.includes('OL,0,'),
  );

  return {
    ok,
    tools: listRes.result.tools.map((t) => t.name),
    rows: compileRes.result.structuredContent.rows.length,
    correctedCount: auditRes.result.structuredContent.correctedCount,
  };
}

function startStdioTransport() {
  let buffer = Buffer.alloc(0);

  function writeFramed(payload) {
    const json = JSON.stringify(payload);
    const bytes = Buffer.from(json, 'utf8');
    process.stdout.write(`Content-Length: ${bytes.length}\r\n\r\n`);
    process.stdout.write(bytes);
  }

  process.stdin.on('data', (chunk) => {
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length > 0) {
      const str = buffer.toString('utf8');
      const headerEnd = str.indexOf('\r\n\r\n');
      if (str.startsWith('Content-Length:') && headerEnd !== -1) {
        const headerPart = str.slice(0, headerEnd);
        const match = headerPart.match(/Content-Length:\s*(\d+)/i);
        if (!match) break;
        const len = Number(match[1]);
        const bodyStart = Buffer.byteLength(str.slice(0, headerEnd + 4), 'utf8');
        if (buffer.length < bodyStart + len) break;
        const bodyJson = buffer.slice(bodyStart, bodyStart + len).toString('utf8');
        buffer = buffer.slice(bodyStart + len);
        const req = JSON.parse(bodyJson);
        const res = handleJsonRpcRequest(req);
        if (res) writeFramed(res);
      } else {
        const nl = buffer.indexOf(0x0a);
        if (nl === -1) break;
        const line = buffer.slice(0, nl).toString('utf8').trim();
        buffer = buffer.slice(nl + 1);
        if (!line) continue;
        const req = JSON.parse(line);
        const res = handleJsonRpcRequest(req);
        if (res) process.stdout.write(`${JSON.stringify(res)}\n`);
      }
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--selftest')) {
    const report = runSelfTest();
    console.log(JSON.stringify(report, null, 2));
    process.exit(report.ok ? 0 : 1);
  } else {
    startStdioTransport();
  }
}
