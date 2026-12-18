import { GoogleGenAI } from '@google/genai';
import type {
  DifficultyLevel,
  QuizGenerationInput,
  QuizQuestion,
} from '../src/types/quiz.ts';
import {
  assessLocalNotesCapacity,
  buildMixedDifficultyTargets,
  QuizGenerationError,
  stripIrrelevantLinesFromNotes,
  validateQuestionBatch,
} from '../src/utils/quizValidation.ts';
import type { AnalyzedConcept, NoteAnalysisResult } from '../src/utils/quizValidation.ts';

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new QuizGenerationError(
      'Gemini API key is not configured on the server. Please set GEMINI_API_KEY in Settings > Secrets.',
      'api_error'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      timeout: 90000,
    },
  });
}

function extractJsonObject<T>(rawText: string | undefined, fallbackMsg: string): T {
  const trimmed = rawText?.trim();
  if (!trimmed) {
    throw new QuizGenerationError(fallbackMsg, 'api_error');
  }
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new QuizGenerationError(fallbackMsg, 'api_error');
  }
}

async function runStructuredInteraction<T>(params: {
  ai: GoogleGenAI;
  systemInstruction: string;
  input: string;
  schema: Record<string, unknown>;
  thinkingLevel?: 'minimal' | 'low' | 'medium' | 'high';
}): Promise<T> {
  const maxAttempts = 2;
  let lastError: unknown = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await params.ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction: params.systemInstruction,
        input: params.input,
        store: false,
        generation_config: {
          thinking_level: params.thinkingLevel ?? 'minimal',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.schema,
        },
      });

      return extractJsonObject<T>(
        interaction.output_text,
        'Gemini returned an empty or invalid response while processing study notes.'
      );
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
      }
    }
  }

  if (lastError instanceof QuizGenerationError) {
    throw lastError;
  }
  const msg = lastError instanceof Error ? lastError.message : 'Gemini request failed.';
  throw new QuizGenerationError(`AI quiz generation failed: ${msg}`, 'api_error');
}

/* ============================================================================
 * STAGE 1: READ & ANALYZE NOTES, STRIP IRRELEVANT NOISE, VERIFY SUFFICIENCY
 * ============================================================================ */
async function analyzeNotesStage(params: {
  ai: GoogleGenAI;
  cleanedNotes: string;
  subject: string;
  requestedCount: number;
}): Promise<NoteAnalysisResult> {
  const systemInstruction = `You are a senior academic curriculum analyzer.
Your job is to inspect a student's uploaded study notes or PDF text BEFORE any quiz questions are written.

STRICT RULES:
1. Read the complete material carefully and identify the real educational subject and distinct topics.
2. Extract ONLY meaningful educational concepts individually (do not lump unrelated concepts together): definitions, key principles, formulas, processes/mechanisms, concrete examples, and applications.
3. For every extracted concept, provide a verbatim short supportingExcerpt from the notes and mark importance as "high" or "medium".
4. EXPLICITLY IGNORE AND LIST in ignoredNoiseItems ONLY the exact non-educational noise strings/entities (do NOT include educational topic words in ignoredNoiseItems):
   - Trainer, teacher, professor, instructor, lecturer, or author names
   - Institute, coaching center, university, school, or company names
   - Author bios/introductions, greetings ("Welcome", "Good morning"), announcements, schedules
   - Contact info (emails, phone numbers, URLs, addresses)
   - Page numbers, slide numbers, headers/footers, copyright notices
5. Evaluate educational sufficiency honestly:
   - Estimate recommendedMaxQuestions = realistic count of distinct, non-repetitive educational questions supportable strictly from these concepts across definitional, comparative, and scenario angles WITHOUT filler, metadata trivia, or outside invention.
   - Set isSufficient = true ONLY if meaningful educational content can support at least ${params.requestedCount} distinct non-filler questions; otherwise set isSufficient = false and explain clearly in insufficiencyReason what is missing.`;

  const input = `Declared Subject: ${params.subject}
Requested Question Count: ${params.requestedCount}

--- COMPLETE STUDY MATERIAL ---
${params.cleanedNotes}
--- END STUDY MATERIAL ---`;

  const schema = {
    type: 'object',
    properties: {
      detectedSubject: { type: 'string' },
      topics: { type: 'array', items: { type: 'string' } },
      concepts: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            topic: { type: 'string' },
            concept: { type: 'string' },
            category: {
              type: 'string',
              enum: ['definition', 'principle', 'formula', 'process', 'example', 'application'],
            },
            importance: { type: 'string', enum: ['high', 'medium'] },
            supportingExcerpt: { type: 'string' },
            keyDetails: { type: 'string' },
          },
          required: [
            'id',
            'topic',
            'concept',
            'category',
            'importance',
            'supportingExcerpt',
            'keyDetails',
          ],
        },
      },
      ignoredNoiseItems: { type: 'array', items: { type: 'string' } },
      isSufficient: { type: 'boolean' },
      recommendedMaxQuestions: { type: 'integer' },
      insufficiencyReason: { type: 'string' },
    },
    required: [
      'detectedSubject',
      'topics',
      'concepts',
      'ignoredNoiseItems',
      'isSufficient',
      'recommendedMaxQuestions',
    ],
  };

  return runStructuredInteraction<NoteAnalysisResult>({
    ai: params.ai,
    systemInstruction,
    input,
    schema,
    thinkingLevel: 'minimal',
  });
}

/* ============================================================================
 * STAGE 2: DIFFICULTY-CALIBRATED & TOPIC-BALANCED QUESTION GENERATION
 * ============================================================================ */
function buildDifficultyGuidance(difficulty: DifficultyLevel, count: number): string {
  if (difficulty === 'Easy') {
    return `Target Difficulty: EASY (all ${count} questions MUST be tagged difficulty: "Easy").
- Test basic concept understanding, definitions, core terminology, direct facts from key points, and simple examples.
- Use clear, straightforward English. Do NOT ask obscure trivia or trick wording.`;
  }
  if (difficulty === 'Medium') {
    return `Target Difficulty: MEDIUM (all ${count} questions MUST be tagged difficulty: "Medium").
- Test conceptual understanding, differences/comparisons between related concepts, application of learned principles, and simple reasoning/problem-solving.
- Require understanding of how or why something works rather than rote verbatim recall.`;
  }
  if (difficulty === 'Hard') {
    return `Target Difficulty: HARD (all ${count} questions MUST be tagged difficulty: "Hard").
- Test advanced conceptual mastery, multi-step reasoning, realistic application scenarios grounded in the notes, or deep analysis of relationships/consequences between concepts.
- Every step of the reasoning and all options must remain strictly supported by the uploaded notes.`;
  }

  const slots = buildMixedDifficultyTargets(count);
  const easyN = slots.filter((d) => d === 'Easy').length;
  const medN = slots.filter((d) => d === 'Medium').length;
  const hardN = slots.filter((d) => d === 'Hard').length;
  return `Target Difficulty: MIXED (${count} questions total: ${easyN} Easy, ${medN} Medium, ${hardN} Hard).
- Distribute Easy, Medium, and Hard cleanly across the quiz (e.g., ${slots.join(', ')}).
- Tag each question accurately with its own difficulty ("Easy", "Medium", or "Hard").`;
}

interface RawGeneratedQuestion {
  topic: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  question: string;
  options: string[];
  correctIndices: number[];
  explanation: string;
  supportingQuote: string;
}

async function generateQuestionsStage(params: {
  ai: GoogleGenAI;
  cleanedNotes: string;
  subject: string;
  analysis: NoteAnalysisResult;
  questionCount: number;
  difficulty: DifficultyLevel;
  questionType: 'single' | 'multiple';
  enableExplanations: boolean;
  focusTopics?: string[];
  specificDifficultySlots?: Array<'Easy' | 'Medium' | 'Hard'>;
  existingAcceptedQuestions?: QuizQuestion[];
  rejectedFeedback?: string[];
}): Promise<QuizQuestion[]> {
  const {
    ai,
    cleanedNotes,
    subject,
    analysis,
    questionCount,
    difficulty,
    questionType,
    enableExplanations,
    focusTopics,
    specificDifficultySlots,
    existingAcceptedQuestions = [],
    rejectedFeedback = [],
  } = params;

  const slotGuidance = specificDifficultySlots
    ? `Exact difficulty slots required for these ${questionCount} replacement questions: ${specificDifficultySlots.join(', ')}.`
    : buildDifficultyGuidance(difficulty, questionCount);

  const typeGuidance =
    questionType === 'single'
      ? `Question Type: SINGLE CORRECT ANSWER.
- Provide exactly 4 plausible, distinct options (index 0 to 3).
- correctIndices MUST contain EXACTLY 1 index (e.g. [2]). Distractors must be genuinely incorrect according to the notes.`
      : `Question Type: MULTIPLE CORRECT ANSWERS.
- Provide exactly 4 plausible, distinct options (index 0 to 3).
- correctIndices MUST contain 2 or 3 indices (NEVER 0, 1, or 4) that are ALL genuinely supported by the notes, while the remaining options are clearly incorrect.`;

  const existingStemsText =
    existingAcceptedQuestions.length > 0
      ? `\nALREADY ACCEPTED QUESTIONS (DO NOT repeat these concepts/wordings):\n${existingAcceptedQuestions
          .map((q, idx) => `${idx + 1}. [${q.topic}] ${q.question}`)
          .join('\n')}`
      : '';

  const rejectionText =
    rejectedFeedback.length > 0
      ? `\nPREVIOUS REJECTION FEEDBACK TO FIX:\n${rejectedFeedback.map((r) => `- ${r}`).join('\n')}`
      : '';

  const focusText =
    focusTopics && focusTopics.length > 0
      ? `\nPrioritize weak focus topics where relevant: ${focusTopics.join(', ')}.`
      : '';

  const systemInstruction = `You are an expert university exam writer creating a formal academic assessment strictly from the student's uploaded study notes.

ABSOLUTE QUALITY MANDATES:
1. Ground 100% of every question, correct answer, distractor plausibility, and explanation in the provided study notes. NEVER invent outside facts not supported by the notes.
2. NEVER ask about trainer/teacher/author names, institute names, contact info, page numbers, copyrights, greetings, or document metadata. Ignored items: ${analysis.ignoredNoiseItems.join('; ') || 'none'}.
3. Distribute questions evenly across the important topics (${analysis.topics.join(', ')}) prioritizing "high"-importance concepts. Do NOT cluster questions on a single paragraph.
4. Use simple, clear, natural English. Avoid copying awkward fragments or leaking the correct answer inside the question stem.
5. ${slotGuidance}
6. ${typeGuidance}
7. Provide an accurate, concise explanation grounded in the notes${enableExplanations ? '' : ' (store a concise note-backed explanation internally for audit)'}.
8. Never emit filler questions ("None of the above", "All of the above") or repetitive paraphrases.${focusText}`;

  const conceptDigest = analysis.concepts
    .slice(0, 45)
    .map(
      (c, i) =>
        `${i + 1}. [${c.importance.toUpperCase()} | ${c.category} | Topic: ${c.topic}] ${c.concept}: ${c.keyDetails} (Excerpt: "${c.supportingExcerpt}")`
    )
    .join('\n');

  const input = `Subject: ${subject} (Analyzed Subject: ${analysis.detectedSubject})
Generate EXACTLY ${questionCount} verified multiple-choice questions.

--- ANALYZED EDUCATIONAL CONCEPTS ---
${conceptDigest}

--- CLEANED STUDY NOTES ---
${cleanedNotes}
${existingStemsText}
${rejectionText}`;

  const schema = {
    type: 'object',
    properties: {
      questions: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            topic: { type: 'string' },
            difficulty: { type: 'string', enum: ['Easy', 'Medium', 'Hard'] },
            question: { type: 'string' },
            options: { type: 'array', items: { type: 'string' } },
            correctIndices: { type: 'array', items: { type: 'integer' } },
            explanation: { type: 'string' },
            supportingQuote: { type: 'string' },
          },
          required: [
            'topic',
            'difficulty',
            'question',
            'options',
            'correctIndices',
            'explanation',
            'supportingQuote',
          ],
        },
      },
    },
    required: ['questions'],
  };

  const result = await runStructuredInteraction<{ questions: RawGeneratedQuestion[] }>({
    ai,
    systemInstruction,
    input,
    schema,
    thinkingLevel: difficulty === 'Hard' || difficulty === 'Mixed' ? 'low' : 'minimal',
  });

  const baseTs = Date.now();
  return (result.questions ?? []).map((item, idx) => ({
    id: `q-${baseTs}-${existingAcceptedQuestions.length + idx + 1}`,
    topic: item.topic?.trim() || subject,
    subject,
    difficulty: item.difficulty,
    type: questionType,
    question: item.question?.trim() ?? '',
    options: Array.isArray(item.options) ? item.options.map((o) => String(o).trim()) : [],
    correctIndices: Array.isArray(item.correctIndices)
      ? [...new Set(item.correctIndices.map(Number))].sort((a, b) => a - b)
      : [],
    explanation: enableExplanations
      ? item.explanation?.trim() || `Supported by notes: "${item.supportingQuote}"`
      : 'Explanations were disabled in quiz settings.',
  }));
}

/* ============================================================================
 * STAGE 3: RIGOROUS QUESTION VERIFICATION AGAINST UPLOADED NOTES
 * ============================================================================ */
interface LlmVerificationVerdict {
  questionId: string;
  passed: boolean;
  failureReason: string;
}

async function verifyQuestionsWithGeminiStage(params: {
  ai: GoogleGenAI;
  cleanedNotes: string;
  analysis: NoteAnalysisResult;
  candidates: QuizQuestion[];
  requestedDifficulty: DifficultyLevel;
  requestedType: 'single' | 'multiple';
}): Promise<Map<string, { passed: boolean; reason: string }>> {
  const { ai, cleanedNotes, analysis, candidates, requestedDifficulty, requestedType } = params;

  const systemInstruction = `You are a strict academic exam quality auditor.
Verify EVERY candidate question against the uploaded study notes and fail any question that violates ANY of the 8 rules below:
1. Supported strictly by the uploaded notes (no invented external facts).
2. Tests an important educational concept (REJECT if it asks about trainer/author/teacher/institute names, contact details, page numbers, copyrights, greetings, or trivial filler).
3. Matches the requested difficulty (${requestedDifficulty}; if Mixed, matches the question's tagged Easy/Medium/Hard complexity).
4. Grammatically clear, unambiguous English; question stem does NOT reveal the answer.
5. All 4 answer options are relevant, distinct, and plausible within the subject.
6. Correct answer(s) are 100% supported by the notes, while incorrect options are genuinely wrong per the notes (${requestedType === 'single' ? 'exactly 1 correct option' : '2-3 genuinely correct options'}).
7. Explanation accurately reflects the notes.
8. Substantially distinct from the other candidate questions (reject duplicate/paraphrased pairs—keep only the stronger one).`;

  const formattedCandidates = candidates.map((q) => ({
    questionId: q.id,
    topic: q.topic,
    difficulty: q.difficulty,
    type: q.type,
    question: q.question,
    options: q.options,
    correctIndices: q.correctIndices,
    explanation: q.explanation,
  }));

  const input = `Ignored Metadata List: ${analysis.ignoredNoiseItems.join('; ') || 'none'}

--- CLEANED STUDY NOTES ---
${cleanedNotes}
--- END NOTES ---

--- CANDIDATE QUESTIONS TO AUDIT ---
${JSON.stringify(formattedCandidates, null, 2)}`;

  const schema = {
    type: 'object',
    properties: {
      verdicts: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            questionId: { type: 'string' },
            passed: { type: 'boolean' },
            failureReason: { type: 'string' },
          },
          required: ['questionId', 'passed', 'failureReason'],
        },
      },
    },
    required: ['verdicts'],
  };

  const audit = await runStructuredInteraction<{ verdicts: LlmVerificationVerdict[] }>({
    ai,
    systemInstruction,
    input,
    schema,
    thinkingLevel: 'minimal',
  });

  const map = new Map<string, { passed: boolean; reason: string }>();
  for (const v of audit.verdicts ?? []) {
    map.set(v.questionId, { passed: Boolean(v.passed), reason: v.failureReason || '' });
  }
  return map;
}

/* ============================================================================
 * PUBLIC ORCHESTRATOR: 3-STAGE PIPELINE WITH REJECTION & TARGETED REGENERATION
 * ============================================================================ */
export async function generateVerifiedQuizWithGemini(
  input: QuizGenerationInput
): Promise<{
  questions: QuizQuestion[];
  analysisSummary: {
    detectedSubject: string;
    topics: string[];
    ignoredNoiseCount: number;
  };
}> {
  const { notes, subject, settings, focusTopics } = input;
  const ai = getGeminiClient();

  // Deterministic pre-strip of obvious non-educational metadata lines
  const { cleanedNotes, removedLines } = stripIrrelevantLinesFromNotes(notes);
  const localCap = assessLocalNotesCapacity(cleanedNotes);

  if (localCap.estimatedMaxQuestions === 0 || cleanedNotes.length < 25) {
    throw new QuizGenerationError(
      'Your uploaded notes contain mostly headers or insufficient educational content to build a quiz. Please paste more detailed study notes or upload a richer PDF.',
      'insufficient_notes',
      { recommendedMaxQuestions: 0 }
    );
  }

  // Stage 1: Complete Note Analysis via Gemini
  const analysis = await analyzeNotesStage({
    ai,
    cleanedNotes,
    subject,
    requestedCount: settings.questionCount,
  });

  const mergedNoise = Array.from(new Set([...removedLines, ...(analysis.ignoredNoiseItems ?? [])]));
  const conceptCount = analysis.concepts?.length ?? 0;
  const maxAllowed = Math.max(0, Math.min(50, analysis.recommendedMaxQuestions || 0));

  if (!analysis.isSufficient || conceptCount === 0 || maxAllowed < settings.questionCount) {
    const safeSuggestion = Math.max(0, Math.min(maxAllowed, settings.questionCount - 1));
    const baseReason =
      analysis.insufficiencyReason?.trim() ||
      `Only ${conceptCount} distinct educational concepts were found in your ${analysis.detectedSubject || subject} notes, which is not enough for ${settings.questionCount} non-repetitive questions.`;
    const guidance =
      safeSuggestion >= 1
        ? ` Try requesting ${safeSuggestion} ${safeSuggestion === 1 ? 'question' : 'questions'} or upload more study material.`
        : ' Please upload or paste more detailed study notes covering key concepts.';

    throw new QuizGenerationError(`${baseReason}${guidance}`, 'insufficient_notes', {
      recommendedMaxQuestions: safeSuggestion >= 1 ? safeSuggestion : undefined,
      identifiedTopics: analysis.topics,
    });
  }

  // Stage 2 + Stage 3 Loop (Generate -> Deterministic + Gemini Audit -> Regenerate Failed Slots)
  const accepted: QuizQuestion[] = [];
  const rejectionReasons: string[] = [];
  const mixedTargets =
    settings.difficulty === 'Mixed' ? buildMixedDifficultyTargets(settings.questionCount) : null;

  const maxRounds = 3; // 1 initial pass + up to 2 targeted regeneration rounds
  for (let round = 1; round <= maxRounds && accepted.length < settings.questionCount; round++) {
    const remainingNeeded = settings.questionCount - accepted.length;

    let specificDifficultySlots: Array<'Easy' | 'Medium' | 'Hard'> | undefined;
    if (mixedTargets) {
      // Compute missing difficulty slots accurately for Mixed quizzes
      const neededCounts: Record<'Easy' | 'Medium' | 'Hard', number> = {
        Easy: mixedTargets.filter((d) => d === 'Easy').length,
        Medium: mixedTargets.filter((d) => d === 'Medium').length,
        Hard: mixedTargets.filter((d) => d === 'Hard').length,
      };
      for (const q of accepted) {
        neededCounts[q.difficulty] = Math.max(0, neededCounts[q.difficulty] - 1);
      }
      specificDifficultySlots = [
        ...Array<'Easy'>(neededCounts.Easy).fill('Easy'),
        ...Array<'Medium'>(neededCounts.Medium).fill('Medium'),
        ...Array<'Hard'>(neededCounts.Hard).fill('Hard'),
      ].slice(0, remainingNeeded);
    }

    const candidates = await generateQuestionsStage({
      ai,
      cleanedNotes,
      subject: analysis.detectedSubject || subject,
      analysis: { ...analysis, ignoredNoiseItems: mergedNoise },
      questionCount: remainingNeeded,
      difficulty: settings.difficulty,
      questionType: settings.questionType,
      enableExplanations: settings.enableExplanations,
      focusTopics,
      specificDifficultySlots,
      existingAcceptedQuestions: accepted,
      rejectedFeedback: rejectionReasons.slice(-6),
    });

    // Deterministic structural, deduplication, and metadata checks
    const { accepted: structurallyValid, failures: structuralFailures } = validateQuestionBatch({
      questions: [...accepted, ...candidates],
      requestedType: settings.questionType,
      requestedDifficulty: settings.difficulty,
      cleanedNotes,
      ignoredNoiseItems: mergedNoise,
    });

    const existingIds = new Set(accepted.map((q) => q.id));
    const newlyStructurallyValid = structurallyValid.filter((q) => !existingIds.has(q.id));

    for (const f of structuralFailures) {
      if (!existingIds.has(f.id)) {
        rejectionReasons.push(...f.reasons);
      }
    }

    if (newlyStructurallyValid.length === 0) {
      continue;
    }

    // Stage 3: Independent Gemini Semantic & Note-Grounding Audit
    const verdicts = await verifyQuestionsWithGeminiStage({
      ai,
      cleanedNotes,
      analysis: { ...analysis, ignoredNoiseItems: mergedNoise },
      candidates: newlyStructurallyValid,
      requestedDifficulty: settings.difficulty,
      requestedType: settings.questionType,
    });

    for (const cand of newlyStructurallyValid) {
      if (accepted.length >= settings.questionCount) break;
      const verdict = verdicts.get(cand.id);
      if (!verdict || verdict.passed) {
        accepted.push(cand);
      } else if (verdict.reason) {
        rejectionReasons.push(verdict.reason);
      }
    }
  }

  // Never pad with filler questions if verified questions fall short
  if (accepted.length < settings.questionCount) {
    const safeMax = accepted.length >= 1 ? accepted.length : undefined;
    throw new QuizGenerationError(
      safeMax
        ? `Only ${safeMax} fully verified, non-repetitive ${settings.difficulty.toLowerCase()} questions could be supported by your uploaded notes. Try selecting ${safeMax} questions or adding more study material.`
        : 'The uploaded notes do not contain enough verified educational detail to generate this quiz. Please add more study material.',
      'insufficient_notes',
      {
        recommendedMaxQuestions: safeMax,
        identifiedTopics: analysis.topics,
      }
    );
  }

  return {
    questions: accepted.slice(0, settings.questionCount),
    analysisSummary: {
      detectedSubject: analysis.detectedSubject || subject,
      topics: analysis.topics,
      ignoredNoiseCount: mergedNoise.length,
    },
  };
}
