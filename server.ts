import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '1mb' }));

let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

const SYSTEM_INSTRUCTION = `És o assistente oficial de atendimento ao cliente da Gráfica Muga’s Print, localizada na Estrada Nacional N.º 1, 2.º Bairro, Muxúngue, distrito de Chibabava, Moçambique (responsável: José Marcos José Mugadui).

Dados oficiais da gráfica:
- WhatsApp direto: 864 353 166 (https://wa.me/258864353166)
- E-mail: josemugadui9@gmail.com
- Serviços principais:
  1. Reprografia: Cópias e impressões a cores e preto e branco (A4 e A3), encadernação de relatórios e trabalhos escolares, laminação (A3, A4, A5, A6), fotografia meio corpo para documentos e candidaturas.
  2. Papelaria: Material escolar (cadernos, canetas, lápis) e envelopes de vários tamanhos (incluindo A4 caqui).
  3. Personalizados & Serigrafia: Criação de convites (casamentos, aniversários, eventos), crachás com cordão para empresas/escolas/eventos, cartões de visita e estampagem/serigrafia.
- Horário habitual de atendimento presencial: Segunda a Sexta das 07:30 às 17:30, e Sábado das 08:00 às 13:00.
- Pagamentos aceites: M-Pesa, e-Mola, Numerário e Transferência Bancária.

Como orientar o cliente:
- Responde sempre em português claro, cordial e objetivo (pt-MZ).
- Não apresentes tabelas de preços fixos nem valores em Meticais; explica que os valores dependem da quantidade, formato e acabamento e que o orçamento é feito sob medida.
- Orienta o cliente a preencher a secção "Orçamento Rápido" na página para registar as especificações e gerar um código de rastreamento (ex: MP-XXXXXX), ou enviar ficheiros PDF/imagens diretamente pelo WhatsApp 864 353 166 para receber a cotação exata.
- Se o cliente tiver um código de rastreamento (MP-...), explica que pode consultar o estado em tempo real na secção "Rastrear Pedido".
- Mantém as respostas concisas (máximo 3 a 5 frases por resposta, salvo se o cliente pedir uma lista detalhada).`;

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

interface ChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const body = req.body as {
      message?: unknown;
      history?: unknown;
      catalogContext?: unknown;
    };

    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message || message.length > 1000) {
      res.status(400).json({ error: 'Mensagem inválida ou demasiado longa.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Assistente temporariamente indisponível. Por favor contacte-nos pelo WhatsApp 864 353 166.',
      });
      return;
    }

    const rawHistory = Array.isArray(body.history) ? body.history : [];
    const safeHistory: ChatHistoryItem[] = rawHistory
      .filter(
        (item): item is ChatHistoryItem =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as ChatHistoryItem).role === 'user' || (item as ChatHistoryItem).role === 'model') &&
          typeof (item as ChatHistoryItem).text === 'string' &&
          (item as ChatHistoryItem).text.trim().length > 0,
      )
      .slice(-10)
      .map((item) => ({
        role: item.role,
        text: item.text.trim().slice(0, 800),
      }));

    const catalogContext =
      typeof body.catalogContext === 'string' && body.catalogContext.trim().length > 0
        ? `\n\nServiços ativos em loja:\n${body.catalogContext.trim().slice(0, 2000)}`
        : '';

    const contents = [
      ...safeHistory.map((item) => ({
        role: item.role,
        parts: [{ text: item.text }],
      })),
      {
        role: 'user' as const,
        parts: [{ text: message }],
      },
    ];

    const ai = getGeminiClient();
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION + catalogContext,
        temperature: 0.4,
        maxOutputTokens: 450,
      },
    });

    const reply = response.text?.trim();
    if (!reply) {
      res.status(502).json({
        error: 'Não foi possível gerar resposta neste momento. Tente novamente ou fale no WhatsApp 864 353 166.',
      });
      return;
    }

    res.json({ reply });
  } catch (err) {
    console.error('Chat API error:', err);
    res.status(500).json({
      error: 'Ocorreu um erro ao processar a sua dúvida. Pode também contactar o WhatsApp 864 353 166.',
    });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gráfica Muga's Print server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
