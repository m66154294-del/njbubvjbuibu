import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type { Content, Part } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

type ModelMode = 'fast' | 'balanced' | 'deep';

interface IncomingAttachment {
  name: string;
  mimeType: string;
  data: string; // base64 for binary/images, or utf-8 text for text files
  kind: 'image' | 'file';
}

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
  attachments?: IncomingAttachment[];
}

interface ChatStreamBody {
  messages: IncomingMessage[];
  modelMode?: ModelMode;
  systemInstruction?: string;
  useWebSearch?: boolean;
}

interface TitleRequestBody {
  userMessage: string;
  assistantMessage?: string;
  uiLang?: 'ar' | 'en';
}

interface SourceCitation {
  title: string;
  uri: string;
}

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getModelConfig(mode: ModelMode | undefined): {
  model: string;
  thinkingLevel: ThinkingLevel;
} {
  switch (mode) {
    case 'fast':
      return {
        model: 'gemini-3.5-flash-lite',
        thinkingLevel: ThinkingLevel.MINIMAL,
      };
    case 'deep':
      return {
        model: 'gemini-4-hydrogen',
        thinkingLevel: ThinkingLevel.HIGH,
      };
    case 'balanced':
    default:
      return {
        model: 'gemini-4-hydrogen',
        thinkingLevel: ThinkingLevel.LOW,
      };
  }
}

function buildContents(messages: IncomingMessage[]): Content[] {
  const contents: Content[] = [];

  for (const msg of messages) {
    const parts: Part[] = [];

    if (msg.attachments && Array.isArray(msg.attachments)) {
      for (const att of msg.attachments) {
        if (!att?.data || !att?.mimeType) continue;
        if (att.kind === 'image' || att.mimeType.startsWith('image/') || att.mimeType === 'application/pdf') {
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.data,
            },
          });
        } else {
          parts.push({
            text: `\n[ملف مرفق: ${att.name}]\n\`\`\`\n${att.data}\n\`\`\`\n`,
          });
        }
      }
    }

    if (msg.text && msg.text.trim().length > 0) {
      parts.push({ text: msg.text });
    } else if (parts.length === 0) {
      parts.push({ text: ' ' });
    }

    contents.push({
      role: msg.role === 'model' ? 'model' : 'user',
      parts,
    });
  }

  return contents;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (rawMessage === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 500,
      message:
        'مفتاح API غير مضبوط. يرجى التأكد من إعداد GEMINI_API_KEY في لوحة الأسرار (Settings > Secrets).',
    };
  }

  if (rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('403')) {
    return {
      status: 403,
      message:
        'تعذر التحقق من صلاحية مفتاح API. يرجى التحقق من المفتاح في لوحة الإعدادات (Settings > Secrets).',
    };
  }

  if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
    return {
      status: 429,
      message:
        'تم تجاوز حد الطلبات المسموح به حالياً. يرجى المحاولة مرة أخرى بعد قليل.',
    };
  }

  return {
    status: 500,
    message: rawMessage || 'حدث خطأ أثناء الاتصال بخادم الذكاء الاصطناعي.',
  };
}

const DEFAULT_SYSTEM_PROMPT = [
  'أنت مساعد ذكاء اصطناعي متقدم وودود ودقيق.',
  'أجب بنفس لغة المستخدم (العربية الفصحى الواضحة والسلسة إذا سألك بالعربية، أو الإنجليزية إذا سألك بالإنجليزية) ما لم يطلب خلاف ذلك.',
  'نسّق إجاباتك بوضوح باستخدام Markdown عند الحاجة (عناوين منظمة، نقاط، جداول، وكتل برمجية محددة اللغة مثل ```python أو ```ts).',
  'إذا لم تكن متأكداً من معلومة حديثة أو متغيرة ولم يكن البحث مفعّلاً، وضّح ذلك بأمانة.',
].join('\n');

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat/stream', async (req: Request, res: Response) => {
    const body = req.body as ChatStreamBody | undefined;
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      res.status(400).json({ error: 'يجب إرسال رسالة واحدة على الأقل.' });
      return;
    }

    let ai: GoogleGenAI;
    try {
      ai = createAiClient();
    } catch (err) {
      const formatted = formatApiError(err);
      res.status(formatted.status).json({ error: formatted.message });
      return;
    }

    const { model, thinkingLevel } = getModelConfig(body.modelMode);
    const contents = buildContents(body.messages);

    const customSys = typeof body.systemInstruction === 'string' ? body.systemInstruction.trim() : '';
    const combinedSystemInstruction = customSys
      ? `${DEFAULT_SYSTEM_PROMPT}\n\nتعليمات المستخدم الإضافية:\n${customSys}`
      : DEFAULT_SYSTEM_PROMPT;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let clientClosed = false;
    req.on('close', () => {
      clientClosed = true;
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (clientClosed || res.writableEnded) return;
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    };

    try {
      const stream = await ai.models.generateContentStream({
        model,
        contents,
        config: {
          systemInstruction: combinedSystemInstruction,
          thinkingConfig: { thinkingLevel },
          ...(body.useWebSearch ? { tools: [{ googleSearch: {} }] } : {}),
        },
      });

      const seenUris = new Set<string>();
      const collectedSources: SourceCitation[] = [];

      for await (const chunk of stream) {
        if (clientClosed) break;

        const text = chunk.text;
        if (text) {
          sendEvent({ type: 'delta', text });
        }

        const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(groundingChunks)) {
          for (const gChunk of groundingChunks) {
            const uri = gChunk?.web?.uri;
            const title = gChunk?.web?.title;
            if (uri && !seenUris.has(uri)) {
              seenUris.add(uri);
              collectedSources.push({
                uri,
                title: title || uri,
              });
            }
          }
        }
      }

      if (!clientClosed && collectedSources.length > 0) {
        sendEvent({ type: 'sources', sources: collectedSources });
      }

      if (!clientClosed) {
        sendEvent({ type: 'done' });
      }
      if (!res.writableEnded) {
        res.end();
      }
    } catch (err) {
      const formatted = formatApiError(err);
      sendEvent({ type: 'error', error: formatted.message });
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  app.post('/api/chat/title', async (req: Request, res: Response) => {
    const body = req.body as TitleRequestBody | undefined;
    const userMessage = body?.userMessage?.trim();
    if (!userMessage) {
      res.status(400).json({ error: 'Missing userMessage' });
      return;
    }

    try {
      const ai = createAiClient();
      const snippet = userMessage.slice(0, 400);
      const replySnippet = (body?.assistantMessage || '').slice(0, 300);

      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: `اكتب عنواناً موجزاً جداً (من 3 إلى 5 كلمات فقط، بدون علامات تنصيص أو ترقيم) يلخص موضوع هذه المحادثة بنفس لغة الرسالة:\nالمستخدم: ${snippet}\n${replySnippet ? `المساعد: ${replySnippet}` : ''}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        },
      });

      const title = (response.text || '').replace(/["«»*#]/g, '').trim().slice(0, 60);
      res.json({ title: title || snippet.slice(0, 40) });
    } catch {
      res.json({ title: userMessage.slice(0, 40) });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
