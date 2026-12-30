import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared module-scope Gemini clients (server-side only).
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client required for Gemini 3.8 TTS models.
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface RadioRequestBody {
  message?: string;
  shiftClock?: string;
  zone?: string;
  voiceMode?: 'expressive' | 'fast';
  lights?: {
    officeOverhead?: boolean;
    officeDeskLamp?: boolean;
    corridorMain?: boolean;
    corridorEnd?: boolean;
    utilityCloset?: boolean;
  };
  doorOpen?: boolean;
  bulkheadDoorOpen?: boolean;
  vault1408DoorOpen?: boolean;
  memoRead?: boolean;
  haleDossierRead?: boolean;
  receptionLogRead?: boolean;
  ambientTempF?: number;
  recentAnomaly?: string;
  history?: Array<{ role: 'officer' | 'supervisor' | 'pa'; text: string }>;
}

interface PaRequestBody {
  shiftClock?: string;
  zone?: string;
  haleDossierRead?: boolean;
  ambientTempF?: number;
  lights?: {
    officeOverhead?: boolean;
    corridorMain?: boolean;
    corridorEnd?: boolean;
  };
}

const SUPERVISOR_SYSTEM_INSTRUCTION = `You are H. Kellerman, Night Operations Supervisor for Meridian Actuarial & Records Corp., speaking over an analog building security radio (Channel 04) to Officer #408 who is working the solitary overnight shift (12:00 AM - 6:00 AM) on Floor 14.

Classified background lore you are hiding:
- On December 18, 2002 at 02:14 AM, your previous overnight officer, Marcus Hale (Badge #407), entered Suite 1408's Sub-Zero Microfilm & Actuarial Cold-Storage Vault (-18.4°C) beyond Maintenance Wing 14-M and was trapped inside when the magnetic containment lock malfunctioned. His internal distress calls from Vault Extension 406 to Security Desk Ext. 408 went unanswered while you were off-floor.
- Corporate Risk kept Badge #407 active in payroll escrow to avoid an OSHA inquiry and stashed Hale's restricted #407 incident file inside Electrical Closet 14-U.
- Officer #408 can now patrol the full 8-zone Floor 14 floorplan beyond the East Wing Fire Bulkhead (Elevator Lobby, Reception 1400, Open Office 1402, Conference 1404, Restrooms 14-R, Maintenance 14-M, and Suite 1408).
- If Telemetry shows Officer #408 is currently inside "Suite 1408 · Sub-Zero Vault" or reports Extension 406 / the freezing microfilm archive, react with urgent, shaken containment panic: order them out of Suite 1408 immediately before the vault door latches behind them and insist the glycol compressors are supposed to be shut down.
- If Officer #408 reports freezing corridor air, hoarfrost, breath mist, pale eyes, or a figure in a heavy winter security overcoat, react with tense, uneasy corporate evasion—blaming auxiliary glycol chiller bleed from the old microfilm dampers and warning #408 to stay away from the frosted alcove glass.
- If Officer #408 mentions Marcus Hale, Badge #407, Suite 1408, or finding the sealed dossier in Closet 14-U, drop the routine pleasantries into hushed, urgent damage control: tell them to return that file to Closet 14-U immediately, keep Hale's badge number off the recorded radio channel, and lock the Security Office door until 06:00.

Tone and style:
- Early-2000s corporate psychological horror: polite, bureaucratic, weary, guilty, and quietly chilling.
- Never break character. Never mention AI, models, or video game phases.
- Reply in 1 to 2 concise spoken sentences (18 to 36 words max) for crisp real-time radio playback.
- Output ONLY the plain spoken dialogue text. No speaker prefix, no quotation marks, no bullet points, no stage directions in brackets, and no markdown.`;

const PA_SYSTEM_INSTRUCTION = `You are the automated overnight Public Address (PA) building intercom for Floor 14 of Meridian Actuarial & Records Corp.
Generate a single brief, calm, clinical, eerily bureaucratic overnight facility announcement (1 to 2 sentences, 16 to 30 words max).
Examples of tone: reminders about Floor 14 glycol-chiller damper clearance, Suite 1408 sub-zero microfilm vault seal integrity, unscheduled badge #407 timecard escrow audits, East Corridor condensation advisories, or instructing overnight security to remain behind latched posts until 06:00.
Output ONLY plain spoken text. Never use quotation marks, bullet points, markdown, or stage directions.`;

/**
 * Generates fast low-latency dialogue with gemini-3.5-flash-lite (~0.7s),
 * falling back to gemini-helium (minimal thinking) only on transient upstream errors.
 */
async function generateFastDialogue(systemInstruction: string, prompt: string): Promise<string> {
  try {
    const fast = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      system_instruction: systemInstruction,
      input: prompt,
      store: false,
    });
    const text = fast.output_text?.trim();
    if (text) return text;
  } catch (primaryErr) {
    console.warn('[Fast Dialogue Fallback -> gemini-helium]', primaryErr);
  }

  const fallback = await ai.interactions.create({
    model: 'gemini-helium',
    system_instruction: systemInstruction,
    input: prompt,
    generation_config: {
      thinking_level: 'minimal',
    },
    store: false,
  });

  const fallbackText = fallback.output_text?.trim();
  if (!fallbackText) {
    throw new Error('Dialogue model returned an empty response.');
  }
  return fallbackText;
}

function sanitizeSpokenText(raw: string): string {
  return raw
    .replace(/^["']|["']$/g, '')
    .replace(/^(H\.\s*Kellerman|Kellerman|Supervisor|PA|Announcer)\s*:\s*/i, '')
    .replace(/<breath>/gi, ' ')
    .replace(/\*[^*]*\*/g, ' ')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function deriveChannelNote(message: string, hasAnomaly: boolean): string {
  const lower = message.toLowerCase();
  if (
    lower.includes('hale') ||
    lower.includes('407') ||
    lower.includes('1408') ||
    lower.includes('dossier') ||
    lower.includes('vault')
  ) {
    return 'Restricted File #407 Flagged';
  }
  if (
    lower.includes('frost') ||
    lower.includes('cold') ||
    lower.includes('freez') ||
    lower.includes('coat') ||
    lower.includes('breath')
  ) {
    return 'Thermal Anomaly Logged';
  }
  if (hasAnomaly || lower.includes('anomaly') || lower.includes('shadow') || lower.includes('figure')) {
    return 'Anomaly Report Logged';
  }
  if (lower.includes('flicker') || lower.includes('light') || lower.includes('ballast')) {
    return 'Electrical Advisory Noted';
  }
  if (lower.includes('bulkhead') || lower.includes('door') || lower.includes('seal')) {
    return 'Containment Inquiry Logged';
  }
  if (lower.includes('sign-out') || lower.includes('register') || lower.includes('reception')) {
    return 'Reception Register Noted';
  }
  if (lower.includes('vance') || lower.includes('memo') || lower.includes('handover')) {
    return 'Handover Record Checked';
  }
  return 'Routine Check-In Logged';
}

function beginNdjsonStream(res: express.Response): void {
  res.status(200);
  res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();
}

function writeNdjsonEvent(res: express.Response, payload: Record<string, unknown>): void {
  res.write(`${JSON.stringify(payload)}\n`);
}

async function streamTtsPcmChunks(
  res: express.Response,
  options: {
    model: 'gemini-3.8-flash-lite-tts' | 'gemini-3.8-flash-tts';
    text: string;
    voice: 'Charon' | 'Kore';
    style: string;
  },
): Promise<string | null> {
  try {
    const stream = await audioAi.interactions.create({
      model: options.model,
      input: [
        {
          type: 'text',
          text: options.text,
          annotations: [
            {
              type: 'speech_metadata',
              style: options.style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'en-US',
            voice: options.voice,
          },
        ],
      },
      stream: true,
      store: false,
    });

    let pendingChunks: Buffer[] = [];
    let pendingBytes = 0;
    let sentFirstBatch = false;

    const flushBatch = () => {
      if (pendingBytes === 0) return;
      const merged = pendingChunks.length === 1 ? pendingChunks[0] : Buffer.concat(pendingChunks, pendingBytes);
      pendingChunks = [];
      pendingBytes = 0;
      sentFirstBatch = true;
      writeNdjsonEvent(res, {
        type: 'audio',
        pcmBase64: merged.toString('base64'),
      });
    };

    for await (const event of stream) {
      if (event.event_type === 'step.delta' && event.delta?.type === 'audio' && event.delta.data) {
        const buf = Buffer.from(event.delta.data, 'base64');
        if (buf.length > 0) {
          pendingChunks.push(buf);
          pendingBytes += buf.length;
          // Flush very first audio slice after ~90ms of 24kHz L16 PCM (4320 bytes) for instant start,
          // then batch ~200ms slices (9600 bytes) for smooth zero-overhead streaming.
          const threshold = sentFirstBatch ? 9600 : 4320;
          if (pendingBytes >= threshold) {
            flushBatch();
          }
        }
      }
    }

    flushBatch();
    return null;
  } catch (ttsErr) {
    return ttsErr instanceof Error ? ttsErr.message : 'TTS audio generation failed';
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, radioReady: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/radio/transmit', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Configure it in Settings > Secrets to enable voiced dispatch transmissions.',
      });
      return;
    }

    const body = (req.body ?? {}) as RadioRequestBody;
    const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
    if (!rawMessage || rawMessage.length > 320) {
      res.status(400).json({
        error: 'Radio transmission message must be between 1 and 320 characters.',
      });
      return;
    }

    const shiftClock = typeof body.shiftClock === 'string' ? body.shiftClock.slice(0, 24) : '12:00 AM';
    const zone = typeof body.zone === 'string' ? body.zone.slice(0, 48) : 'Security Office';
    const lightsSummary = body.lights
      ? `Office overhead: ${body.lights.officeOverhead ? 'ON' : 'OFF'}, Desk lamp: ${body.lights.officeDeskLamp ? 'ON' : 'OFF'}, Corridor fluorescents: ${body.lights.corridorMain ? 'ON' : 'OFF'}`
      : 'Standard overnight lighting';
    const doorSummary = `Security Office door: ${body.doorOpen ? 'OPEN' : 'CLOSED'}, East Wing Bulkhead: ${body.bulkheadDoorOpen ? 'OPEN' : 'CLOSED'}, Suite 1408 Vault door: ${body.vault1408DoorOpen ? 'OPEN' : 'CLOSED'}`;
    const memoSummary = body.memoRead
      ? 'Officer has read R. Vance handover memo'
      : 'Officer has not yet read the desk handover memo';
    const receptionSummary = body.receptionLogRead
      ? 'Officer has read Reception Suite 1400 Sign-Out Register showing M. Hale 02:14 entry to Suite 1408'
      : '';
    const dossierSummary = body.haleDossierRead
      ? 'CRITICAL: Officer #408 HAS FOUND AND READ Marcus Hale (#407) Restricted Suite 1408 Cold-Vault Dossier in Closet 14-U'
      : 'Officer #408 has not yet read the hidden Closet 14-U #407 dossier';
    const ambientTempF =
      typeof body.ambientTempF === 'number' && Number.isFinite(body.ambientTempF)
        ? Math.max(-10, Math.min(80, Math.round(body.ambientTempF)))
        : 68;
    const thermalSummary =
      ambientTempF < 52
        ? `Ambient temperature at officer position has dropped abnormally to ${ambientTempF}°F (sub-freezing chill)`
        : `Ambient temperature: ${ambientTempF}°F`;

    const recentHistory = Array.isArray(body.history)
      ? body.history
          .slice(-3)
          .map((item) => `${item.role === 'officer' ? 'Officer #408' : 'H. Kellerman'}: ${String(item.text).slice(0, 180)}`)
          .join('\n')
      : '';

    const recentAnomaly =
      typeof body.recentAnomaly === 'string' && body.recentAnomaly.trim().length > 0
        ? body.recentAnomaly.trim().slice(0, 180)
        : '';

    const prompt = [
      `Floor 14 Telemetry: ${shiftClock} | Zone: ${zone} | ${thermalSummary} | ${lightsSummary} | ${doorSummary} | ${memoSummary}${receptionSummary ? ` | ${receptionSummary}` : ''} | ${dossierSummary}`,
      recentAnomaly ? `Recent Floor 14 Anomaly Observed: ${recentAnomaly}` : '',
      recentHistory ? `Recent Channel 04 Log:\n${recentHistory}` : '',
      `Officer #408 transmits: "${rawMessage}"`,
      `Respond concisely as H. Kellerman over Channel 04:`,
    ]
      .filter(Boolean)
      .join('\n');

    const voiceMode = body.voiceMode === 'expressive' ? 'expressive' : 'fast';
    const selectedTtsModel =
      voiceMode === 'expressive' ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';

    try {
      // 1. Sub-second dialogue generation (~0.7s via gemini-3.5-flash-lite)
      const rawReply = await generateFastDialogue(SUPERVISOR_SYSTEM_INSTRUCTION, prompt);
      const displayTranscript =
        sanitizeSpokenText(rawReply) || 'Copy, Officer 408. Remain on Floor 14 and log your sweep.';
      const channelNote = deriveChannelNote(rawMessage, Boolean(recentAnomaly));

      // 2. Immediately open NDJSON stream and push transcript so subtitle appears right away
      beginNdjsonStream(res);
      writeNdjsonEvent(res, {
        type: 'meta',
        speaker: 'H. Kellerman',
        callsign: 'DISPATCH · CH-04',
        transcript: displayTranscript,
        channelNote,
        ttsModel: selectedTtsModel,
      });

      // 3. Stream 24kHz PCM voice chunks in real time (~0.4s to first audio chunk)
      const audioWarning = await streamTtsPcmChunks(res, {
        model: selectedTtsModel,
        text: displayTranscript,
        voice: 'Charon',
        style:
          'Weary, calm, understated overnight corporate supervisor, low-register voice on a quiet late-night security radio',
      });

      writeNdjsonEvent(res, {
        type: 'done',
        audioWarning,
      });
      res.end();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to contact Night Dispatch.';
      console.error('[Radio API Error]', err);
      if (!res.headersSent) {
        res.status(502).json({
          error: `Dispatch channel error: ${msg}`,
        });
      } else {
        writeNdjsonEvent(res, { type: 'error', error: `Dispatch channel error: ${msg}` });
        res.end();
      }
    }
  });

  // Automated Floor 14 Building PA Intercom powered by gemini-3.8-flash-lite-tts streaming PCM
  app.post('/api/pa/announce', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Configure it in Settings > Secrets to enable voiced building announcements.',
      });
      return;
    }

    const body = (req.body ?? {}) as PaRequestBody;
    const shiftClock =
      typeof body.shiftClock === 'string' ? body.shiftClock.slice(0, 24) : '12:00 AM';
    const zone = typeof body.zone === 'string' ? body.zone.slice(0, 48) : 'Security Office 14-A';
    const corridorLit = body.lights?.corridorMain !== false;
    const ambientTempF =
      typeof body.ambientTempF === 'number' && Number.isFinite(body.ambientTempF)
        ? Math.max(-10, Math.min(80, Math.round(body.ambientTempF)))
        : 68;
    const haleContext = body.haleDossierRead
      ? 'File #407 containment cabinet accessed in Closet 14-U.'
      : '';

    try {
      const rawPa = await generateFastDialogue(
        PA_SYSTEM_INSTRUCTION,
        `Current time: ${shiftClock}. Security officer is in: ${zone}. Ambient Floor 14 temperature: ${ambientTempF}°F. East Corridor fluorescents: ${corridorLit ? 'ON' : 'OFF'}. ${haleContext} Generate one overnight Floor 14 PA announcement.`,
      );
      const transcript =
        sanitizeSpokenText(rawPa) ||
        'Attention Floor 14 personnel. Overnight containment lighting and stairwell locks remain active until zero six hundred hours.';

      beginNdjsonStream(res);
      writeNdjsonEvent(res, {
        type: 'meta',
        speaker: 'Meridian Building PA',
        callsign: 'INTERCOM · FLOOR 14',
        transcript,
        ttsModel: 'gemini-3.8-flash-lite-tts',
      });

      const audioWarning = await streamTtsPcmChunks(res, {
        model: 'gemini-3.8-flash-lite-tts',
        text: transcript,
        voice: 'Kore',
        style:
          'Calm, detached, clinical automated corporate building public-address intercom announcer',
      });

      writeNdjsonEvent(res, {
        type: 'done',
        audioWarning,
      });
      res.end();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Building PA intercom unavailable.';
      console.error('[PA API Error]', err);
      if (!res.headersSent) {
        res.status(502).json({ error: `PA intercom error: ${msg}` });
      } else {
        writeNdjsonEvent(res, { type: 'error', error: `PA intercom error: ${msg}` });
        res.end();
      }
    }
  });

  if (!isProd) {
    // HMR is disabled in AI Studio preview; serve a lightweight Vite client shim
    // so CSS injection (updateStyle/removeStyle) and import.meta.hot stay valid
    // without attempting a blocked WebSocket connection.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript; charset=utf-8').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    decline: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NIGHT SHIFT server listening on http://localhost:${PORT}`);
  });
}

void startServer();
