import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { requireFirebaseAuth, aiRateLimiter, type AuthedRequest } from './server/auth.ts';
import {
  runTutorChat,
  analyzeStudyDocument,
  generateStudyNotes,
  generateAssessmentQuestions,
  evaluateOpenAnswers,
  generateFlashcardsDeck,
  generateGraphConcepts,
  translateText,
  reviewPracticeWork,
} from './server/aiServices.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.set('trust proxy', true);
app.use(express.json({ limit: '12mb' }));

function sendAiError(res: express.Response, error: unknown) {
  const message = error instanceof Error ? error.message : 'Unexpected server error.';
  if (message === 'GEMINI_API_KEY_MISSING') {
    res.status(503).json({ error: 'Gemini AI service is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets.' });
    return;
  }
  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED') || message.includes('403')) {
    res.status(502).json({ error: 'Gemini API key was rejected. Please verify your key in Settings > Secrets.' });
    return;
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    res.status(429).json({ error: 'AI quota limit reached. Please retry shortly.' });
    return;
  }
  console.error('AI route error:', message);
  res.status(500).json({ error: message });
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Tutor Chat
const TutorBody = z.object({
  message: z.string().min(1).max(4000),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(12000) })).max(20).default([]),
  mode: z.string().min(1).max(60).default('Explain Simply'),
  language: z.enum(['en', 'hi', 'bilingual']).default('en'),
  subject: z.string().max(100).optional(),
  topic: z.string().max(160).optional(),
  materialContext: z.object({ title: z.string().max(200), text: z.string().max(24000) }).nullable().optional(),
});

app.post('/api/ai/tutor', requireFirebaseAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
  const parsed = TutorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid request payload.' });
    return;
  }
  try {
    const result = await runTutorChat(parsed.data);
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

// Document Analysis
const MaterialBody = z.object({
  title: z.string().min(1).max(200),
  fileName: z.string().min(1).max(200),
  mimeType: z.string().min(1).max(80),
  textContent: z.string().max(60000).optional(),
  base64Data: z.string().max(10_000_000).optional(),
});

app.post('/api/ai/materials/analyze', requireFirebaseAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
  const parsed = MaterialBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid document payload.' });
    return;
  }
  if (!parsed.data.textContent && !parsed.data.base64Data) {
    res.status(400).json({ error: 'Please provide document text or a PDF file.' });
    return;
  }
  try {
    const analysis = await analyzeStudyDocument(parsed.data);
    res.json(analysis);
  } catch (err) {
    sendAiError(res, err);
  }
});

// Notes Generator
const NotesBody = z.object({
  topic: z.string().min(1).max(200),
  subject: z.string().min(1).max(100),
  noteType: z.string().min(1).max(80),
  language: z.enum(['en', 'hi', 'bilingual']).default('en'),
  materialContext: z.object({ title: z.string().max(200), text: z.string().max(24000) }).nullable().optional(),
});

app.post('/api/ai/notes/generate', requireFirebaseAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
  const parsed = NotesBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid notes payload.' });
    return;
  }
  try {
    const result = await generateStudyNotes(parsed.data);
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

// Assessment Generator
const AssessmentBody = z.object({
  subject: z.string().min(1).max(100),
  chapter: z.string().max(120).optional(),
  topic: z.string().min(1).max(160),
  difficulty: z.enum(['easy', 'medium', 'hard']).default('medium'),
  count: z.number().int().min(1).max(15).default(5),
  types: z.array(z.enum(['mcq', 'true_false', 'short', 'descriptive', 'numerical'])).min(1).default(['mcq', 'true_false', 'short']),
  language: z.enum(['en', 'hi', 'bilingual']).default('en'),
  materialContext: z.object({ title: z.string().max(200), text: z.string().max(24000) }).nullable().optional(),
});

app.post('/api/ai/assessments/generate', requireFirebaseAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
  const parsed = AssessmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid assessment payload.' });
    return;
  }
  try {
    const result = await generateAssessmentQuestions(parsed.data);
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

// Evaluate open-ended answers
const EvalBody = z.object({
  items: z.array(
    z.object({
      questionId: z.string().min(1).max(64),
      prompt: z.string().min(1).max(1000),
      expectedAnswer: z.string().max(2000),
      studentAnswer: z.string().max(4000),
      maxPoints: z.number().positive().max(20),
    }),
  ).max(20),
});

app.post('/api/ai/assessments/evaluate', requireFirebaseAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
  const parsed = EvalBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid evaluation payload.' });
    return;
  }
  try {
    const result = await evaluateOpenAnswers(parsed.data);
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

// Flashcards Generator
const FlashcardsBody = z.object({
  subject: z.string().min(1).max(100),
  topic: z.string().min(1).max(160),
  count: z.number().int().min(1).max(20).default(8),
  language: z.enum(['en', 'hi', 'bilingual']).default('en'),
  materialContext: z.object({ title: z.string().max(200), text: z.string().max(24000) }).nullable().optional(),
});

app.post('/api/ai/flashcards/generate', requireFirebaseAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
  const parsed = FlashcardsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid flashcards payload.' });
    return;
  }
  try {
    const result = await generateFlashcardsDeck(parsed.data);
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

// Knowledge Graph Generator
const GraphBody = z.object({
  subject: z.string().min(1).max(100),
  topic: z.string().min(1).max(160),
  materialContext: z.object({ title: z.string().max(200), text: z.string().max(24000) }).nullable().optional(),
});

app.post('/api/ai/graph/generate', requireFirebaseAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
  const parsed = GraphBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid graph payload.' });
    return;
  }
  try {
    const result = await generateGraphConcepts(parsed.data);
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

// Translation Service
const TranslateBody = z.object({
  text: z.string().min(1).max(8000),
  targetLanguage: z.enum(['en', 'hi']),
});

app.post('/api/ai/translate', requireFirebaseAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
  const parsed = TranslateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid translation payload.' });
    return;
  }
  try {
    const result = await translateText(parsed.data);
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

// Practice Lab AI Review (never executes arbitrary submitted code on server!)
const PracticeBody = z.object({
  subject: z.string().min(1).max(100),
  language: z.string().max(40).optional(),
  problemTitle: z.string().min(1).max(200),
  problemPrompt: z.string().min(1).max(2000),
  work: z.string().min(1).max(10000),
  mode: z.enum(['review', 'hint', 'solution']).default('review'),
});

app.post('/api/ai/practice/review', requireFirebaseAuth, aiRateLimiter, async (req: AuthedRequest, res) => {
  const parsed = PracticeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? 'Invalid practice payload.' });
    return;
  }
  try {
    const result = await reviewPracticeWork(parsed.data);
    res.json(result);
  } catch (err) {
    sendAiError(res, err);
  }
});

async function start() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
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

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Learn Sphere AI server running on http://0.0.0.0:${port}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
