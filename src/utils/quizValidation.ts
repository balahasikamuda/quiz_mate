import type { DifficultyLevel, QuestionType, QuizQuestion } from '../types/quiz.ts';

export interface AnalyzedConcept {
  id: string;
  topic: string;
  concept: string;
  category: 'definition' | 'principle' | 'formula' | 'process' | 'example' | 'application';
  importance: 'high' | 'medium';
  supportingExcerpt: string;
  keyDetails: string;
}

export interface NoteAnalysisResult {
  detectedSubject: string;
  topics: string[];
  concepts: AnalyzedConcept[];
  ignoredNoiseItems: string[];
  isSufficient: boolean;
  recommendedMaxQuestions: number;
  insufficiencyReason?: string;
}

export class QuizGenerationError extends Error {
  readonly code: 'insufficient_notes' | 'invalid_request' | 'api_error';
  readonly recommendedMaxQuestions?: number;
  readonly identifiedTopics?: string[];

  constructor(
    message: string,
    code: 'insufficient_notes' | 'invalid_request' | 'api_error' = 'api_error',
    details?: { recommendedMaxQuestions?: number; identifiedTopics?: string[] }
  ) {
    super(message);
    this.name = 'QuizGenerationError';
    this.code = code;
    this.recommendedMaxQuestions = details?.recommendedMaxQuestions;
    this.identifiedTopics = details?.identifiedTopics;
  }
}

const METADATA_LINE_PATTERNS: RegExp[] = [
  /^(?:trainer|instructor|teacher|faculty|lecturer|professor|author|speaker|mentor|prepared\s+by|compiled\s+by|taught\s+by|presented\s+by|created\s+by|written\s+by)\s*[:\-–]/i,
  /^(?:institute|institution|university|college|academy|school|department|coaching\s+center|training\s+center|organization)\s*[:\-–]/i,
  /^(?:email|e-mail|contact|phone|mobile|tel|whatsapp|website|linkedin|github|youtube|instagram)\s*[:\-–]/i,
  /^(?:copyright|©|\(c\)|all\s+rights\s+reserved)/i,
  /^(?:page|slide|pg\.?)\s*\d+(?:\s*(?:of|\/)\s*\d+)?$/i,
  /^(?:welcome\s+(?:students|everyone|all)|good\s+(?:morning|afternoon|evening)|thank\s+you(?:\s+all)?|for\s+more\s+info(?:rmation)?|subscribe\s+to)/i,
  /^(?:date|batch|session|timing|venue|room\s+no)\s*[:\-–]/i,
];

const METADATA_QUESTION_PATTERNS: RegExp[] = [
  /\b(?:trainer|instructor|teacher|faculty|lecturer|professor|author|prepared\s+by|compiled\s+by)\b(?:'s)?\s+(?:name|email|phone|contact)/i,
  /\bwho\s+(?:is|was)\s+the\s+(?:trainer|instructor|teacher|author|lecturer|professor|speaker|creator)\b/i,
  /\bwho\s+(?:prepared|wrote|created|compiled|taught)\s+(?:these|the)\s+notes\b/i,
  /\bwhat\s+is\s+the\s+(?:name\s+of\s+the\s+)?(?:institute|college|academy|coaching|contact\s+number|email\s+address|phone\s+number|website)\b/i,
  /\bwhich\s+(?:institute|college|university|academy|organization)\s+(?:published|prepared|provided|created)\b/i,
  /\b(?:copyright|page\s+number|slide\s+number|batch\s+timing|contact\s+details)\b/i,
];

const FILLER_OPTION_PATTERNS: RegExp[] = [
  /^none of the concepts in this section$/i,
  /^a separate .* stage \d+$/i,
  /^all of the above$/i,
  /^none of the above$/i,
  /^alternative \d+$/i,
];

const TOKEN_STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'into', 'when', 'where',
  'which', 'while', 'what', 'who', 'how', 'why', 'according', 'your', 'notes',
  'following', 'statement', 'statements', 'true', 'correct', 'best', 'describes',
  'described', 'term', 'concept', 'question', 'select', 'apply', 'based',
  'about', 'between', 'during', 'does', 'are', 'was', 'were', 'can', 'will',
]);

export function isIrrelevantMetadataLine(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed) return true;

  if (METADATA_LINE_PATTERNS.some((re) => re.test(trimmed))) {
    return true;
  }

  // Pure contact info lines (emails, phone numbers, URLs with minimal prose)
  const hasEmail = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/.test(trimmed);
  const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/.test(trimmed);
  const wordCount = trimmed.split(/\s+/).length;
  if ((hasEmail || hasPhone) && wordCount <= 10) {
    return true;
  }

  return false;
}

export function stripIrrelevantLinesFromNotes(rawNotes: string): {
  cleanedNotes: string;
  removedLines: string[];
} {
  const lines = rawNotes.replace(/\r\n/g, '\n').split('\n');
  const kept: string[] = [];
  const removedLines: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      kept.push('');
      continue;
    }
    if (isIrrelevantMetadataLine(trimmed)) {
      removedLines.push(trimmed);
    } else {
      kept.push(line);
    }
  }

  return {
    cleanedNotes: kept.join('\n').replace(/\n{3,}/g, '\n\n').trim(),
    removedLines,
  };
}

export function isMetadataOrTrivialQuestion(questionText: string, options: string[]): boolean {
  if (METADATA_QUESTION_PATTERNS.some((re) => re.test(questionText))) {
    return true;
  }
  if (options.some((opt) => FILLER_OPTION_PATTERNS.some((re) => re.test(opt.trim())))) {
    return true;
  }
  return false;
}

export function tokenizeForSimilarity(text: string): Set<string> {
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !TOKEN_STOP_WORDS.has(w));
  return new Set(tokens);
}

export function computeTokenJaccard(a: string, b: string): number {
  const setA = tokenizeForSimilarity(a);
  const setB = tokenizeForSimilarity(b);
  if (setA.size === 0 || setB.size === 0) return 0;

  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = setA.size + setB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export function hasNoteGroundingOverlap(
  questionText: string,
  options: string[],
  correctIndices: number[],
  explanation: string,
  notesText: string
): boolean {
  const notesTokens = tokenizeForSimilarity(notesText);
  if (notesTokens.size === 0) return false;

  const correctOptionsText = correctIndices.map((i) => options[i] ?? '').join(' ');
  const combined = `${questionText} ${correctOptionsText} ${explanation}`;
  const qTokens = tokenizeForSimilarity(combined);
  if (qTokens.size === 0) return false;

  let overlap = 0;
  for (const token of qTokens) {
    if (notesTokens.has(token)) overlap += 1;
  }

  // Require at least 2 meaningful domain tokens or >=20% token grounding in the notes
  return overlap >= 2 || overlap / qTokens.size >= 0.2;
}

export function assessLocalNotesCapacity(rawNotes: string): {
  meaningfulSegments: number;
  meaningfulWords: number;
  estimatedMaxQuestions: number;
} {
  const { cleanedNotes } = stripIrrelevantLinesFromNotes(rawNotes);
  const segments = cleanedNotes
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 22 && s.split(/\s+/).length >= 4);

  const words = cleanedNotes
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);

  if (segments.length === 0 || words.length < 12) {
    return {
      meaningfulSegments: segments.length,
      meaningfulWords: words.length,
      estimatedMaxQuestions: 0,
    };
  }

  // Each distinct educational statement/concept supports at most ~1-2 non-repetitive questions
  const bySegments = Math.max(1, Math.min(50, segments.length * 2));
  const byWords = Math.max(1, Math.min(50, Math.floor(words.length / 8)));
  const estimatedMaxQuestions = Math.max(1, Math.min(bySegments, byWords));

  return {
    meaningfulSegments: segments.length,
    meaningfulWords: words.length,
    estimatedMaxQuestions,
  };
}

export interface QuestionValidationFailure {
  index: number;
  id: string;
  reasons: string[];
}

export function validateQuestionCandidate(params: {
  question: QuizQuestion;
  existingAccepted: QuizQuestion[];
  requestedType: QuestionType;
  requestedDifficulty: DifficultyLevel;
  cleanedNotes: string;
  ignoredNoiseItems?: string[];
}): string[] {
  const {
    question,
    existingAccepted,
    requestedType,
    requestedDifficulty,
    cleanedNotes,
    ignoredNoiseItems = [],
  } = params;
  const reasons: string[] = [];

  if (!question.question || question.question.trim().length < 12) {
    reasons.push('Question statement is missing or too short.');
  }

  if (!Array.isArray(question.options) || question.options.length !== 4) {
    reasons.push('Question must have exactly 4 answer options.');
  } else {
    const trimmedOpts = question.options.map((o) => o.trim());
    if (trimmedOpts.some((o) => o.length === 0)) {
      reasons.push('All 4 answer options must be non-empty.');
    }
    const uniqueOpts = new Set(trimmedOpts.map((o) => o.toLowerCase()));
    if (uniqueOpts.size !== 4) {
      reasons.push('All 4 answer options must be distinct.');
    }
  }

  if (!Array.isArray(question.correctIndices)) {
    reasons.push('Missing correctIndices array.');
  } else {
    const validBounds = question.correctIndices.every(
      (idx) => Number.isInteger(idx) && idx >= 0 && idx < 4
    );
    if (!validBounds) {
      reasons.push('correctIndices contains out-of-range indices.');
    }
    const uniqueCorrect = new Set(question.correctIndices);
    if (uniqueCorrect.size !== question.correctIndices.length) {
      reasons.push('correctIndices contains duplicate indices.');
    }
    if (requestedType === 'single' && question.correctIndices.length !== 1) {
      reasons.push('Single-answer question must have exactly 1 correct option.');
    }
    if (
      requestedType === 'multiple' &&
      (question.correctIndices.length < 2 || question.correctIndices.length > 3)
    ) {
      reasons.push('Multiple-answer question must have 2 or 3 genuinely correct options.');
    }
  }

  if (requestedDifficulty !== 'Mixed' && question.difficulty !== requestedDifficulty) {
    reasons.push(
      `Question difficulty (${question.difficulty}) does not match requested (${requestedDifficulty}).`
    );
  }

  if (isMetadataOrTrivialQuestion(question.question, question.options ?? [])) {
    reasons.push('Question targets trainer/institute/metadata noise or uses filler options.');
  }

  // Reject if the correct answer matches an identified irrelevant metadata item (e.g. trainer name)
  if (ignoredNoiseItems.length > 0 && Array.isArray(question.correctIndices)) {
    let proseWithoutNoise = cleanedNotes.toLowerCase();
    for (const noise of ignoredNoiseItems) {
      const lowerNoise = noise.trim().toLowerCase();
      if (lowerNoise.length >= 4) {
        proseWithoutNoise = proseWithoutNoise.split(lowerNoise).join(' ');
      }
    }
    const correctTexts = question.correctIndices
      .map((i) => (question.options[i] ?? '').trim().toLowerCase())
      .filter((t) => t.length >= 4);
    for (const noise of ignoredNoiseItems) {
      const lowerNoise = noise.toLowerCase();
      if (
        correctTexts.some(
          (ct) => lowerNoise.includes(ct) && !proseWithoutNoise.includes(ct)
        )
      ) {
        reasons.push('Correct answer appears to reference ignored metadata rather than study content.');
        break;
      }
    }
  }

  // Ensure single-answer stem doesn't leak the exact answer option verbatim
  if (
    requestedType === 'single' &&
    question.correctIndices?.length === 1 &&
    question.options?.[question.correctIndices[0]]
  ) {
    const correctOpt = question.options[question.correctIndices[0]].trim();
    if (correctOpt.length >= 4) {
      const escaped = correctOpt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(question.question)) {
        reasons.push('Question stem leaks the correct answer text.');
      }
    }
  }

  if (
    !hasNoteGroundingOverlap(
      question.question,
      question.options ?? [],
      question.correctIndices ?? [],
      question.explanation ?? '',
      cleanedNotes
    )
  ) {
    reasons.push('Question lacks verifiable lexical grounding in the uploaded notes.');
  }

  // Reject near-duplicate stems compared to already accepted questions
  for (const prev of existingAccepted) {
    const stemNormA = question.question.trim().toLowerCase();
    const stemNormB = prev.question.trim().toLowerCase();
    if (stemNormA === stemNormB || computeTokenJaccard(stemNormA, stemNormB) >= 0.68) {
      reasons.push('Question is repetitive or substantially similar to an existing question.');
      break;
    }
  }

  return reasons;
}

export function validateQuestionBatch(params: {
  questions: QuizQuestion[];
  requestedType: QuestionType;
  requestedDifficulty: DifficultyLevel;
  cleanedNotes: string;
  ignoredNoiseItems?: string[];
}): {
  accepted: QuizQuestion[];
  failures: QuestionValidationFailure[];
} {
  const accepted: QuizQuestion[] = [];
  const failures: QuestionValidationFailure[] = [];

  params.questions.forEach((question, index) => {
    const reasons = validateQuestionCandidate({
      question,
      existingAccepted: accepted,
      requestedType: params.requestedType,
      requestedDifficulty: params.requestedDifficulty,
      cleanedNotes: params.cleanedNotes,
      ignoredNoiseItems: params.ignoredNoiseItems,
    });

    if (reasons.length === 0) {
      accepted.push(question);
    } else {
      failures.push({ index, id: question.id, reasons });
    }
  });

  return { accepted, failures };
}

export function buildMixedDifficultyTargets(count: number): Array<'Easy' | 'Medium' | 'Hard'> {
  const targets: Array<'Easy' | 'Medium' | 'Hard'> = [];
  const cycle: Array<'Easy' | 'Medium' | 'Hard'> = ['Easy', 'Medium', 'Hard'];
  for (let i = 0; i < count; i++) {
    targets.push(cycle[i % cycle.length]);
  }
  return targets;
}
