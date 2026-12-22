import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const LANGUAGE_LABELS: Record<string, string> = {
  'en-IN': 'English (India)',
  'te-IN': 'Telugu (తెలుగు)',
  'hi-IN': 'Hindi (हिन्दी)',
};

async function createServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'EasyTalk',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/assistant', async (req, res) => {
    try {
      const body = req.body as {
        message?: unknown;
        language?: unknown;
        mode?: unknown;
        contextCards?: unknown;
      };

      const message = typeof body.message === 'string' ? body.message.trim() : '';
      const language =
        typeof body.language === 'string' && body.language in LANGUAGE_LABELS
          ? body.language
          : 'en-IN';
      const mode = typeof body.mode === 'string' ? body.mode : 'assist';
      const contextCards = Array.isArray(body.contextCards)
        ? body.contextCards
            .filter((item): item is string => typeof item === 'string')
            .slice(0, 12)
        : [];

      if (!message || message.length > 600) {
        res.status(400).json({ error: 'Please enter a short message (1–600 characters).' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'AI assistant is not configured yet. Check your API key in Settings > Secrets, or continue using the offline communication board.',
        });
        return;
      }

      const langLabel = LANGUAGE_LABELS[language];
      const systemInstruction = [
        `You are the EasyTalk Assistive Communication Voice Agent helping a person with speech, visual, or motor disabilities communicate clearly, calmly, and independently.`,
        `Respond strictly in ${langLabel}.`,
        mode === 'refine'
          ? `Turn the user's short keywords or draft into 1 natural, polite, ready-to-speak sentence. Return ONLY the spoken sentence without quotes or markdown.`
          : mode === 'expand'
            ? `Suggest 3 short, practical spoken phrases (one per line, max 8 words each) relevant to the user's message. No numbering, bullets, or markdown.`
            : `Reply empathetically in 1–2 concise, clear sentences suitable for text-to-speech playback. Plain text only.`,
        contextCards.length > 0
          ? `User's active communication board cards: ${contextCards.join(', ')}.`
          : '',
      ]
        .filter(Boolean)
        .join(' ');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: message,
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'minimal' },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'No response text was returned by the assistant.' });
        return;
      }

      res.json({ text, language, mode });
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Unexpected assistant error.';
      console.error('[/api/assistant] error:', errorMessage);
      const status =
        errorMessage.includes('PERMISSION_DENIED') || errorMessage.includes('API_KEY_INVALID')
          ? 403
          : errorMessage.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 500;
      res.status(status).json({
        error:
          status === 403
            ? 'API key could not be verified. Please check Settings > Secrets.'
            : status === 429
              ? 'Assistant rate limit reached. Please try again shortly.'
              : 'Could not reach the AI assistant right now. You can continue using EasyTalk offline.',
      });
    }
  });

  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        // Attach Vite 8's WebSocket upgrade handler directly to the Express
        // HTTP server on port 3000 instead of spinning up port 24678 (which
        // is unreachable behind the preview proxy).
        ws: { server: httpServer },
        watch: null,
      } as Record<string, unknown>,
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`EasyTalk server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start EasyTalk server:', err);
  process.exit(1);
});
