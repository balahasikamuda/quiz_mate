import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import type { DifficultyLevel, QuestionType, QuizGenerationInput } from './src/types/quiz.ts';
import { generateVerifiedQuizWithGemini } from './server/quizPipeline.ts';
import { QuizGenerationError } from './src/utils/quizValidation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_DIFFICULTIES = new Set<DifficultyLevel>(['Easy', 'Medium', 'Hard', 'Mixed']);
const VALID_TYPES = new Set<QuestionType>(['single', 'multiple']);

function validateGenerateBody(body: unknown): {
  error?: string;
  parsed?: QuizGenerationInput;
} {
  if (!body || typeof body !== 'object') {
    return { error: 'Request payload must be a JSON object.' };
  }
  const raw = body as Record<string, unknown>;
  const subject = typeof raw.subject === 'string' ? raw.subject.trim() : '';
  const notes = typeof raw.notes === 'string' ? raw.notes.trim() : '';
  const rawSettings = raw.settings as Record<string, unknown> | undefined;

  if (!subject) {
    return { error: 'Subject is required.' };
  }
  if (!notes || notes.length < 25) {
    return { error: 'Please provide at least 25 characters of study notes or PDF content.' };
  }
  if (!rawSettings || typeof rawSettings !== 'object') {
    return { error: 'Quiz settings are required.' };
  }

  const questionCount = Number(rawSettings.questionCount);
  const difficulty = rawSettings.difficulty as DifficultyLevel;
  const questionType = rawSettings.questionType as QuestionType;
  const enableExplanations = Boolean(rawSettings.enableExplanations);
  const enableTimer = Boolean(rawSettings.enableTimer);
  const timeLimitMinutes = Number(rawSettings.timeLimitMinutes ?? 0);

  if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 50) {
    return { error: 'Number of questions must be an integer between 1 and 50.' };
  }
  if (!VALID_DIFFICULTIES.has(difficulty)) {
    return { error: 'Invalid difficulty level selected.' };
  }
  if (!VALID_TYPES.has(questionType)) {
    return { error: 'Invalid question type selected.' };
  }

  const focusTopics = Array.isArray(raw.focusTopics)
    ? raw.focusTopics.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
    : undefined;

  return {
    parsed: {
      subject,
      notes,
      focusTopics,
      settings: {
        questionCount,
        difficulty,
        questionType,
        enableExplanations,
        enableTimer,
        timeLimitMinutes: enableTimer && Number.isFinite(timeLimitMinutes) ? timeLimitMinutes : 0,
      },
    },
  };
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/quiz/generate', async (req: Request, res: Response) => {
    const validated = validateGenerateBody(req.body);
    if (validated.error || !validated.parsed) {
      res.status(400).json({
        code: 'invalid_request',
        error: validated.error ?? 'Invalid quiz request.',
      });
      return;
    }

    try {
      const result = await generateVerifiedQuizWithGemini(validated.parsed);
      res.json(result);
    } catch (err) {
      if (err instanceof QuizGenerationError) {
        const statusCode =
          err.code === 'insufficient_notes' ? 422 : err.code === 'invalid_request' ? 400 : 502;
        res.status(statusCode).json({
          code: err.code,
          error: err.message,
          recommendedMaxQuestions: err.recommendedMaxQuestions,
          identifiedTopics: err.identifiedTopics,
        });
        return;
      }

      const message = err instanceof Error ? err.message : 'Unexpected server error.';
      res.status(500).json({
        code: 'api_error',
        error: message,
      });
    }
  });

  if (!isProd) {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(viteServer.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('/{*splat}', (_req: Request, res: Response) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`QuizMate AI server listening on http://0.0.0.0:${port}`);
  });
}

void startServer();
