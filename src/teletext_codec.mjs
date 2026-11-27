/**
 * Nocturne Loom World System Teletext (CEEFAX) Codec
 * - 40x24 Character Matrix
 * - 2x3 Sixel Mosaic Block Graphics (0x20..0x3F, 0x60..0x7F)
 * - Extended Hamming [8,4,4] Error-Correcting Codewords
 * - MRG .tti & Structured JSON Packet Bundle Exporter
 */

export const TELETEXT_COLS = 40;
export const TELETEXT_ROWS = 24;

// Extended Hamming [8,4,4] syndrome (s2<<2 | s1<<1 | s0) -> corrupted bit index (0..7)
const SYNDROME_TO_BIT = [3, 0, 1, 4, 2, 5, 6, 7];

function popcount8(byte) {
  let v = byte & 0xff;
  let count = 0;
  while (v) {
    count += v & 1;
    v >>>= 1;
  }
  return count;
}

/**
 * Encode a 4-bit nibble (0..15) into an 8-bit extended Hamming [8,4,4] byte.
 * Bit layout: [d3, d2, d1, d0, p3, p2, p1, p0]
 */
export function encodeHamming84(nibble) {
  const n = nibble & 0x0f;
  const d0 = (n >> 0) & 1;
  const d1 = (n >> 1) & 1;
  const d2 = (n >> 2) & 1;
  const d3 = (n >> 3) & 1;

  const p0 = d0 ^ d1 ^ d3;
  const p1 = d0 ^ d2 ^ d3;
  const p2 = d1 ^ d2 ^ d3;
  const p3 = d0 ^ d1 ^ d2 ^ d3 ^ p0 ^ p1 ^ p2;

  return (
    (d3 << 7) |
    (d2 << 6) |
    (d1 << 5) |
    (d0 << 4) |
    (p3 << 3) |
    (p2 << 2) |
    (p1 << 1) |
    p0
  ) & 0xff;
}

/**
 * Decode an 8-bit Hamming 8/4 byte, correcting any 1-bit error and flagging 2-bit errors.
 */
export function correctHamming84(byte) {
  const raw = byte & 0xff;
  const p0 = (raw >> 0) & 1;
  const p1 = (raw >> 1) & 1;
  const p2 = (raw >> 2) & 1;
  const d0 = (raw >> 4) & 1;
  const d1 = (raw >> 5) & 1;
  const d2 = (raw >> 6) & 1;
  const d3 = (raw >> 7) & 1;

  const s0 = p0 ^ d0 ^ d1 ^ d3;
  const s1 = p1 ^ d0 ^ d2 ^ d3;
  const s2 = p2 ^ d1 ^ d2 ^ d3;
  const syndrome = (s2 << 2) | (s1 << 1) | s0;
  const parityOdd = (popcount8(raw) & 1) === 1;

  if (!parityOdd && syndrome === 0) {
    return {
      nibble: (raw >>> 4) & 0x0f,
      valid: true,
      corrected: false,
      doubleError: false,
      errorBit: -1,
      syndrome,
      cleanByte: raw,
    };
  }

  if (parityOdd) {
    const errorBit = SYNDROME_TO_BIT[syndrome];
    const cleanByte = (raw ^ (1 << errorBit)) & 0xff;
    return {
      nibble: (cleanByte >>> 4) & 0x0f,
      valid: true,
      corrected: true,
      doubleError: false,
      errorBit,
      syndrome,
      cleanByte,
    };
  }

  return {
    nibble: (raw >>> 4) & 0x0f,
    valid: false,
    corrected: false,
    doubleError: true,
    errorBit: -1,
    syndrome,
    cleanByte: raw,
  };
}

export function injectBitError(byte, bitIndex = 0) {
  return ((byte & 0xff) ^ (1 << (bitIndex & 7))) & 0xff;
}

export function encodeHammingHeaderStream(pageNumber = '100', subpage = '0000') {
  const cleanPage = String(pageNumber).replace(/[^0-9A-Fa-f]/g, '').padStart(3, '1').slice(-3);
  const cleanSub = String(subpage).replace(/[^0-9A-Fa-f]/g, '').padStart(4, '0').slice(-4);
  const nibbles = [
    1, // Magazine 1
    parseInt(cleanPage[0], 16) & 0x0f,
    parseInt(cleanPage[1], 16) & 0x0f,
    parseInt(cleanPage[2], 16) & 0x0f,
    parseInt(cleanSub[0], 16) & 0x0f,
    parseInt(cleanSub[1], 16) & 0x0f,
    parseInt(cleanSub[2], 16) & 0x0f,
    parseInt(cleanSub[3], 16) & 0x0f,
  ];
  return nibbles.map((n) => encodeHamming84(n));
}

export function auditHammingStream(bytes = []) {
  const results = bytes.map((b, idx) => ({
    index: idx,
    rawByte: b & 0xff,
    ...correctHamming84(b),
  }));
  const correctedCount = results.filter((r) => r.corrected).length;
  const doubleErrorCount = results.filter((r) => r.doubleError).length;
  return {
    totalBytes: results.length,
    correctedCount,
    doubleErrorCount,
    healthy: doubleErrorCount === 0,
    bytes: results,
  };
}

/**
 * Encode a 6-bit 2x3 sixel cell pattern (0..63) to Teletext mosaic byte
 * in 0x20..0x3F (bit5=0) or 0x60..0x7F (bit5=1).
 */
export function encodeSixelMosaic(bits) {
  const b = bits & 0x3f;
  const low5 = b & 0x1f;
  const highBit = (b & 0x20) ? 0x60 : 0x20;
  return (highBit | low5) & 0x7f;
}

/**
 * Decode a Teletext mosaic byte (0x20..0x3F or 0x60..0x7F) back to 6-bit pattern.
 */
export function decodeSixelMosaic(byte) {
  const b = byte & 0x7f;
  if (b >= 0x20 && b <= 0x3f) {
    return b - 0x20;
  }
  if (b >= 0x60 && b <= 0x7f) {
    return (b - 0x60) | 0x20;
  }
  return null;
}

export function rasterizeSixelCell(bits) {
  const b = bits & 0x3f;
  return [
    [(b & 0x01) !== 0, (b & 0x02) !== 0],
    [(b & 0x04) !== 0, (b & 0x08) !== 0],
    [(b & 0x10) !== 0, (b & 0x20) !== 0],
  ];
}

function padTeletextRow(text = '') {
  const ascii = String(text)
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trimEnd();
  if (ascii.length >= TELETEXT_COLS) {
    return ascii.slice(0, TELETEXT_COLS);
  }
  return ascii.padEnd(TELETEXT_COLS, ' ');
}

export function wrapTeletextLines(text = '', width = 38) {
  const words = String(text)
    .replace(/[^\x20-\x7E]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return [''];
  const lines = [];
  let current = '';
  for (const word of words) {
    const safeWord = word.length > width ? word.slice(0, width) : word;
    if (!current) {
      current = safeWord;
    } else if (current.length + 1 + safeWord.length <= width) {
      current = `${current} ${safeWord}`;
    } else {
      lines.push(current);
      current = safeWord;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function buildMosaicBanner(severity = 'SEV-2') {
  const sevUpper = String(severity).toUpperCase();
  const pattern = sevUpper.includes('1') || sevUpper.includes('CRIT')
    ? [0x3f, 0x33, 0x3f, 0x2a, 0x3f, 0x33, 0x3f]
    : [0x3f, 0x2d, 0x3f, 0x1b, 0x3f, 0x2d, 0x3f];
  const row = [];
  for (let c = 0; c < TELETEXT_COLS; c += 1) {
    row.push(encodeSixelMosaic(pattern[c % pattern.length]));
  }
  return row;
}

export function compileTeletextPage({
  pageNumber = '100',
  serviceName = 'NOCTURNE',
  title = 'UNTITLED INCIDENT',
  severity = 'SEV-2',
  summary = 'Awaiting telemetry payload.',
  systems = ['EDGE-GW', 'QUEUE'],
  runbookSteps = ['Verify ingress health', 'Drain affected shard', 'Confirm parity'],
  timestamp = '2026-11-27T10:00Z',
} = {}) {
  const cleanPage = String(pageNumber).replace(/[^0-9]/g, '').padStart(3, '1').slice(-3);
  const cleanService = String(serviceName).toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10) || 'NOCTURNE';
  const cleanSev = String(severity).toUpperCase().slice(0, 8) || 'SEV-2';
  const cleanClock = String(timestamp).slice(0, 16);

  const rows = new Array(TELETEXT_ROWS).fill(''.padEnd(TELETEXT_COLS, ' '));
  rows[0] = padTeletextRow(`P${cleanPage} ${cleanService} ${cleanPage} ${cleanClock}`);
  rows[1] = padTeletextRow(`== ${String(title).toUpperCase().slice(0, 34)} ==`);
  rows[2] = padTeletextRow(`STATUS: ${cleanSev}   FEC: HAMMING-8/4 OK`);
  rows[3] = padTeletextRow('-'.repeat(TELETEXT_COLS));

  const summaryLines = wrapTeletextLines(summary, 38);
  let cursor = 4;
  rows[cursor++] = padTeletextRow('SUMMARY:');
  for (const line of summaryLines.slice(0, 4)) {
    if (cursor < 10) rows[cursor++] = padTeletextRow(` ${line}`);
  }

  const sysText = Array.isArray(systems) && systems.length > 0 ? systems.join(', ') : 'CORE';
  rows[10] = padTeletextRow(`SYSTEMS: ${sysText.slice(0, 31)}`);
  rows[11] = padTeletextRow('-'.repeat(TELETEXT_COLS));
  rows[12] = padTeletextRow('RUNBOOK ACTIONS:');

  let stepRow = 13;
  const steps = Array.isArray(runbookSteps) ? runbookSteps : [];
  for (let i = 0; i < steps.length && stepRow < 20; i += 1) {
    const wrapped = wrapTeletextLines(`${i + 1}. ${steps[i]}`, 38);
    for (const line of wrapped) {
      if (stepRow < 20) {
        rows[stepRow++] = padTeletextRow(` ${line}`);
      }
    }
  }

  rows[20] = padTeletextRow('-'.repeat(TELETEXT_COLS));
  rows[21] = padTeletextRow(`FASTEXT: [R]ACK  [G]HEAL  [Y]LOG  [C]TTI`);
  rows[22] = padTeletextRow(`PAGE P${cleanPage} SUB-0001  6-BIT MOSAIC ACTIVE`);
  rows[23] = padTeletextRow(`NOCTURNE LOOM BROADCAST  HAMMING 8/4`);

  const mosaicBanner = [buildMosaicBanner(cleanSev)];
  const hammingHeader = encodeHammingHeaderStream(cleanPage, '0001');

  return {
    pageNumber: cleanPage,
    serviceName: cleanService,
    severity: cleanSev,
    cols: TELETEXT_COLS,
    rows,
    mosaicBanner,
    hammingHeader,
    fastext: {
      red: '101',
      green: '102',
      yellow: '103',
      cyan: '104',
    },
    meta: {
      title: String(title),
      systems: Array.isArray(systems) ? systems : [String(systems)],
      timestamp: cleanClock,
    },
  };
}

export function exportTtiBundle(page) {
  const safePage = page && Array.isArray(page.rows) && page.rows.length === TELETEXT_ROWS
    ? page
    : compileTeletextPage();
  const lines = [
    `DE,${safePage.meta?.title || 'Nocturne Loom Broadcast'}`,
    `DS,${safePage.serviceName || 'NOCTURNE'}`,
    `SP,${safePage.pageNumber || '100'}`,
    `PN,${safePage.pageNumber || '100'}01`,
    'SC,0001',
    'PS,8000',
  ];
  for (let r = 0; r < TELETEXT_ROWS; r += 1) {
    lines.push(`OL,${r},${padTeletextRow(safePage.rows[r])}`);
  }
  lines.push(
    `FL,${safePage.fastext?.red || '101'},${safePage.fastext?.green || '102'},${safePage.fastext?.yellow || '103'},${safePage.fastext?.cyan || '104'},000,100`,
  );

  const tti = `${lines.join('\r\n')}\r\n`;
  return {
    tti,
    json: {
      format: 'world-system-teletext-bundle-v1',
      pageNumber: safePage.pageNumber,
      serviceName: safePage.serviceName,
      severity: safePage.severity,
      dimensions: { cols: TELETEXT_COLS, rows: TELETEXT_ROWS },
      hammingHeaderHex: (safePage.hammingHeader || []).map((b) => b.toString(16).padStart(2, '0')),
      mosaicBannerHex: (safePage.mosaicBanner?.[0] || []).slice(0, 16).map((b) => b.toString(16).padStart(2, '0')),
      rows: safePage.rows,
      fastext: safePage.fastext,
    },
  };
}
