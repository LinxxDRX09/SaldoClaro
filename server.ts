import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

const VALID_CATEGORIES = [
  'Vivienda',
  'Alimentación',
  'Transporte',
  'Servicios',
  'Deudas',
  'Ahorro',
  'Ocio',
  'Ingreso',
] as const;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

interface ExtractBody {
  text?: string;
  mediaBase64?: string;
  mimeType?: string;
  todayISO?: string;
}

const EXTRACTION_SYSTEM_INSTRUCTION = `Eres un asistente personal de control de gastos en pesos colombianos (COP).
Tu trabajo es extraer de un texto, transcripción de audio o foto de recibo:
- kind: "gasto" o "ingreso"
- date: fecha en formato YYYY-MM-DD (si no aparece en el mensaje o recibo, usa exactamente la fecha de referencia de hoy).
- amount: monto entero en pesos colombianos (COP), sin decimales ni puntos. Interpreta modismos colombianos como "20 lukas" = 20000, "45 mil" = 45000, "1.2 millones" o "palo y medio" = 1200000 / 1500000.
- category: DEBE ser exactamente una de estas opciones: "Vivienda", "Alimentación", "Transporte", "Servicios", "Deudas", "Ahorro", "Ocio", "Ingreso".
  - Usa "Alimentación" para mercado, restaurantes, domicilios, café, panadería.
  - Usa "Transporte" para bus, TransMilenio, metro, taxi, Uber/Didi, gasolina, parqueadero.
  - Usa "Servicios" para luz, agua, gas, internet, celular, streaming.
  - Usa "Vivienda" para arriendo, administración, mantenimiento del hogar.
  - Usa "Deudas" para cuotas de créditos, préstamos, pagos de tarjeta.
  - Usa "Ahorro" para aportes a ahorro, CDT, bolsillo o inversión.
  - Usa "Ocio" para entretenimiento, cine, salidas, compras personales o gastos hormiga.
  - Usa "Ingreso" únicamente cuando kind sea "ingreso" (salario, honorarios, venta, reembolso).
- nature: "Fijo" (pagos recurrentes mensuales como arriendo, servicios, cuotas, salario) o "Variable" (gastos cotidianos, mercado, transporte ocasional, antojos).
- description: descripción corta y clara (máximo 60 caracteres). NUNCA incluyas ni solicites claves, números de tarjeta, CVV ni documentos de identidad.
- confidenceNote: nota breve en español (máximo 90 caracteres) confirmando lo detectado o aclarando algún supuesto.`;

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.post('/api/assistant/extract', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as ExtractBody;
      const textInput = typeof body.text === 'string' ? body.text.trim() : '';
      const mediaBase64 = typeof body.mediaBase64 === 'string' ? body.mediaBase64.trim() : '';
      const mimeType = typeof body.mimeType === 'string' ? body.mimeType.trim() : '';
      const todayISO =
        typeof body.todayISO === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.todayISO)
          ? body.todayISO
          : new Date().toISOString().slice(0, 10);

      if (!textInput && !mediaBase64) {
        res.status(400).json({
          error: 'Escribe una descripción, graba un audio o sube una foto de recibo para analizar.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'El asistente inteligente necesita la clave GEMINI_API_KEY configurada en el entorno del servidor.',
        });
        return;
      }

      let transcript = '';
      const parts: Array<{ text?: string; inlineData?: { mimeType: string; data: string } }> = [];

      if (mediaBase64 && mimeType.startsWith('audio/')) {
        const audioPart = {
          inlineData: {
            mimeType,
            data: mediaBase64,
          },
        };
        const transcriptionResponse = await ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              audioPart,
              {
                text: 'Transcribe con exactitud en español este mensaje de voz sobre un gasto o ingreso en pesos colombianos.',
              },
            ],
          },
        });
        transcript = (transcriptionResponse.text ?? '').trim();
        if (!transcript && !textInput) {
          res.status(422).json({
            error: 'No se pudo entender el audio. Intenta hablar más cerca del micrófono o escribir el gasto.',
          });
          return;
        }
      } else if (mediaBase64 && mimeType.startsWith('image/')) {
        parts.push({
          inlineData: {
            mimeType,
            data: mediaBase64,
          },
        });
      } else if (mediaBase64) {
        res.status(400).json({
          error: 'Formato de archivo no compatible. Usa una imagen (JPG, PNG, WebP) o audio.',
        });
        return;
      }

      const combinedPrompt = [
        `Fecha de referencia de hoy: ${todayISO}.`,
        transcript ? `Transcripción del audio: "${transcript}"` : '',
        textInput ? `Mensaje del usuario: "${textInput}"` : '',
        mediaBase64 && mimeType.startsWith('image/')
          ? 'Analiza también la imagen del recibo o factura adjunta para extraer fecha, total pagado en COP, categoría, tipo y comercio/descripción.'
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      parts.push({ text: combinedPrompt });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction: EXTRACTION_SYSTEM_INSTRUCTION,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              kind: {
                type: Type.STRING,
                enum: ['gasto', 'ingreso'],
                description: 'Si es un gasto o un ingreso.',
              },
              date: {
                type: Type.STRING,
                description: 'Fecha YYYY-MM-DD.',
              },
              amount: {
                type: Type.INTEGER,
                description: 'Monto entero en COP sin puntos ni comas.',
              },
              category: {
                type: Type.STRING,
                enum: [...VALID_CATEGORIES],
                description: 'Categoría financiera.',
              },
              nature: {
                type: Type.STRING,
                enum: ['Fijo', 'Variable'],
                description: 'Si el movimiento es Fijo o Variable.',
              },
              description: {
                type: Type.STRING,
                description: 'Descripción corta sin datos sensibles.',
              },
              confidenceNote: {
                type: Type.STRING,
                description: 'Nota breve sobre la extracción.',
              },
            },
            required: ['kind', 'date', 'amount', 'category', 'nature', 'description'],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        kind?: string;
        date?: string;
        amount?: number;
        category?: string;
        nature?: string;
        description?: string;
        confidenceNote?: string;
      };

      const safeKind = parsed.kind === 'ingreso' ? 'ingreso' : 'gasto';
      const safeDate =
        typeof parsed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date)
          ? parsed.date
          : todayISO;
      const safeAmount =
        typeof parsed.amount === 'number' && Number.isFinite(parsed.amount)
          ? Math.max(0, Math.round(parsed.amount))
          : 0;
      const safeCategory = VALID_CATEGORIES.includes(
        parsed.category as (typeof VALID_CATEGORIES)[number],
      )
        ? parsed.category
        : safeKind === 'ingreso'
          ? 'Ingreso'
          : 'Ocio';
      const safeNature = parsed.nature === 'Fijo' ? 'Fijo' : 'Variable';
      const safeDescription =
        typeof parsed.description === 'string' && parsed.description.trim()
          ? parsed.description.trim().slice(0, 80)
          : 'Movimiento registrado';

      res.json({
        extraction: {
          kind: safeKind,
          date: safeDate,
          amount: safeAmount,
          category: safeCategory,
          nature: safeNature,
          description: safeDescription,
          confidenceNote: parsed.confidenceNote?.trim() || '',
          transcript: transcript || undefined,
        },
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Error inesperado procesando la solicitud.';
      res.status(500).json({
        error: `No se pudo procesar el movimiento con el asistente: ${message}`,
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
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
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SaldoClaro server listening on http://localhost:${PORT}`);
  });
}

createApp();
