import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import JSZip from 'jszip';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface VehicleContextPayload {
  rpm?: number;
  speed?: number;
  engineTemp?: number;
  fuelLevel?: number;
  voltage?: number;
  gear?: string;
  acPower?: boolean;
  acTemp?: number;
  headlightsOn?: boolean;
  fmFrequency?: number;
  locationLabel?: string | null;
}

interface HiluxAiRequestBody {
  query?: string;
  history?: ChatHistoryTurn[];
  vehicleContext?: VehicleContextPayload;
}

function stripMarkdownForSpeech(raw: string): string {
  return raw
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/#{1,6}\s*/g, '')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Full Project Source Code + Assets ZIP Exporter (excludes secrets/.env and build artifacts)
  app.get('/api/export-full-source', async (_req, res) => {
    try {
      const zip = new JSZip();
      const allowedRootFiles = [
        'package.json',
        'tsconfig.json',
        'vite.config.ts',
        'index.html',
        'server.ts',
        'metadata.json',
        '.env.example',
        '.gitignore',
      ];

      for (const fileName of allowedRootFiles) {
        const fullPath = path.join(__dirname, fileName);
        if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
          zip.file(fileName, fs.readFileSync(fullPath));
        }
      }

      const addDirRecursively = (absDir: string, zipPrefix: string) => {
        if (!fs.existsSync(absDir)) return;
        for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
          if (entry.name.startsWith('.env') || entry.name === 'node_modules' || entry.name === 'dist') {
            continue;
          }
          const absEntry = path.join(absDir, entry.name);
          const zipPath = zipPrefix ? `${zipPrefix}/${entry.name}` : entry.name;
          if (entry.isDirectory()) {
            addDirRecursively(absEntry, zipPath);
          } else if (entry.isFile()) {
            zip.file(zipPath, fs.readFileSync(absEntry));
          }
        }
      };

      addDirRecursively(path.join(__dirname, 'src'), 'src');

      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="Toyota_Hilux_SRV_2013_Codigo_Completo.zip"'
      );
      res.send(buffer);
    } catch {
      res.status(500).json({ error: 'Falha ao empacotar o código-fonte do projeto.' });
    }
  });

  // Server-side Gemini AI + Google Search / Google Dictionary endpoint for Hilux Assistant
  app.post('/api/hilux-ai', async (req, res) => {
    const body = (req.body ?? {}) as HiluxAiRequestBody;
    const query = typeof body.query === 'string' ? body.query.trim() : '';

    if (!query) {
      res.status(400).json({ error: 'Pergunta vazia.', code: 'EMPTY_QUERY' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Chave da API Gemini não configurada no servidor.',
        code: 'MISSING_API_KEY',
      });
      return;
    }

    const vc = body.vehicleContext ?? {};
    const nowBr = new Date().toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const systemInstruction = [
      'Você é a Hilux, assistente de voz inteligente com IA integrada a uma Toyota Hilux SRV 2013 3.0 D-4D Diesel no Brasil.',
      'Você tem acesso ao Google e ao Dicionário do Google para tirar dúvidas, explicar significados de palavras, sinônimos, ortografia, curiosidades, trânsito, mecânica e conversar naturalmente com o motorista.',
      'ESTILO DE RESPOSTA OBRIGATÓRIO:',
      '- Fale como uma mulher brasileira natural, calma e inteligente.',
      '- Seja MUITO direta e objetiva: responda APENAS ao que foi perguntado, em 1 ou no máximo 2 frases curtas prontas para serem lidas em voz alta enquanto o motorista dirige.',
      '- NUNCA use asteriscos, negrito, listas com marcadores, emojis ou saudações longas.',
      '- Se perguntarem o significado de uma palavra (dicionário), dê a definição clara e direta do português do Brasil em uma frase.',
      '- Se o motorista quiser apenas conversar, responda de forma leve, humana e breve.',
      `Data/hora atual (Brasília): ${nowBr}.`,
      `Telemetria atual do carro: velocidade ${vc.speed ?? 0} km/h, motor ${vc.rpm ?? 820} RPM, temp. motor ${vc.engineTemp ?? 88}°C, diesel ${vc.fuelLevel ?? 74}%, bateria ${vc.voltage ?? 14.1}V, marcha ${vc.gear ?? 'P'}, A/C ${vc.acPower ? `${vc.acTemp ?? 21}°C` : 'desligado'}, faróis ${vc.headlightsOn ? 'ligados' : 'desligados'}, FM ${(vc.fmFrequency ?? 98.3).toFixed(1)} MHz${vc.locationLabel ? `, GPS: ${vc.locationLabel}` : ''}.`,
    ].join('\n');

    const safeHistory = Array.isArray(body.history)
      ? body.history
          .filter(
            (t): t is ChatHistoryTurn =>
              Boolean(t) &&
              (t.role === 'user' || t.role === 'assistant') &&
              typeof t.text === 'string' &&
              t.text.trim().length > 0
          )
          .slice(-6)
      : [];

    const conversationPrompt =
      safeHistory.length > 0
        ? [
            'Contexto recente da conversa:',
            ...safeHistory.map((t) =>
              t.role === 'user' ? `Motorista: ${t.text.trim()}` : `Hilux: ${t.text.trim()}`
            ),
            `Motorista agora: ${query}`,
          ].join('\n')
        : query;

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        input: conversationPrompt,
        system_instruction: systemInstruction,
        tools: [{ type: 'google_search' }],
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const rawText = interaction.output_text?.trim() ?? '';
      const reply = stripMarkdownForSpeech(rawText) || 'Não encontrei uma resposta agora.';

      const sources: Array<{ url: string; title?: string }> = [];
      const seenUrls = new Set<string>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url && !seenUrls.has(ann.url)) {
                  seenUrls.add(ann.url);
                  sources.push({ url: ann.url, title: ann.title });
                }
              }
            }
          }
        }
      }

      res.json({ reply, sources: sources.slice(0, 3) });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Erro ao consultar o assistente IA.';
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: message,
        code: 'GEMINI_ERROR',
      });
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Toyota Hilux Launcher server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
