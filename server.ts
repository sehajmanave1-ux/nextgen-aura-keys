import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_AUDIO_BASE64_CHARS = 12 * 1024 * 1024;
const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/aac',
  'audio/flac',
]);

type WhisperFlowMode = 'clean' | 'concise' | 'verbatim';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function sanitizeMimeType(rawMime: unknown): string | null {
  if (typeof rawMime !== 'string') return null;
  const base = rawMime.split(';')[0]?.trim().toLowerCase();
  if (!base || !ALLOWED_AUDIO_MIME_TYPES.has(base)) return null;
  return base;
}

function sanitizeMode(rawMode: unknown): WhisperFlowMode {
  if (rawMode === 'verbatim' || rawMode === 'concise') return rawMode;
  return 'clean';
}

async function polishTranscript(
  rawText: string,
  contextText: string,
  mode: WhisperFlowMode
): Promise<string> {
  const trimmed = rawText.trim();
  if (!trimmed || mode === 'verbatim') {
    return trimmed;
  }

  const styleInstruction =
    mode === 'concise'
      ? 'Tighten wordy phrasing into crisp, natural sentences while preserving every fact, name, number, and intent.'
      : 'Keep the speaker voice and full meaning natural while removing filler words (um, uh, like, you know), fixing punctuation and capitalization, and resolving mid-sentence self-corrections (e.g., "Tuesday—actually Thursday" -> "Thursday").';

  const contextBlock = contextText.trim()
    ? `Draft text already in composer (for tone and continuity only, do NOT repeat it): """${contextText.slice(-260)}"""`
    : 'No existing composer text.';

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      systemInstruction:
        'You are the WhisperFlow dictation formatter for a mobile keyboard. Return ONLY the cleaned dictated text ready to insert into a chat input—no quotes, no commentary, no markdown fences.',
    },
    contents: [
      `${styleInstruction}\n${contextBlock}\n\nRaw speech transcript:\n${trimmed}`,
    ],
  });

  const polished = response.text?.trim();
  return polished && polished.length > 0 ? polished : trimmed;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.post('/api/whisperflow/transcribe', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Gemini API key is not configured on the server.',
        });
      }

      const body = req.body as {
        audioBase64?: unknown;
        mimeType?: unknown;
        contextText?: unknown;
        mode?: unknown;
      };

      const cleanMime = sanitizeMimeType(body?.mimeType);
      if (!cleanMime) {
        return res.status(400).json({
          error: 'Unsupported or missing audio format.',
        });
      }

      if (typeof body?.audioBase64 !== 'string' || body.audioBase64.trim().length < 32) {
        return res.status(400).json({
          error: 'Audio recording payload is empty or invalid.',
        });
      }

      const audioBase64 = body.audioBase64.replace(/^data:[^;]+;base64,/, '').trim();
      if (audioBase64.length > MAX_AUDIO_BASE64_CHARS || !/^[A-Za-z0-9+/=]+$/.test(audioBase64)) {
        return res.status(400).json({
          error: 'Audio recording exceeds size limit or contains invalid encoding.',
        });
      }

      const mode = sanitizeMode(body?.mode);
      const contextText = typeof body?.contextText === 'string' ? body.contextText : '';

      const transcribeResponse = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: [
          {
            text: 'Transcribe the spoken audio accurately in its original language. Return only the spoken words without timestamps or speaker labels.',
          },
          {
            inlineData: {
              mimeType: cleanMime,
              data: audioBase64,
            },
          },
        ],
      });

      const rawText = (transcribeResponse.text ?? '').trim();
      if (!rawText) {
        return res.json({
          rawText: '',
          text: '',
          mode,
          model: 'gemini-3.5-transcribe',
        });
      }

      const polishedText = await polishTranscript(rawText, contextText, mode);

      return res.json({
        rawText,
        text: polishedText,
        mode,
        model: mode === 'verbatim' ? 'gemini-3.5-transcribe' : 'gemini-3.5-transcribe + gemini-4-hydrogen',
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'WhisperFlow transcription failed.';
      return res.status(502).json({
        error: message.includes('API_KEY')
          ? 'Server Gemini API credentials could not be verified.'
          : 'Unable to transcribe speech right now. Please try again.',
      });
    }
  });

  app.post('/api/whisperflow/polish', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Gemini API key is not configured on the server.',
        });
      }

      const body = req.body as {
        rawText?: unknown;
        contextText?: unknown;
        mode?: unknown;
      };

      if (typeof body?.rawText !== 'string' || !body.rawText.trim()) {
        return res.status(400).json({ error: 'Transcript text is required.' });
      }

      if (body.rawText.length > 8000) {
        return res.status(400).json({ error: 'Transcript text exceeds maximum length.' });
      }

      const mode = sanitizeMode(body?.mode);
      const contextText = typeof body?.contextText === 'string' ? body.contextText : '';
      const text = await polishTranscript(body.rawText, contextText, mode);

      return res.json({
        rawText: body.rawText.trim(),
        text,
        mode,
        model: 'gemini-4-hydrogen',
      });
    } catch {
      return res.status(502).json({
        error: 'Unable to polish dictated text right now.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(disableHmr ? { hmr: false, ws: false } : {}),
      },
      appType: 'spa',
    });

    if (disableHmr) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const result = await vite.transformRequest('/@vite/client');
          if (!result) return next();
          const patched = result.code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled when DISABLE_HMR=true */'
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          return res.send(patched);
        } catch {
          return next();
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BlurBoard server listening on http://0.0.0.0:${PORT}`);
  });
}

createApp();
