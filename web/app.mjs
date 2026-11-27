import {
  TELETEXT_COLS,
  TELETEXT_ROWS,
  encodeHammingHeaderStream,
  auditHammingStream,
  injectBitError,
  decodeSixelMosaic,
  rasterizeSixelCell,
  exportTtiBundle,
} from '../src/teletext_codec.mjs';
import { composeIncidentBroadcast } from '../src/ai_composer.mjs';

const state = {
  activePreset: 'none',
  page: null,
  bundle: null,
  hammingBytes: encodeHammingHeaderStream('100', '0001'),
  scanlineEnabled: true,
  compilerSource: 'Offline Ready',
  scanY: 0,
};

const el = {
  pageNumInput: document.getElementById('pageNumInput'),
  severitySelect: document.getElementById('severitySelect'),
  incidentTitleInput: document.getElementById('incidentTitleInput'),
  systemsInput: document.getElementById('systemsInput'),
  notesInput: document.getElementById('notesInput'),
  presetBadge: document.getElementById('presetBadge'),
  parityStatusPill: document.getElementById('parityStatusPill'),
  compilerSourceTag: document.getElementById('compilerSourceTag'),
  hammingStrip: document.getElementById('hammingStrip'),
  telemetryLine: document.getElementById('telemetryLine'),
  firstTimeSlate: document.getElementById('firstTimeSlate'),
  crtCanvas: document.getElementById('crtCanvas'),
  ttiPreviewCode: document.getElementById('ttiPreviewCode'),
  inspectDrawer: document.getElementById('inspectDrawer'),
  settingsDrawer: document.getElementById('settingsDrawer'),
  scanlineToggle: document.getElementById('scanlineToggle'),
  aiModeSelect: document.getElementById('aiModeSelect'),
};

function renderHammingStrip() {
  const report = auditHammingStream(state.hammingBytes);
  el.hammingStrip.innerHTML = report.bytes
    .map((b) => {
      const hex = b.rawByte.toString(16).toUpperCase().padStart(2, '0');
      const cls = b.doubleError
        ? 'hamming-cell is-corrupt'
        : b.corrected
          ? 'hamming-cell is-corrupt'
          : 'hamming-cell is-healed';
      const note = b.doubleError ? '2-ERR' : b.corrected ? `BIT${b.errorBit}` : `N:${b.nibble.toString(16).toUpperCase()}`;
      return `<div class="${cls}"><strong>0x${hex}</strong><span>${note}</span></div>`;
    })
    .join('');

  if (report.correctedCount > 0 || report.doubleErrorCount > 0) {
    el.parityStatusPill.className = 'status-pill is-fault';
    el.parityStatusPill.textContent = `FAULT: ${report.correctedCount} BIT(S) FLIPPED`;
  } else {
    el.parityStatusPill.className = 'status-pill';
    el.parityStatusPill.textContent = state.page ? `PARITY OK · P${state.page.pageNumber}` : 'STANDBY · P100';
  }
}

function drawCrtFrame(timestamp) {
  const canvas = el.crtCanvas;
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#0B0710';
  ctx.fillRect(0, 0, W, H);

  if (!state.page) {
    ctx.strokeStyle = 'rgba(198, 249, 83, 0.08)';
    ctx.lineWidth = 1;
    for (let y = 18; y < H; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    requestAnimationFrame(drawCrtFrame);
    return;
  }

  const padX = 24;
  const padY = 20;
  const cellW = (W - padX * 2) / TELETEXT_COLS;
  const cellH = (H - padY * 2) / TELETEXT_ROWS;

  const audit = auditHammingStream(state.hammingBytes);
  const hasFault = audit.correctedCount > 0 || audit.doubleErrorCount > 0;

  ctx.font = `600 ${Math.floor(cellH * 0.74)}px "Azeret Mono", monospace`;
  ctx.textBaseline = 'middle';

  // Render 2x3 sixel mosaic banner on row 3 border highlight
  const banner = state.page.mosaicBanner?.[0] || [];
  for (let c = 0; c < TELETEXT_COLS; c += 1) {
    const mosaicByte = banner[c];
    const bits = decodeSixelMosaic(mosaicByte);
    if (bits !== null) {
      const grid = rasterizeSixelCell(bits);
      const sx = padX + c * cellW;
      const sy = padY + 3 * cellH + 2;
      const pw = cellW / 2 - 1;
      const ph = (cellH - 4) / 3;
      ctx.fillStyle = hasFault ? 'rgba(255, 107, 87, 0.45)' : 'rgba(198, 249, 83, 0.35)';
      for (let ry = 0; ry < 3; ry += 1) {
        for (let rx = 0; rx < 2; rx += 1) {
          if (grid[ry][rx]) {
            ctx.fillRect(sx + rx * (pw + 1), sy + ry * ph, pw, ph - 1);
          }
        }
      }
    }
  }

  for (let r = 0; r < TELETEXT_ROWS; r += 1) {
    const rowStr = state.page.rows[r] || '';
    const y = padY + r * cellH + cellH * 0.5;

    if (r === 0) {
      ctx.fillStyle = '#1D1526';
      ctx.fillRect(padX - 4, padY, W - padX * 2 + 8, cellH);
      ctx.fillStyle = hasFault ? '#FF6B57' : '#C6F953';
    } else if (r === 1 || r === 2) {
      ctx.fillStyle = r === 2 && state.page.severity.includes('1') ? '#FF6B57' : '#F2EFE9';
    } else if (r === 3 || r === 11 || r === 20) {
      ctx.fillStyle = 'rgba(242, 239, 233, 0.35)';
    } else if (r === 21) {
      ctx.fillStyle = '#C6F953';
    } else {
      ctx.fillStyle = '#F2EFE9';
    }

    for (let c = 0; c < TELETEXT_COLS; c += 1) {
      const ch = rowStr[c] || ' ';
      if (ch !== ' ') {
        ctx.fillText(ch, padX + c * cellW, y);
      }
    }
  }

  if (state.scanlineEnabled) {
    state.scanY = ((timestamp * 0.09) % H);
    const grad = ctx.createLinearGradient(0, state.scanY - 18, 0, state.scanY + 18);
    grad.addColorStop(0, 'rgba(198, 249, 83, 0)');
    grad.addColorStop(0.5, 'rgba(198, 249, 83, 0.09)');
    grad.addColorStop(1, 'rgba(198, 249, 83, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, state.scanY - 18, W, 36);
  }

  requestAnimationFrame(drawCrtFrame);
}

async function compileBroadcast() {
  const mode = el.aiModeSelect.value;
  const result = await composeIncidentBroadcast({
    pageNumber: el.pageNumInput.value || '100',
    severity: el.severitySelect.value,
    title: el.incidentTitleInput.value || 'Edge Ingress Saturation',
    systems: el.systemsInput.value || 'EDGE-GW, REDIS-CACHE',
    notes: el.notesInput.value || 'Awaiting live telemetry payload.',
    languageModel: mode === 'offline' ? null : undefined,
  });

  state.page = result.page;
  state.bundle = result.bundle;
  state.hammingBytes = [...result.page.hammingHeader];
  state.compilerSource = result.source === 'on-device-languagemodel' ? 'Web AI LanguageModel' : 'Offline Deterministic';

  el.firstTimeSlate.hidden = true;
  el.compilerSourceTag.textContent = state.compilerSource;
  el.ttiPreviewCode.textContent = result.bundle.tti;
  el.telemetryLine.textContent = `Compiled P${result.page.pageNumber} (${TELETEXT_COLS}x${TELETEXT_ROWS}) via ${state.compilerSource}.`;
  renderHammingStrip();
}

function loadSampleBroadcast() {
  state.activePreset = 'sample-outage';
  el.presetBadge.textContent = 'Preset: sample-outage';
  el.pageNumInput.value = '104';
  el.severitySelect.value = 'SEV-1';
  el.incidentTitleInput.value = 'North Atlantic Fiber Cut & Edge Failover';
  el.systemsInput.value = 'EDGE-POP, BGP-MESH, REDIS-REPL';
  el.notesInput.value = 'Packet loss spiked to 14% across EU-West transit. BGP rerouted traffic to backup corridor while read replicas stabilize.';
  compileBroadcast();
}

function injectNoise() {
  if (!state.page) {
    loadSampleBroadcast();
  }
  const idx = Math.floor(Math.random() * state.hammingBytes.length);
  const bit = Math.floor(Math.random() * 8);
  state.hammingBytes[idx] = injectBitError(state.hammingBytes[idx], bit);
  el.telemetryLine.textContent = `Injected 1-bit channel error at header byte #${idx}, bit ${bit}.`;
  renderHammingStrip();
}

function healHammingFrame() {
  const report = auditHammingStream(state.hammingBytes);
  state.hammingBytes = report.bytes.map((b) => b.cleanByte);
  el.telemetryLine.textContent =
    report.correctedCount > 0
      ? `Hamming 8/4 healed ${report.correctedCount} corrupted byte(s) losslessly!`
      : 'Frame parity already clean (0 errors).';
  renderHammingStrip();
}

function downloadTextFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function openDrawer(drawer) {
  drawer.hidden = false;
  requestAnimationFrame(() => drawer.classList.add('is-open'));
}

function closeDrawer(drawer) {
  drawer.classList.remove('is-open');
  setTimeout(() => {
    drawer.hidden = true;
  }, 180);
}

document.getElementById('loadSampleBtn').addEventListener('click', loadSampleBroadcast);
document.getElementById('slateQuickLoadBtn').addEventListener('click', loadSampleBroadcast);
document.getElementById('compileBroadcastBtn').addEventListener('click', compileBroadcast);
document.getElementById('injectNoiseBtn').addEventListener('click', injectNoise);
document.getElementById('healFrameBtn').addEventListener('click', healHammingFrame);

document.getElementById('exportTtiBtn').addEventListener('click', () => {
  const bundle = state.bundle || exportTtiBundle(state.page);
  downloadTextFile(`nocturne-p${bundle.json.pageNumber}.tti`, bundle.tti, 'text/plain');
  el.telemetryLine.textContent = `Exported nocturne-p${bundle.json.pageNumber}.tti (${bundle.tti.length} bytes).`;
});

document.getElementById('exportJsonBtn').addEventListener('click', () => {
  const bundle = state.bundle || exportTtiBundle(state.page);
  const jsonText = JSON.stringify(bundle.json, null, 2);
  downloadTextFile(`nocturne-p${bundle.json.pageNumber}.json`, jsonText, 'application/json');
  el.telemetryLine.textContent = `Exported nocturne-p${bundle.json.pageNumber}.json packet bundle.`;
});

document.getElementById('inspectDrawerBtn').addEventListener('click', () => openDrawer(el.inspectDrawer));
document.getElementById('closeInspectBtn').addEventListener('click', () => closeDrawer(el.inspectDrawer));
document.getElementById('settingsDrawerBtn').addEventListener('click', () => openDrawer(el.settingsDrawer));
document.getElementById('closeSettingsBtn').addEventListener('click', () => closeDrawer(el.settingsDrawer));

el.scanlineToggle.addEventListener('click', () => {
  state.scanlineEnabled = !state.scanlineEnabled;
  el.scanlineToggle.setAttribute('aria-pressed', state.scanlineEnabled ? 'true' : 'false');
  el.scanlineToggle.textContent = `Scanline Sweep: ${state.scanlineEnabled ? 'On' : 'Off'}`;
});

document.getElementById('resetSlateBtn').addEventListener('click', () => {
  state.activePreset = 'none';
  state.page = null;
  state.bundle = null;
  state.hammingBytes = encodeHammingHeaderStream('100', '0001');
  el.presetBadge.textContent = 'Preset: none';
  el.pageNumInput.value = '';
  el.incidentTitleInput.value = '';
  el.systemsInput.value = '';
  el.notesInput.value = '';
  el.firstTimeSlate.hidden = false;
  el.telemetryLine.textContent = 'Reset to clean first-time slate.';
  renderHammingStrip();
  closeDrawer(el.settingsDrawer);
});

renderHammingStrip();
requestAnimationFrame(drawCrtFrame);
