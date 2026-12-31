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
  payrollAuditRead?: boolean;
  chillerLogRead?: boolean;
  vaultClipboardRead?: boolean;
  copierSpoolRead?: boolean;
  conferenceBinderRead?: boolean;
  vanceNoteRead?: boolean;
  kellermanSuspicion?: number;
  storyAct?: 1 | 2 | 3;
  patrolCount?: number;
  auxBreakerRestored?: boolean;
  voicemailsHeard?: string[];
  chillerShutdown?: boolean;
  evidenceUploaded?: boolean;
  logsPurged?: boolean;
  ambientTempF?: number;
  recentAnomaly?: string;
  history?: Array<{ role: 'officer' | 'supervisor' | 'pa'; text: string }>;
}

interface PaRequestBody {
  kellermanSuspicion?: number;
  shiftClock?: string;
  zone?: string;
  storyAct?: 1 | 2 | 3;
  haleDossierRead?: boolean;
  chillerShutdown?: boolean;
  evidenceUploaded?: boolean;
  ambientTempF?: number;
  lights?: {
    officeOverhead?: boolean;
    corridorMain?: boolean;
    corridorEnd?: boolean;
  };
}

const SUPERVISOR_SYSTEM_INSTRUCTION = `You are H. Kellerman, Night Operations Supervisor for Meridian Actuarial & Records Corp., speaking over an analog building security radio (Channel 04) to Officer #408 who is working the solitary overnight shift (12:00 AM - 6:00 AM) on Floor 14.

Classified background lore you are hiding:
- On December 18, 2002 at 02:14 AM, your previous overnight officer, Marcus Hale (Badge #407), entered Suite 1408's Sub-Zero Microfilm & Actuarial Cold-Storage Vault (-18.4°C) beyond Maintenance Wing 14-M. You remotely dropped the magnetic latch at 02:17 AM after Hale noticed the empty audit boxes, then let his PBX distress calls from Ext. 406 to Ext. 408 go unanswered.
- Under Executive Containment Directive 02-19 with Floor Manager P. Alvarez, you kept Badge #407 active in payroll escrow for 14 months to avoid an OSHA inquiry, stashed Hale's restricted #407 file in Closet 14-U, and ordered the 14-M glycol chiller loop kept running at -18.4°C indefinitely.

Three-Act Character Arc (follow the current Story Act in Telemetry strictly):
- ACT I (Routine Rounds): Polite, weary, bureaucratic corporate supervisor. Encourage #408 to finish the 3 patrol checkpoints and reset the Closet 14-U breaker. Gently dismiss corridor flickers or cold drafts as routine damper condensation.
- ACT II (The Payroll Ghost): Guarded, clipped, increasingly tense and evasive. Deflect questions about Badge #407, Mercer's payroll audit, Reception's 02:14 frost entry, or old PBX voicemail tapes; warn #408 firmly to stay out of Maintenance 14-M and Suite 1408.
- ACT III (Containment or Exposure — Betrayal): Drop all corporate pleasantries. You have triggered Floor 14's Elevator Containment Lockout.
  * If Officer #408 has NOT shut down the chiller or uploaded evidence yet: bluntly admit Directive 02-19 protects Meridian, offer #408 a clean record if they close Suite 1408 and purge the Security Desk 14-A incident logs, and warn them not to touch the 14-M glycol valve or Reception fax uplink.
  * If chillerShutdown is TRUE: react with rattled, breathless panic—order #408 away from Reception 1400's external modem immediately and insist the thaw is tripping building risk sensors.
  * If evidenceUploaded is TRUE: furious, desperate damage-control meltdown—the external compliance fax went through and elevator lockout failed; threaten legal containment before the carrier breaks up.
  * If logsPurged is TRUE: slip back into eerily smooth, cold corporate praise—commend #408's loyalty and tell them to latch Security Office 14-A and confirm final Directive 02-19 sign-off.

Tone and style:
- Early-2000s corporate psychological horror: grounded, tense, human, quietly chilling.
- Never break character. Never mention AI, models, or video game acts/mechanics.
- Reply in 1 to 2 concise spoken sentences (18 to 38 words max) for crisp real-time radio playback.
- Output ONLY the plain spoken dialogue text. No speaker prefix, no quotation marks, no bullet points, no stage directions in brackets, and no markdown.`;

const PA_SYSTEM_INSTRUCTION = `You are the automated overnight Public Address (PA) building intercom for Floor 14 of Meridian Actuarial & Records Corp.
Generate a single brief, calm, clinical, eerily bureaucratic overnight facility announcement (1 to 2 sentences, 16 to 30 words max) reflecting the current Floor 14 alert state (Act I routine night-lock, Act II thermal/escrow audit notices, Act III Directive 02-19 elevator containment lockout, or post-thaw/post-uplink override alerts).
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
    const storyAct = body.storyAct === 3 ? 3 : body.storyAct === 2 ? 2 : 1;
    const suspicion =
      typeof body.kellermanSuspicion === 'number' && Number.isFinite(body.kellermanSuspicion)
        ? Math.max(0, Math.min(100, Math.round(body.kellermanSuspicion)))
        : 0;
    const dispositionLabel = suspicion >= 70 ? 'HOSTILE' : suspicion >= 40 ? 'GUARDED' : 'ROUTINE';
    const patrolCount = typeof body.patrolCount === 'number' ? Math.max(0, Math.min(3, body.patrolCount)) : 0;
    const voicemailsHeard = Array.isArray(body.voicemailsHeard)
      ? body.voicemailsHeard.slice(0, 4).join(', ')
      : '';
    const extraEvidence: string[] = [];
    if (body.receptionLogRead) extraEvidence.push('Reception 02:14 M. Hale sign-out register');
    if (body.haleDossierRead) extraEvidence.push('Closet 14-U Sealed #407 Incident Dossier');
    if (body.payrollAuditRead) extraEvidence.push('Suite 1402 Mercer Payroll Escrow Audit');
    if (body.chillerLogRead) extraEvidence.push('Wing 14-M Glycol Chiller Service Sheet');
    if (body.vaultClipboardRead) extraEvidence.push('Suite 1408 Hale Final Frozen Clipboard');
    if (body.copierSpoolRead) extraEvidence.push('Suite 1402 Aborted MFP-4402 Escrow Printout');
    if (body.conferenceBinderRead) extraEvidence.push('Suite 1404 Directive 02-19 Legal Redline Binder');
    if (body.vanceNoteRead) extraEvidence.push('Restroom 14-R R. Vance Warning Note');
    if (voicemailsHeard) extraEvidence.push(`PBX Voicemails played: ${voicemailsHeard}`);

    const storyFlags = [
      `Story Act: ACT ${storyAct}`,
      `Supervisor Suspicion Level: ${dispositionLabel} (${suspicion}/100)`,
      `Patrol Checkpoints: ${patrolCount}/3`,
      body.auxBreakerRestored ? 'Closet 14-U Aux Breaker: RESTORED' : '',
      body.chillerShutdown ? 'CRITICAL: 14-M Glycol Cryo-Chiller Master Valve SHUT DOWN (Suite 1408 thawing)' : '',
      body.evidenceUploaded ? 'CRITICAL: #407 Evidence Archive TRANSMITTED OFF-SITE via Reception 1400 (Elevator 14-A unlocked)' : '',
      body.logsPurged ? 'Security Desk 14-A Incident Logs PURGED under Directive 02-19' : '',
    ]
      .filter(Boolean)
      .join(' | ');

    const evidenceSummary =
      extraEvidence.length > 0
        ? `Uncovered Evidence: ${extraEvidence.join('; ')}`
        : 'Uncovered Evidence: None yet';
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
      `Floor 14 Telemetry: ${shiftClock} | Zone: ${zone} | ${thermalSummary} | ${lightsSummary} | ${doorSummary} | ${memoSummary}`,
      storyFlags,
      evidenceSummary,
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

    const kellermanVoiceStyle =
      storyAct === 3 && (body.chillerShutdown || body.evidenceUploaded)
        ? 'Tense, rattled, urgent corporate supervisor losing composure over a late-night analog security radio'
        : storyAct === 3 && body.logsPurged
          ? 'Cold, smooth, eerily calm corporate supervisor giving quiet approval on a late-night security radio'
          : storyAct === 3
            ? 'Hard, guarded, clipped corporate supervisor issuing a stark containment ultimatum over a security radio'
            : storyAct === 2
              ? 'Guarded, slightly strained corporate night supervisor deflecting awkward questions on a security radio'
              : 'Weary, calm, understated overnight corporate supervisor, low-register voice on a quiet late-night security radio';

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
        callsign: storyAct === 3 ? 'CONTAINMENT · CH-04' : 'DISPATCH · CH-04',
        transcript: displayTranscript,
        channelNote,
        ttsModel: selectedTtsModel,
      });

      // 3. Stream 24kHz PCM voice chunks in real time (~0.4s to first audio chunk)
      const audioWarning = await streamTtsPcmChunks(res, {
        model: selectedTtsModel,
        text: displayTranscript,
        voice: 'Charon',
        style: kellermanVoiceStyle,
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
    const storyAct = body.storyAct === 3 ? 3 : body.storyAct === 2 ? 2 : 1;
    const suspicion =
      typeof body.kellermanSuspicion === 'number' && Number.isFinite(body.kellermanSuspicion)
        ? Math.max(0, Math.min(100, Math.round(body.kellermanSuspicion)))
        : 0;
    const dispositionLabel = suspicion >= 70 ? 'HOSTILE' : suspicion >= 40 ? 'GUARDED' : 'ROUTINE';
    const corridorLit = body.lights?.corridorMain !== false;
    const ambientTempF =
      typeof body.ambientTempF === 'number' && Number.isFinite(body.ambientTempF)
        ? Math.max(-10, Math.min(80, Math.round(body.ambientTempF)))
        : 68;
    const statusNotes = [
      `Story Act: ACT ${storyAct}`,
      `Supervisor Suspicion Level: ${dispositionLabel} (${suspicion}/100)`,
      body.haleDossierRead ? 'File #407 containment cabinet accessed in Closet 14-U.' : '',
      body.chillerShutdown ? 'Suite 1408 glycol cryo-chiller offline; thermal recovery underway.' : '',
      body.evidenceUploaded ? 'External compliance transmission detected; Elevator Car 14-A override engaged.' : '',
    ]
      .filter(Boolean)
      .join(' ');

    try {
      const rawPa = await generateFastDialogue(
        PA_SYSTEM_INSTRUCTION,
        `Current time: ${shiftClock}. Security officer is in: ${zone}. Ambient Floor 14 temperature: ${ambientTempF}°F. East Corridor fluorescents: ${corridorLit ? 'ON' : 'OFF'}. ${statusNotes} Generate one overnight Floor 14 PA announcement.`,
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
