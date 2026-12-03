/**
 * Nocturne Loom AI & Deterministic Incident-to-Teletext Compiler (`src/ai_composer.mjs`)
 * - Uses Chrome Built-in Web AI (`window.LanguageModel`) when available
 * - Supports optional Gemini REST adapter when explicit endpoint/key provided
 * - Zero-API-key, zero-login deterministic fallback when offline
 */

import { compileTeletextPage, exportTtiBundle } from './teletext_codec.mjs';

export function buildDeterministicIncidentDraft({
  title = 'Edge Ingress Saturation',
  severity = 'SEV-2',
  systems = 'EDGE-GW, REDIS-CACHE',
  notes = 'Latency climbed above 450ms across primary EU edge workers. Error budget burn triggered automated traffic shift.',
} = {}) {
  const sysList = Array.isArray(systems)
    ? systems
    : String(systems)
        .split(/[,;]+/)
        .map((s) => s.trim().toUpperCase())
        .filter(Boolean);

  const cleanNotes = String(notes).replace(/\s+/g, ' ').trim();
  const summary = cleanNotes.length > 0
    ? cleanNotes.slice(0, 145)
    : `Incident affecting ${sysList.join(', ') || 'CORE'} under ${severity}.`;

  const runbookSteps = [
    `Inspect ${sysList[0] || 'PRIMARY'} error & latency telemetry`,
    `Shift 50% load away from degraded node pool`,
    `Verify Hamming P100 recovery and close incident`,
  ];

  return {
    title: String(title).trim() || 'Edge Ingress Saturation',
    severity: String(severity).trim().toUpperCase() || 'SEV-2',
    systems: sysList.length > 0 ? sysList : ['CORE'],
    summary,
    runbookSteps,
  };
}

export async function composeIncidentBroadcast({
  title = 'Edge Ingress Saturation',
  severity = 'SEV-2',
  systems = 'EDGE-GW, REDIS-CACHE',
  notes = '',
  pageNumber = '100',
  serviceName = 'NOCTURNE',
  languageModel = undefined,
  geminiApiKey = '',
  geminiModel = 'gemini-2.5-flash',
  fetchImpl = undefined,
} = {}) {
  const fallbackDraft = buildDeterministicIncidentDraft({ title, severity, systems, notes });
  let chosenDraft = fallbackDraft;
  let source = 'deterministic-teletext-compiler';

  const api = languageModel !== undefined ? languageModel : globalThis?.LanguageModel;
  if (api && typeof api.create === 'function') {
    let session = null;
    try {
      const avail = typeof api.availability === 'function' ? await api.availability() : 'available';
      if (avail === 'available' || avail === 'readily') {
        session = await api.create({
          systemPrompt:
            'Compress an operations incident into terse 1980s CEEFAX Teletext prose. Return JSON with summary (<=110 chars) and runbookSteps (array of 3 steps <=35 chars each).',
        });
        const raw = await session.prompt(
          `Title: ${fallbackDraft.title}. Severity: ${fallbackDraft.severity}. Systems: ${fallbackDraft.systems.join(', ')}. Notes: ${notes || fallbackDraft.summary}`,
        );
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : null;
        if (parsed && typeof parsed.summary === 'string' && Array.isArray(parsed.runbookSteps)) {
          chosenDraft = {
            ...fallbackDraft,
            summary: parsed.summary,
            runbookSteps: parsed.runbookSteps.slice(0, 3),
          };
          source = 'on-device-languagemodel';
        }
      }
    } catch {
      // Fall back cleanly to Gemini REST or deterministic compiler.
    } finally {
      if (session && typeof session.destroy === 'function') {
        try {
          session.destroy();
        } catch {
          // Ignore cleanup errors.
        }
      }
    }
  } else if (geminiApiKey && (fetchImpl || globalThis.fetch)) {
    try {
      const doFetch = fetchImpl || globalThis.fetch;
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(geminiApiKey)}`;
      const res = await doFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `Compress to JSON {summary, runbookSteps[3]} for 40-col Teletext. Title: ${fallbackDraft.title}. Notes: ${notes || fallbackDraft.summary}`,
                },
              ],
            },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const match = text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]);
          if (typeof parsed.summary === 'string' && Array.isArray(parsed.runbookSteps)) {
            chosenDraft = {
              ...fallbackDraft,
              summary: parsed.summary,
              runbookSteps: parsed.runbookSteps.slice(0, 3),
            };
            source = 'gemini-rest-adapter';
          }
        }
      }
    } catch {
      // Deterministic offline fallback remains guaranteed.
    }
  }

  const page = compileTeletextPage({
    pageNumber,
    serviceName,
    title: chosenDraft.title,
    severity: chosenDraft.severity,
    summary: chosenDraft.summary,
    systems: chosenDraft.systems,
    runbookSteps: chosenDraft.runbookSteps,
  });
  const bundle = exportTtiBundle(page);

  return {
    source,
    incident: chosenDraft,
    page,
    bundle,
  };
}
