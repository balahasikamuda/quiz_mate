import test from 'node:test';
import assert from 'node:assert/strict';
import {
  areAnswerSelectionsCorrect,
  combineStudySources,
  computeDashboardAnalytics,
  evaluateQuizSubmission,
  generateQuestionsFromNotes,
  validateLogin,
  validateNotesAndPdfInput,
  validateNotesInput,
  validateQuizSettingsDraft,
  validateRegistration,
} from './quizLogic';
import { QuizSettings, StudentDetails } from '../types/quiz';

const TEST_NOTES = `The OSI model divides network communication into seven layers: Physical, Data Link, Network, Transport, Session, Presentation, and Application.
The Network layer handles logical addressing using IP addresses and determines packet routing across interconnected networks.
The Transport layer provides end-to-end communication services using TCP and UDP.
TCP is a connection-oriented protocol that guarantees reliable, ordered delivery through a three-way handshake.
UDP is a connectionless protocol with minimal overhead, making it ideal for live video streaming.`;

const TEST_PDF_BIOLOGY = `Mitochondria are organelles that generate chemical energy in eukaryotic cells.
Chloroplasts convert sunlight into chemical energy during photosynthesis inside plant cells.
Ribosomes build proteins from amino acids by reading messenger RNA sequences.`;

const TEST_STUDENT: StudentDetails = {
  name: 'Test Student',
  email: 'test@example.edu',
  course: 'Computer Science',
  yearOfStudy: '2nd Year',
  subject: 'Computer Networks',
};

const BASE_SETTINGS: QuizSettings = {
  questionCount: 5,
  difficulty: 'Medium',
  questionType: 'single',
  enableExplanations: true,
  enableTimer: false,
  timeLimitMinutes: 0,
};

test('validateRegistration catches empty fields, invalid email, short password, and mismatch', () => {
  const emptyErr = validateRegistration({
    fullName: '',
    email: 'bad',
    password: '123',
    confirmPassword: '456',
  });
  assert.ok(emptyErr.fullName);
  assert.ok(emptyErr.email);
  assert.ok(emptyErr.password);
  assert.ok(emptyErr.confirmPassword);

  const ok = validateRegistration({
    fullName: 'Maya Patel',
    email: 'maya@example.edu',
    password: 'secret123',
    confirmPassword: 'secret123',
  });
  assert.deepEqual(ok, {});
});

test('validateLogin validates email and password presence', () => {
  const bad = validateLogin({ email: 'invalid', password: '' });
  assert.ok(bad.email);
  assert.ok(bad.password);

  assert.deepEqual(validateLogin({ email: 'maya@example.edu', password: 'secret' }), {});
});

test('validateNotesAndPdfInput allows Study Notes only, PDF only, or both combined', () => {
  const neither = validateNotesAndPdfInput({ subject: '', studyNotes: '', pdfText: '' });
  assert.ok(neither.subject);
  assert.ok(neither.notes);

  assert.deepEqual(
    validateNotesAndPdfInput({ subject: 'Computer Networks', studyNotes: TEST_NOTES, pdfText: '' }),
    {}
  );
  assert.deepEqual(
    validateNotesAndPdfInput({ subject: 'Biology', studyNotes: '', pdfText: TEST_PDF_BIOLOGY }),
    {}
  );
  assert.deepEqual(
    validateNotesAndPdfInput({
      subject: 'Science',
      studyNotes: TEST_NOTES,
      pdfText: TEST_PDF_BIOLOGY,
    }),
    {}
  );

  const combined = combineStudySources('First source text.', 'Second PDF source text.');
  assert.equal(combined, 'First source text.\n\nSecond PDF source text.');
  assert.deepEqual(validateNotesInput(TEST_NOTES, 'Computer Networks'), {});
});

test('validateQuizSettingsDraft rejects unselected/empty quiz settings', () => {
  const unselected = validateQuizSettingsDraft({
    questionCount: '',
    difficulty: '',
    questionType: '',
    enableExplanations: false,
    enableTimer: false,
    timeLimitMinutes: '',
  });
  assert.ok(unselected.errors.questionCount);
  assert.ok(unselected.errors.difficulty);
  assert.ok(unselected.errors.questionType);

  const valid = validateQuizSettingsDraft({
    questionCount: '5',
    difficulty: 'Medium',
    questionType: 'single',
    enableExplanations: true,
    enableTimer: true,
    timeLimitMinutes: '10',
  });
  assert.deepEqual(valid.errors, {});
  assert.equal(valid.parsed?.questionCount, 5);
  assert.equal(valid.parsed?.timeLimitMinutes, 10);
});

test('generateQuestionsFromNotes produces clear note-grounded MCQs without unrelated jargon or repeated stems', () => {
  const questions = generateQuestionsFromNotes({
    notes: TEST_NOTES,
    subject: 'Computer Networks',
    settings: { ...BASE_SETTINGS, questionCount: 5, difficulty: 'Easy' },
  });

  assert.equal(questions.length, 5);

  const stems = new Set<string>();
  const bannedOutsideTerms = [
    'Static Buffer',
    'Asynchronous Parity Block',
    'Redundant Checksum Frame',
    'Synchronous Cache Gate',
  ];

  for (const q of questions) {
    assert.equal(q.options.length, 4);
    assert.equal(q.correctIndices.length, 1);
    assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, 4);
    stems.add(q.question.toLowerCase());

    const correctOpt = q.options[q.correctIndices[0]];
    assert.equal(
      q.question.toLowerCase().includes(correctOpt.toLowerCase()),
      false,
      `Question stem should not leak correct option: ${q.question}`
    );

    for (const opt of q.options) {
      for (const banned of bannedOutsideTerms) {
        assert.equal(opt.includes(banned), false);
      }
    }
  }

  assert.equal(stems.size, 5);
});

test('generateQuestionsFromNotes uses combined Study Notes and PDF text together', () => {
  const combined = combineStudySources(
    'Photosynthesis converts light energy into glucose in green plants.',
    TEST_PDF_BIOLOGY
  );
  const questions = generateQuestionsFromNotes({
    notes: combined,
    subject: 'Biology',
    settings: { ...BASE_SETTINGS, questionCount: 4, difficulty: 'Medium' },
  });

  assert.equal(questions.length, 4);
  const allText = questions.map((q) => `${q.question} ${q.options.join(' ')}`).join(' ').toLowerCase();
  assert.ok(allText.includes('photosynthesis') || allText.includes('glucose'));
  assert.ok(allText.includes('mitochondria') || allText.includes('ribosomes') || allText.includes('chloroplasts'));
});

test('areAnswerSelectionsCorrect handles multi-select matching', () => {
  assert.equal(areAnswerSelectionsCorrect([2, 0], [0, 2]), true);
  assert.equal(areAnswerSelectionsCorrect([0], [0, 2]), false);
});

test('evaluateQuizSubmission and computeDashboardAnalytics start at 0 when empty and update dynamically', () => {
  const emptyAnalytics = computeDashboardAnalytics([], 0);
  assert.equal(emptyAnalytics.totalQuizzes, 0);
  assert.equal(emptyAnalytics.quizzesAttempted, 0);
  assert.equal(emptyAnalytics.averageScorePercent, 0);
  assert.equal(emptyAnalytics.overallAccuracy, 0);
  assert.equal(emptyAnalytics.scoreTrend.length, 0);

  const questions = generateQuestionsFromNotes({
    notes: TEST_NOTES,
    subject: 'Computer Networks',
    settings: { ...BASE_SETTINGS, questionCount: 4 },
  });

  const attempt = evaluateQuizSubmission({
    title: 'Networks Check',
    subject: 'Computer Networks',
    questions,
    answers: {
      [questions[0].id]: [...questions[0].correctIndices],
      [questions[1].id]: [...questions[1].correctIndices],
    },
    student: TEST_STUDENT,
    settings: { ...BASE_SETTINGS, questionCount: 4 },
    timeTakenSeconds: 45,
  });

  assert.equal(attempt.correctCount, 2);
  assert.equal(attempt.unansweredCount, 2);
  assert.equal(attempt.accuracy, 50);

  const updatedAnalytics = computeDashboardAnalytics([attempt], 1);
  assert.equal(updatedAnalytics.totalQuizzes, 1);
  assert.equal(updatedAnalytics.quizzesAttempted, 1);
  assert.equal(updatedAnalytics.averageScorePercent, 50);
  assert.equal(updatedAnalytics.overallAccuracy, 50);
});

import {
  assessLocalNotesCapacity,
  buildMixedDifficultyTargets,
  stripIrrelevantLinesFromNotes,
  validateQuestionBatch,
} from './quizValidation';

test('stripIrrelevantLinesFromNotes removes trainer names, institutes, contacts, copyrights, and page numbers', () => {
  const noisyNotes = `Trainer: Dr. Rajesh Verma
Institute: Apex Coding Academy
Email: rajesh@apexacademy.edu
Phone: +1 555-234-5678
Page 1 of 10
Copyright 2026 Apex Coding Academy. All rights reserved.
Welcome students!
A Python while-loop repeatedly executes a block of code as long as its condition evaluates to True.
When a while-loop condition becomes False, execution exits the loop and continues to the next statement.`;

  const { cleanedNotes, removedLines } = stripIrrelevantLinesFromNotes(noisyNotes);
  assert.equal(removedLines.length >= 6, true);
  assert.equal(cleanedNotes.includes('Rajesh Verma'), false);
  assert.equal(cleanedNotes.includes('Apex Coding Academy'), false);
  assert.equal(cleanedNotes.includes('while-loop'), true);

  const generated = generateQuestionsFromNotes({
    notes: noisyNotes,
    subject: 'Python Programming',
    settings: { ...BASE_SETTINGS, questionCount: 2, difficulty: 'Medium' },
  });
  const allCombined = generated.map((q) => `${q.question} ${q.options.join(' ')}`).join(' ');
  assert.equal(allCombined.includes('Rajesh'), false);
  assert.equal(allCombined.includes('Apex'), false);
});

test('validateQuestionBatch rejects metadata questions, filler options, wrong difficulty, duplicates, and stem leaks', () => {
  const notes = `A Python dictionary stores key-value pairs for fast lookup.
A Python list stores an ordered, mutable sequence of elements.
Functions in Python are defined using the def keyword and return values with return.`;

  const { accepted, failures } = validateQuestionBatch({
    cleanedNotes: notes,
    requestedType: 'single',
    requestedDifficulty: 'Medium',
    ignoredNoiseItems: ['Trainer: John Doe', 'Apex Institute'],
    questions: [
      {
        id: 'q-meta',
        topic: 'Metadata',
        difficulty: 'Medium',
        type: 'single',
        question: 'What is the name of the trainer who prepared these notes?',
        options: ['John Doe', 'Jane Smith', 'Alex Ray', 'Sam Lee'],
        correctIndices: [0],
        explanation: 'John Doe prepared the notes.',
      },
      {
        id: 'q-wrong-diff',
        topic: 'Dictionary',
        difficulty: 'Easy',
        type: 'single',
        question: 'Which Python data structure stores key-value pairs for fast lookup?',
        options: ['Dictionary', 'Tuple', 'Set', 'Float'],
        correctIndices: [0],
        explanation: 'Dictionaries store key-value pairs.',
      },
      {
        id: 'q-good-1',
        topic: 'Dictionaries vs Lists',
        difficulty: 'Medium',
        type: 'single',
        question: 'How does a Python dictionary differ from a Python list when organizing data?',
        options: [
          'It maps keys to values for fast lookup rather than storing an ordered sequence',
          'It can only hold integer keys and never stores strings',
          'It always executes faster only because it uses the def keyword',
          'It cannot be modified after creation unlike a tuple',
        ],
        correctIndices: [0],
        explanation: 'Dictionaries store key-value pairs for fast lookup, while lists hold ordered mutable elements.',
      },
      {
        id: 'q-dup',
        topic: 'Dictionaries vs Lists',
        difficulty: 'Medium',
        type: 'single',
        question: 'How does a Python dictionary differ from a Python list when organizing stored data?',
        options: [
          'It maps keys to values for fast lookup rather than storing an ordered sequence',
          'It is defined with the def keyword',
          'It prevents return statements',
          'It stores only numbers',
        ],
        correctIndices: [0],
        explanation: 'Same question paraphrased.',
      },
    ],
  });

  assert.equal(accepted.length, 1);
  assert.equal(accepted[0].id, 'q-good-1');
  assert.equal(failures.length, 3);
});

test('assessLocalNotesCapacity detects insufficient notes and buildMixedDifficultyTargets balances Easy/Medium/Hard', () => {
  const onlyMetadata = `Instructor: Sarah Khan
Institute: Bright Future College
Copyright 2026
Page 1`;
  const capEmpty = assessLocalNotesCapacity(onlyMetadata);
  assert.equal(capEmpty.estimatedMaxQuestions, 0);

  const mixed6 = buildMixedDifficultyTargets(6);
  assert.deepEqual(mixed6, ['Easy', 'Medium', 'Hard', 'Easy', 'Medium', 'Hard']);
});
