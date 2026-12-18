import {
  DifficultyLevel,
  QuestionReviewItem,
  QuizAttempt,
  QuizGenerationInput,
  QuizGenerationProvider,
  QuizQuestion,
  QuizSettings,
  QuizSettingsDraft,
  StudentDetails,
  ValidationErrors,
  WeakTopicInsight,
} from '../types/quiz';
import {
  QuizGenerationError,
  stripIrrelevantLinesFromNotes,
} from './quizValidation';

export { QuizGenerationError };

export function validateRegistration(input: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email.trim() || !emailRegex.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!input.password || input.password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Passwords do not match.';
  }
  return errors;
}

export function validateLogin(input: { email: string; password: string }): ValidationErrors {
  const errors: ValidationErrors = {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!input.email.trim() || !emailRegex.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!input.password) {
    errors.password = 'Please enter your password.';
  }
  return errors;
}

export function combineStudySources(studyNotes: string, pdfText: string): string {
  const textPart = studyNotes.trim();
  const pdfPart = pdfText.trim();
  if (textPart && pdfPart) {
    return `${textPart}\n\n${pdfPart}`;
  }
  return textPart || pdfPart;
}

export function validateNotesAndPdfInput(input: {
  subject: string;
  studyNotes: string;
  pdfText: string;
}): ValidationErrors {
  const errors: ValidationErrors = {};
  if (!input.subject.trim()) {
    errors.subject = 'Please enter a subject name.';
  }
  const combined = combineStudySources(input.studyNotes, input.pdfText);
  if (!combined) {
    errors.notes = 'Please add Study Notes or upload a PDF file. You can use either one or both.';
  } else if (combined.length < 25) {
    errors.notes = 'Please provide at least 25 characters of content in Study Notes or your PDF.';
  }
  return errors;
}

export function validateNotesInput(notes: string, subject: string): ValidationErrors {
  return validateNotesAndPdfInput({ subject, studyNotes: notes, pdfText: '' });
}

export function validateQuizSettingsDraft(draft: QuizSettingsDraft): {
  errors: ValidationErrors;
  parsed?: QuizSettings;
} {
  const errors: ValidationErrors = {};
  const count = Number.parseInt(draft.questionCount, 10);
  if (!draft.questionCount.trim() || Number.isNaN(count) || count < 1 || count > 50) {
    errors.questionCount = 'Please enter or select a number of questions between 1 and 50.';
  }
  if (!draft.difficulty) {
    errors.difficulty = 'Please select a difficulty level.';
  }
  if (!draft.questionType) {
    errors.questionType = 'Please select a question type.';
  }
  const timerMins = Number.parseInt(draft.timeLimitMinutes, 10);
  if (
    draft.enableTimer &&
    (!draft.timeLimitMinutes.trim() || Number.isNaN(timerMins) || timerMins < 1 || timerMins > 180)
  ) {
    errors.timeLimitMinutes = 'Please enter a timer duration between 1 and 180 minutes.';
  }

  if (Object.keys(errors).length > 0) {
    return { errors };
  }

  return {
    errors: {},
    parsed: {
      questionCount: count,
      difficulty: draft.difficulty as DifficultyLevel,
      questionType: draft.questionType as 'single' | 'multiple',
      enableExplanations: draft.enableExplanations,
      enableTimer: draft.enableTimer,
      timeLimitMinutes: draft.enableTimer ? timerMins : 0,
    },
  };
}

interface ExtractedFact {
  topic: string;
  concept: string;
  verb: string;
  predicate: string;
  sentence: string;
  numericFact?: {
    rawValue: string;
    numValue: number;
    unit: string;
    wordForm: boolean;
  };
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'into', 'when', 'where',
  'which', 'while', 'each', 'such', 'more', 'most', 'only', 'also', 'between',
  'during', 'before', 'after', 'through', 'because', 'these', 'those', 'their',
  'there', 'about', 'using', 'used', 'make', 'makes', 'takes', 'place', 'system',
  'many', 'some', 'other', 'have', 'has', 'been', 'will', 'would', 'could', 'they',
  'them', 'then', 'than', 'very', 'well', 'over', 'under', 'both', 'help', 'helps',
]);

const WORD_NUMBERS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
};

const NUMBER_WORDS: Record<number, string> = Object.fromEntries(
  Object.entries(WORD_NUMBERS).map(([k, v]) => [v, k])
);

const RELATION_VERBS =
  'is|are|was|were|refers to|refer to|means|mean|represents|represent|divides|divide|defines|define|contains|contain|consists of|consist of|includes|include|requires|require|occurs in|occur in|occurs|occur|takes place in|take place in|acts as|act as|handles|handle|provides|provide|offers|offer|delivers|deliver|uses|use|converts|convert|breaks|break|resolves|resolve|maps|map|translates|translate|encrypts|encrypt|secures|secure|allocates|allocate|separates|separate|eliminates|eliminate|ensures|ensure|manages|manage|saves|save|assigns|assign|combines|combine|forms|form|maintains|maintain|supports|support|enables|enable|allows|allow|controls|control|connects|connect|operates|operate|routes|route|transfers|transfer|stores|store|processes|process|executes|execute|validates|validate|coordinates|coordinate|establishes|establish|produces|produce|generates|generate|carries|carry|absorbs|absorb|releases|release|builds|build|creates|create|regulates|regulate|assembles|assemble|synthesizes|synthesize|transports|transport|protects|protect|causes|cause|prevents|prevent';

function cleanSentence(raw: string): string {
  return raw
    .replace(/^[\s•\-–—*\d.)]+(?=[A-Za-z])/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateClean(text: string, maxLen = 88): string {
  const trimmed = text.trim().replace(/[.!?]+$/, '');
  if (trimmed.length <= maxLen) return trimmed;
  const slice = trimmed.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  return `${(lastSpace > 24 ? slice.slice(0, lastSpace) : slice).trim()}...`;
}

function capitalizeFirst(text: string): string {
  if (!text) return '';
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function deriveTopicName(concept: string, subject: string): string {
  const cleaned = concept.replace(/^(A|An|The)\s+/i, '').trim();
  if (cleaned.length >= 2 && cleaned.length <= 36) {
    return cleaned;
  }
  return subject;
}

function detectNumericDetail(sentence: string): ExtractedFact['numericFact'] | undefined {
  const digitMatch = sentence.match(
    /\b(\d{1,4})\s+(?:distinct\s+|main\s+|primary\s+|core\s+|key\s+)?([a-zA-Z]{3,20})\b/
  );
  if (digitMatch) {
    const numValue = Number.parseInt(digitMatch[1], 10);
    if (!Number.isNaN(numValue) && numValue > 0 && numValue < 10000) {
      return {
        rawValue: digitMatch[1],
        numValue,
        unit: digitMatch[2].toLowerCase(),
        wordForm: false,
      };
    }
  }

  const wordNumPattern = Object.keys(WORD_NUMBERS).join('|');
  const wordMatch = sentence.match(
    new RegExp(
      `\\b(${wordNumPattern})\\s+(?:distinct\\s+|main\\s+|primary\\s+|core\\s+|key\\s+)?([a-zA-Z]{3,20})\\b`,
      'i'
    )
  );
  if (wordMatch) {
    const rawWord = wordMatch[1].toLowerCase();
    const numValue = WORD_NUMBERS[rawWord];
    if (numValue) {
      return {
        rawValue: rawWord,
        numValue,
        unit: wordMatch[2].toLowerCase(),
        wordForm: true,
      };
    }
  }

  return undefined;
}

function isLikelyHeadingLine(segment: string): boolean {
  const words = segment.trim().split(/\s+/);
  if (words.length <= 6 && !/[.!?]$/.test(segment.trim())) {
    const titleCaseCount = words.filter((w) => /^[A-Z]/.test(w)).length;
    if (titleCaseCount >= Math.max(2, words.length - 1)) {
      return true;
    }
  }
  return false;
}

function extractFactsFromNotes(rawNotes: string, subject: string): ExtractedFact[] {
  const { cleanedNotes } = stripIrrelevantLinesFromNotes(rawNotes);
  const normalized = cleanedNotes
    .replace(/\r\n/g, '\n')
    .replace(/-\n(?=[a-z])/g, '');

  const rawSegments = normalized
    .split(/(?<=[.!?])\s+|\n+/)
    .map(cleanSentence)
    .filter((s) => s.length >= 18);

  const seenSentences = new Set<string>();
  const facts: ExtractedFact[] = [];
  const fallbackFacts: ExtractedFact[] = [];

  for (const sentence of rawSegments) {
    const key = sentence.toLowerCase();
    if (seenSentences.has(key)) continue;
    seenSentences.add(key);

    // 1. Colon definition pattern: "Photosynthesis: the process by which plants..."
    const colonMatch = sentence.match(/^([A-Za-z0-9][A-Za-z0-9\s\-/()']{2,42}?):\s+(.{12,})$/);
    if (colonMatch) {
      const concept = colonMatch[1].trim().replace(/^(The|A|An)\s+/i, '');
      const predicate = colonMatch[2].trim().replace(/[.!?]+$/, '');
      facts.push({
        topic: deriveTopicName(concept, subject),
        concept,
        verb: 'is',
        predicate,
        sentence,
        numericFact: detectNumericDetail(sentence),
      });
      continue;
    }

    // 2. Natural Subject + Verb + Predicate pattern
    const relationMatch = sentence.match(
      new RegExp(
        `^([A-Za-z0-9][A-Za-z0-9\\s\\-/()']{2,48}?)\\s+(${RELATION_VERBS})\\s+(.{8,})$`,
        'i'
      )
    );

    if (relationMatch) {
      const concept = relationMatch[1].trim().replace(/^(The|A|An)\s+/i, '');
      const verb = relationMatch[2].trim().toLowerCase();
      const predicate = relationMatch[3].trim().replace(/[.!?]+$/, '');
      if (concept.length >= 2 && concept.split(/\s+/).length <= 6) {
        facts.push({
          topic: deriveTopicName(concept, subject),
          concept,
          verb,
          predicate,
          sentence,
          numericFact: detectNumericDetail(sentence),
        });
        continue;
      }
    }

    if (isLikelyHeadingLine(sentence)) {
      continue;
    }

    // 3. Fallback anchor extraction strictly from real non-heading sentence words
    const candidateTerms = sentence
      .replace(/[^A-Za-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter(
        (w) =>
          (w.length >= 4 || /^[A-Z]{2,}$/.test(w)) &&
          !STOP_WORDS.has(w.toLowerCase())
      );

    const anchor = candidateTerms[0] || subject;
    fallbackFacts.push({
      topic: deriveTopicName(anchor, subject),
      concept: anchor,
      verb: '',
      predicate: sentence.replace(/[.!?]+$/, ''),
      sentence,
      numericFact: detectNumericDetail(sentence),
    });
  }

  return facts.length > 0 ? [...facts, ...fallbackFacts] : fallbackFacts;
}

function extractNoteVocabulary(facts: ExtractedFact[], rawNotes: string): string[] {
  const vocab: string[] = [];
  const seen = new Set<string>();

  const pushTerm = (term: string) => {
    const clean = term.trim().replace(/^[.,;:\s]+|[.,;:\s]+$/g, '');
    if (clean.length < 2 || clean.length > 48) return;
    const lower = clean.toLowerCase();
    if (STOP_WORDS.has(lower) || seen.has(lower)) return;
    seen.add(lower);
    vocab.push(clean);
  };

  for (const f of facts) {
    pushTerm(f.concept);
  }

  // Capitalized multi-word phrases & acronyms in notes (e.g., "Data Link", "DNS", "Calvin Cycle")
  const capPhrases = rawNotes.match(/\b[A-Z][a-zA-Z0-9-]{1,20}(?:\s+[A-Z][a-zA-Z0-9-]{1,20}){0,2}\b/g) ?? [];
  for (const phrase of capPhrases) {
    pushTerm(phrase);
  }

  // Significant domain nouns/terms from the notes
  const words = rawNotes
    .replace(/[^A-Za-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 5 && !STOP_WORDS.has(w.toLowerCase()));
  for (const w of words) {
    pushTerm(w);
  }

  return vocab;
}

function containsWholeTerm(haystack: string, needle: string): boolean {
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(haystack);
}

function toSingularStemVerb(verb: string): string {
  const lower = verb.trim().toLowerCase();
  const irregular: Record<string, string> = {
    are: 'is',
    were: 'was',
    'refer to': 'refers to',
    'consist of': 'consists of',
    'take place in': 'takes place in',
    'act as': 'acts as',
    carry: 'carries',
    have: 'has',
  };
  if (irregular[lower]) return irregular[lower];
  if (
    lower.endsWith('s') ||
    lower === 'is' ||
    lower === 'was' ||
    lower.includes(' ')
  ) {
    return lower;
  }
  if (/(ch|sh|x|z|o)$/.test(lower)) return `${lower}es`;
  return `${lower}s`;
}

function rotateOptions(
  correctItems: string[],
  distractors: string[],
  seed: number
): { options: string[]; correctIndices: number[] } {
  const combined = [
    ...correctItems.map((text) => ({ text: capitalizeFirst(text), isCorrect: true })),
    ...distractors
      .slice(0, Math.max(0, 4 - correctItems.length))
      .map((text) => ({ text: capitalizeFirst(text), isCorrect: false })),
  ].slice(0, 4);

  if (combined.length === 0) {
    return { options: [], correctIndices: [] };
  }

  const shift = seed % combined.length;
  const rotated = [...combined.slice(shift), ...combined.slice(0, shift)];

  return {
    options: rotated.map((item) => item.text),
    correctIndices: rotated
      .map((item, idx) => (item.isCorrect ? idx : -1))
      .filter((idx) => idx !== -1),
  };
}

function pickDistinctTerms(
  correctTerm: string,
  facts: ExtractedFact[],
  noteVocab: string[],
  excludeText: string,
  count = 3
): string[] {
  const distractors: string[] = [];
  const used = new Set<string>([correctTerm.toLowerCase()]);

  // First prefer other extracted concepts from the same notes
  for (const f of facts) {
    if (distractors.length >= count) break;
    const candidate = f.concept.trim();
    const lower = candidate.toLowerCase();
    if (!candidate || used.has(lower) || containsWholeTerm(excludeText, candidate)) continue;
    used.add(lower);
    distractors.push(candidate);
  }

  // Next pull other real domain terms directly from the uploaded notes
  for (const term of noteVocab) {
    if (distractors.length >= count) break;
    const lower = term.toLowerCase();
    if (used.has(lower) || containsWholeTerm(excludeText, term)) continue;
    used.add(lower);
    distractors.push(term);
  }

  // If notes are extremely short (< 4 terms total), use subtle contextual alternatives tied strictly to existing concepts
  for (const f of facts) {
    if (distractors.length >= count) break;
    const alt = `${f.concept} process`;
    const lower = alt.toLowerCase();
    if (!used.has(lower) && f.concept.toLowerCase() !== correctTerm.toLowerCase()) {
      used.add(lower);
      distractors.push(alt);
    }
  }

  while (distractors.length < count) {
    const idx = distractors.length + 1;
    const fallback = idx === 1 ? 'None of the concepts in this section' : `A separate ${correctTerm} stage ${idx}`;
    if (!used.has(fallback.toLowerCase())) {
      used.add(fallback.toLowerCase());
      distractors.push(fallback);
    } else {
      distractors.push(`Alternative ${idx}`);
    }
  }

  return distractors.slice(0, count);
}

function buildDescriptionFromConceptOptions(
  targetFact: ExtractedFact,
  allFacts: ExtractedFact[]
): { correctOption: string; distractors: string[] } | null {
  if (!targetFact.verb || !targetFact.predicate) return null;

  const formatPredicate = (f: ExtractedFact) => {
    const raw =
      f.verb === 'is' || f.verb === 'are'
        ? f.predicate
        : `${f.verb} ${f.predicate}`;
    return capitalizeFirst(truncateClean(raw, 84));
  };

  const correctOption = formatPredicate(targetFact);
  const used = new Set<string>([correctOption.toLowerCase()]);
  const distractors: string[] = [];

  for (const other of allFacts) {
    if (distractors.length >= 3) break;
    if (other === targetFact || !other.verb || !other.predicate) continue;
    const cand = formatPredicate(other);
    if (used.has(cand.toLowerCase())) continue;
    used.add(cand.toLowerCase());
    distractors.push(cand);
  }

  if (distractors.length < 3) return null;
  return { correctOption, distractors };
}

function buildNumericQuestion(
  fact: ExtractedFact,
  difficulty: Exclude<DifficultyLevel, 'Mixed'>
): { stem: string; correctOption: string; distractors: string[] } | null {
  if (!fact.numericFact) return null;
  const { rawValue, numValue, unit, wordForm } = fact.numericFact;

  const formatUnitOption = (n: number): string => {
    const label = wordForm && NUMBER_WORDS[n] ? NUMBER_WORDS[n] : String(n);
    return `${capitalizeFirst(label)} ${unit}`;
  };

  const correctOption = formatUnitOption(numValue);
  const offsets = numValue <= 2 ? [1, 2, 3] : [-2, -1, 1, 2];
  const distractors: string[] = [];
  const used = new Set<string>([correctOption.toLowerCase()]);

  for (const delta of offsets) {
    if (distractors.length >= 3) break;
    const candNum = numValue + delta;
    if (candNum <= 0) continue;
    const cand = formatUnitOption(candNum);
    if (!used.has(cand.toLowerCase())) {
      used.add(cand.toLowerCase());
      distractors.push(cand);
    }
  }

  if (distractors.length < 3) return null;

  const escapedRaw = rawValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const masked = fact.sentence
    .replace(new RegExp(`\\b${escapedRaw}\\b`, 'i'), 'how many')
    .replace(/[.!?]+$/, '');

  const stem = masked.toLowerCase().includes('how many')
    ? `According to your notes, how many ${unit} are involved in ${fact.concept}?`
    : `Based on your notes on ${fact.concept}, which number is correct?`;

  void difficulty;
  return { stem, correctOption, distractors };
}

function buildTrueStatementQuestion(
  targetFact: ExtractedFact,
  allFacts: ExtractedFact[]
): { stem: string; correctOption: string; distractors: string[] } | null {
  if (allFacts.length < 2 || !targetFact.verb || !targetFact.predicate) return null;

  const correctOption = truncateClean(targetFact.sentence, 92);
  const used = new Set<string>([correctOption.toLowerCase()]);
  const distractors: string[] = [];

  for (const other of allFacts) {
    if (distractors.length >= 3) break;
    if (other === targetFact || !other.verb || !other.predicate) continue;
    // Swap real concepts and predicates strictly within the uploaded notes
    const swapped = truncateClean(`${targetFact.concept} ${other.verb} ${other.predicate}`, 92);
    if (!used.has(swapped.toLowerCase())) {
      used.add(swapped.toLowerCase());
      distractors.push(swapped);
    }
  }

  // Additional swaps using other facts if needed
  for (let i = 0; i < allFacts.length && distractors.length < 3; i++) {
    const f1 = allFacts[i];
    const f2 = allFacts[(i + 1) % allFacts.length];
    if (f1 === f2 || !f2.verb || !f2.predicate) continue;
    const swapped = truncateClean(`${f1.concept} ${f2.verb} ${f2.predicate}`, 92);
    if (!used.has(swapped.toLowerCase())) {
      used.add(swapped.toLowerCase());
      distractors.push(swapped);
    }
  }

  if (distractors.length < 3) return null;
  const stem = `Which statement is true about ${targetFact.concept} according to your notes?`;
  return { stem, correctOption, distractors };
}

function resolveQuestionDifficulty(
  target: DifficultyLevel,
  index: number
): Exclude<DifficultyLevel, 'Mixed'> {
  if (target !== 'Mixed') return target;
  const cycle: Array<Exclude<DifficultyLevel, 'Mixed'>> = ['Easy', 'Medium', 'Hard'];
  return cycle[index % cycle.length];
}

function buildSingleChoiceFromPattern(params: {
  fact: ExtractedFact;
  allFacts: ExtractedFact[];
  noteVocab: string[];
  subject: string;
  difficulty: Exclude<DifficultyLevel, 'Mixed'>;
  pattern: 'term' | 'role' | 'numeric' | 'statement';
  seed: number;
}): { stem: string; options: string[]; correctIndices: number[] } | null {
  const { fact, allFacts, noteVocab, difficulty, pattern, seed } = params;

  if (pattern === 'numeric') {
    const numQ = buildNumericQuestion(fact, difficulty);
    if (numQ) {
      const { options, correctIndices } = rotateOptions([numQ.correctOption], numQ.distractors, seed);
      return { stem: numQ.stem, options, correctIndices };
    }
  }

  if (pattern === 'role') {
    const descQ = buildDescriptionFromConceptOptions(fact, allFacts);
    if (descQ) {
      const verb = fact.verb.toLowerCase();
      let stem: string;
      if (verb === 'is' || verb === 'are' || verb === 'was' || verb === 'were' || verb === 'means' || verb === 'refers to') {
        stem = `According to your notes, what is ${fact.concept}?`;
      } else {
        stem = `What does ${fact.concept} do according to your notes?`;
      }
      const { options, correctIndices } = rotateOptions([descQ.correctOption], descQ.distractors, seed);
      return { stem, options, correctIndices };
    }
  }

  if (pattern === 'statement') {
    const stmtQ = buildTrueStatementQuestion(fact, allFacts);
    if (stmtQ) {
      const { options, correctIndices } = rotateOptions([stmtQ.correctOption], stmtQ.distractors, seed);
      return { stem: stmtQ.stem, options, correctIndices };
    }
  }

  // Default / 'term' pattern: short, simple, clear question identifying the concept from the note
  let stem = '';
  if (fact.verb && fact.predicate) {
    const cleanPred = truncateClean(fact.predicate, 95);
    const verb = fact.verb.toLowerCase();

    if (verb === 'is' || verb === 'are' || verb === 'was' || verb === 'were') {
      const desc = cleanPred.replace(/^(a|an|the)\s+/i, '');
      stem =
        difficulty === 'Easy'
          ? `Which term in your notes is ${cleanPred}?`
          : `Which concept is described as ${desc}?`;
    } else if (verb === 'refers to' || verb === 'refer to' || verb === 'means' || verb === 'mean' || verb === 'defines' || verb === 'define') {
      stem = `Which term refers to ${cleanPred}?`;
    } else {
      stem = `Which term ${toSingularStemVerb(verb)} ${cleanPred}?`;
    }

    // Safety check: ensure the correct concept does not appear inside the question stem
    if (containsWholeTerm(stem, fact.concept)) {
      const escaped = fact.concept.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      stem = stem.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), 'this concept');
    }
  } else {
    const escaped = fact.concept.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const masked = truncateClean(
      fact.sentence.replace(new RegExp(`\\b${escaped}\\b`, 'i'), '_____'),
      95
    );
    stem = `Which term from your notes completes this sentence: "${masked}"?`;
  }

  const distractors = pickDistinctTerms(fact.concept, allFacts, noteVocab, stem, 3);
  const { options, correctIndices } = rotateOptions([fact.concept], distractors, seed);
  return { stem, options, correctIndices };
}

export function generateQuestionsFromNotes(input: QuizGenerationInput): QuizQuestion[] {
  const { notes, subject, settings, focusTopics } = input;
  let facts = extractFactsFromNotes(notes, subject);

  if (focusTopics && focusTopics.length > 0) {
    const normalizedFocus = focusTopics.map((t) => t.toLowerCase());
    const prioritized = facts.filter((f) =>
      normalizedFocus.some(
        (ft) => f.topic.toLowerCase().includes(ft) || f.sentence.toLowerCase().includes(ft)
      )
    );
    if (prioritized.length > 0) {
      facts = [...prioritized, ...facts.filter((f) => !prioritized.includes(f))];
    }
  }

  if (facts.length === 0) {
    facts = [
      {
        topic: `${subject} Overview`,
        concept: subject,
        verb: 'covers',
        predicate: truncateClean(notes, 80) || `key concepts in ${subject}`,
        sentence: cleanSentence(notes) || `${subject} covers core study concepts.`,
      },
    ];
  }

  const noteVocab = extractNoteVocabulary(facts, notes);
  const questions: QuizQuestion[] = [];
  const usedStems = new Set<string>();

  const patternOrderByDifficulty: Record<
    Exclude<DifficultyLevel, 'Mixed'>,
    Array<'term' | 'role' | 'numeric' | 'statement'>
  > = {
    Easy: ['term', 'role', 'numeric', 'statement'],
    Medium: ['term', 'role', 'statement', 'numeric'],
    Hard: ['role', 'statement', 'numeric', 'term'],
  };

  if (settings.questionType === 'multiple') {
    for (let i = 0; i < settings.questionCount; i++) {
      const fact = facts[i % facts.length];
      const secondaryFact = facts[(i + 1) % facts.length];
      const difficulty = resolveQuestionDifficulty(settings.difficulty, i);

      const correctStatements = [
        truncateClean(fact.sentence, 92),
        secondaryFact !== fact
          ? truncateClean(secondaryFact.sentence, 92)
          : truncateClean(`${fact.concept} ${fact.verb || 'relates to'} ${fact.predicate}`, 92),
      ];

      const distractorStatements: string[] = [];
      for (const other of facts) {
        if (distractorStatements.length >= 2) break;
        if (other === fact || !other.verb || !other.predicate) continue;
        const swapped = truncateClean(`${fact.concept} ${other.verb} ${other.predicate}`, 92);
        if (!correctStatements.includes(swapped) && !distractorStatements.includes(swapped)) {
          distractorStatements.push(swapped);
        }
      }
      while (distractorStatements.length < 2) {
        const idx = distractorStatements.length + 1;
        distractorStatements.push(
          idx === 1
            ? `Your notes do not mention ${fact.concept}`
            : `${fact.concept} is unrelated to ${subject}`
        );
      }

      const { options, correctIndices } = rotateOptions(
        correctStatements,
        distractorStatements,
        i + 1
      );
      questions.push({
        id: `q-${Date.now()}-${i + 1}`,
        topic: fact.topic,
        subject,
        difficulty,
        type: 'multiple',
        question: `Which statements match your ${subject} notes? (Select all that apply)`,
        options,
        correctIndices,
        explanation: settings.enableExplanations
          ? `From your notes: "${fact.sentence}"`
          : 'Explanations were disabled in quiz settings.',
      });
    }
    return questions;
  }

  // Single-correct-answer MCQ generation (strictly 1 correct option, 4 meaningful options, non-repeating)
  const patterns: Array<'term' | 'role' | 'numeric' | 'statement'> = [
    'term',
    'role',
    'numeric',
    'statement',
  ];

  // Build ordered candidate (factIndex, pattern) pairs so every fact gets asked once before any second pass with a DIFFERENT pattern
  const candidates: Array<{ factIdx: number; pattern: 'term' | 'role' | 'numeric' | 'statement' }> = [];
  for (let pass = 0; pass < patterns.length; pass++) {
    for (let fIdx = 0; fIdx < facts.length; fIdx++) {
      const diff = resolveQuestionDifficulty(settings.difficulty, fIdx + pass);
      const order = patternOrderByDifficulty[diff];
      candidates.push({ factIdx: fIdx, pattern: order[pass % order.length] });
    }
  }

  let candidateCursor = 0;
  let safetyCounter = 0;

  while (questions.length < settings.questionCount && safetyCounter < settings.questionCount * 6) {
    safetyCounter += 1;
    const item = candidates[candidateCursor % candidates.length];
    candidateCursor += 1;

    const fact = facts[item.factIdx];
    const difficulty = resolveQuestionDifficulty(settings.difficulty, questions.length);
    const built = buildSingleChoiceFromPattern({
      fact,
      allFacts: facts,
      noteVocab,
      subject,
      difficulty,
      pattern: item.pattern,
      seed: questions.length + 1,
    });

    if (!built || built.options.length !== 4 || built.correctIndices.length !== 1) {
      continue;
    }

    const stemKey = built.stem.toLowerCase();
    // Avoid repeating identical stems while candidate patterns remain
    if (usedStems.has(stemKey) && candidateCursor <= candidates.length) {
      continue;
    }
    usedStems.add(stemKey);

    questions.push({
      id: `q-${Date.now()}-${questions.length + 1}`,
      topic: fact.topic,
      subject,
      difficulty,
      type: 'single',
      question: built.stem,
      options: built.options,
      correctIndices: built.correctIndices,
      explanation: settings.enableExplanations
        ? `From your notes: "${fact.sentence}"`
        : 'Explanations were disabled in quiz settings.',
    });
  }

  return questions;
}

export class LocalNoteQuizProvider implements QuizGenerationProvider {
  readonly providerName = 'QuizMate Note Analyzer';

  async generateQuiz(input: QuizGenerationInput): Promise<QuizQuestion[]> {
    return generateQuestionsFromNotes(input);
  }
}

export class GeminiServerQuizProvider implements QuizGenerationProvider {
  readonly providerName = 'Gemini AI Exam Generator';

  async generateQuiz(input: QuizGenerationInput): Promise<QuizQuestion[]> {
    const response = await fetch('/api/quiz/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    let payload: {
      questions?: QuizQuestion[];
      error?: string;
      code?: 'insufficient_notes' | 'invalid_request' | 'api_error';
      recommendedMaxQuestions?: number;
      identifiedTopics?: string[];
    } | null = null;

    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok || !payload?.questions) {
      throw new QuizGenerationError(
        payload?.error || `Failed to generate quiz (status ${response.status}).`,
        payload?.code || 'api_error',
        {
          recommendedMaxQuestions: payload?.recommendedMaxQuestions,
          identifiedTopics: payload?.identifiedTopics,
        }
      );
    }

    return payload.questions;
  }
}

export function areAnswerSelectionsCorrect(selected: number[], correct: number[]): boolean {
  if (selected.length !== correct.length) return false;
  const sortedSel = [...selected].sort((a, b) => a - b);
  const sortedCor = [...correct].sort((a, b) => a - b);
  return sortedSel.every((val, idx) => val === sortedCor[idx]);
}

export function getPerformanceStatus(accuracy: number): QuizAttempt['performanceStatus'] {
  if (accuracy >= 85) return 'Excellent';
  if (accuracy >= 70) return 'Strong';
  if (accuracy >= 50) return 'Developing';
  return 'Needs Review';
}

export function evaluateQuizSubmission(params: {
  title: string;
  subject: string;
  questions: QuizQuestion[];
  answers: Record<string, number[]>;
  student: StudentDetails;
  settings: QuizSettings;
  timeTakenSeconds: number;
}): QuizAttempt {
  const { title, subject, questions, answers, student, settings, timeTakenSeconds } = params;

  const reviews: QuestionReviewItem[] = questions.map((question) => {
    const selectedIndices = answers[question.id]
      ? [...answers[question.id]].sort((a, b) => a - b)
      : [];
    const isUnanswered = selectedIndices.length === 0;
    const isCorrect =
      !isUnanswered && areAnswerSelectionsCorrect(selectedIndices, question.correctIndices);
    return { question, selectedIndices, isCorrect, isUnanswered };
  });

  const correctCount = reviews.filter((r) => r.isCorrect).length;
  const unansweredCount = reviews.filter((r) => r.isUnanswered).length;
  const wrongCount = reviews.length - correctCount - unansweredCount;
  const accuracy = reviews.length > 0 ? Math.round((correctCount / reviews.length) * 100) : 0;

  return {
    id: `attempt-${Date.now()}`,
    title: title.trim() || `${subject} Quiz`,
    subject,
    difficulty: settings.difficulty,
    questionType: settings.questionType,
    totalQuestions: reviews.length,
    correctCount,
    wrongCount,
    unansweredCount,
    score: correctCount,
    maxScore: reviews.length,
    accuracy,
    timeTakenSeconds,
    performanceStatus: getPerformanceStatus(accuracy),
    completedAt: new Date().toISOString(),
    studentSnapshot: { ...student, subject },
    settings: { ...settings },
    questions,
    answers: { ...answers },
    reviews,
  };
}

export interface DashboardAnalytics {
  totalQuizzes: number;
  quizzesAttempted: number;
  totalQuestionsAnswered: number;
  averageScorePercent: number;
  overallAccuracy: number;
  answerDistribution: {
    correct: number;
    wrong: number;
    unanswered: number;
  };
  scoreTrend: Array<{
    id: string;
    label: string;
    accuracy: number;
    subject: string;
    correct: number;
    wrong: number;
  }>;
  subjectPerformance: Array<{
    subject: string;
    averageAccuracy: number;
    quizCount: number;
  }>;
  weakTopics: WeakTopicInsight[];
}

export function computeDashboardAnalytics(
  history: QuizAttempt[],
  totalSavedQuizzes = 0
): DashboardAnalytics {
  const quizzesAttempted = history.length;
  const totalQuizzes = Math.max(totalSavedQuizzes, quizzesAttempted);
  const totalQuestions = history.reduce((sum, q) => sum + q.totalQuestions, 0);
  const totalCorrect = history.reduce((sum, q) => sum + q.correctCount, 0);
  const totalWrong = history.reduce((sum, q) => sum + q.wrongCount, 0);
  const totalUnanswered = history.reduce((sum, q) => sum + q.unansweredCount, 0);
  const totalQuestionsAnswered = totalCorrect + totalWrong;

  const averageScorePercent =
    quizzesAttempted > 0
      ? Math.round(history.reduce((sum, q) => sum + q.accuracy, 0) / quizzesAttempted)
      : 0;
  const overallAccuracy =
    totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  const chronological = [...history].sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );

  const scoreTrend = chronological.map((item, idx) => ({
    id: item.id,
    label: `Q${idx + 1}`,
    accuracy: item.accuracy,
    subject: item.subject,
    correct: item.correctCount,
    wrong: item.wrongCount,
  }));

  const subjectMap = new Map<string, { sumAccuracy: number; count: number }>();
  for (const attempt of history) {
    const existing = subjectMap.get(attempt.subject) ?? { sumAccuracy: 0, count: 0 };
    subjectMap.set(attempt.subject, {
      sumAccuracy: existing.sumAccuracy + attempt.accuracy,
      count: existing.count + 1,
    });
  }

  const subjectPerformance = Array.from(subjectMap.entries())
    .map(([subject, data]) => ({
      subject,
      averageAccuracy: Math.round(data.sumAccuracy / data.count),
      quizCount: data.count,
    }))
    .sort((a, b) => b.averageAccuracy - a.averageAccuracy);

  const topicStats = new Map<string, { subject: string; incorrect: number; total: number }>();
  for (const attempt of history) {
    for (const review of attempt.reviews) {
      const key = `${attempt.subject}::${review.question.topic}`;
      const cur = topicStats.get(key) ?? {
        subject: attempt.subject,
        incorrect: 0,
        total: 0,
      };
      cur.total += 1;
      if (!review.isCorrect) {
        cur.incorrect += 1;
      }
      topicStats.set(key, cur);
    }
  }

  const weakTopics: WeakTopicInsight[] = Array.from(topicStats.entries())
    .filter(([, stat]) => stat.incorrect > 0)
    .map(([key, stat]) => {
      const topic = key.split('::')[1];
      const errorRate = Math.round((stat.incorrect / stat.total) * 100);
      return {
        topic,
        subject: stat.subject,
        incorrectCount: stat.incorrect,
        totalAttempts: stat.total,
        errorRate,
        recommendation: `Review ${topic} concepts in ${stat.subject} before your next attempt.`,
      };
    })
    .sort((a, b) => b.errorRate - a.errorRate || b.incorrectCount - a.incorrectCount)
    .slice(0, 5);

  return {
    totalQuizzes,
    quizzesAttempted,
    totalQuestionsAnswered,
    averageScorePercent,
    overallAccuracy,
    answerDistribution: {
      correct: totalCorrect,
      wrong: totalWrong,
      unanswered: totalUnanswered,
    },
    scoreTrend,
    subjectPerformance,
    weakTopics,
  };
}

export function formatDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}
