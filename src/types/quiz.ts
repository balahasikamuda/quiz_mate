export type AppView =
  | 'landing'
  | 'register'
  | 'login'
  | 'dashboard'
  | 'notes-input'
  | 'quiz-settings'
  | 'quiz-active'
  | 'quiz-results'
  | 'my-notes'
  | 'my-quizzes'
  | 'quiz-history'
  | 'bookmarks'
  | 'profile'
  | 'settings';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard' | 'Mixed';
export type QuestionType = 'single' | 'multiple';

export interface StudentAccount {
  id: string;
  fullName: string;
  email: string;
  password: string;
  createdAt: string;
}

export interface StudentDetails {
  name: string;
  email: string;
  course: string;
  yearOfStudy: string;
  subject: string;
}

export interface QuizSettings {
  questionCount: number;
  difficulty: DifficultyLevel;
  questionType: QuestionType;
  enableExplanations: boolean;
  enableTimer: boolean;
  timeLimitMinutes: number;
}

export interface QuizSettingsDraft {
  questionCount: string;
  difficulty: '' | DifficultyLevel;
  questionType: '' | QuestionType;
  enableExplanations: boolean;
  enableTimer: boolean;
  timeLimitMinutes: string;
}

export interface QuizQuestion {
  id: string;
  topic: string;
  subject?: string;
  difficulty: Exclude<DifficultyLevel, 'Mixed'>;
  type: QuestionType;
  question: string;
  options: string[];
  correctIndices: number[];
  explanation: string;
}

export interface SavedQuiz {
  id: string;
  title: string;
  subject: string;
  settings: QuizSettings;
  questions: QuizQuestion[];
  createdAt: string;
}

export interface BookmarkedQuestion {
  id: string;
  subject: string;
  quizTitle: string;
  question: QuizQuestion;
  bookmarkedAt: string;
}

export interface QuestionReviewItem {
  question: QuizQuestion;
  selectedIndices: number[];
  isCorrect: boolean;
  isUnanswered: boolean;
}

export interface QuizAttempt {
  id: string;
  title: string;
  subject: string;
  difficulty: DifficultyLevel;
  questionType: QuestionType;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  score: number;
  maxScore: number;
  accuracy: number;
  timeTakenSeconds: number;
  performanceStatus: 'Excellent' | 'Strong' | 'Developing' | 'Needs Review';
  completedAt: string;
  studentSnapshot: StudentDetails;
  settings: QuizSettings;
  questions: QuizQuestion[];
  answers: Record<string, number[]>;
  reviews: QuestionReviewItem[];
}

export interface SavedNote {
  id: string;
  title: string;
  subject: string;
  content: string;
  studyNotes?: string;
  pdfText?: string;
  pdfPageCount?: number;
  fileName?: string;
  characterCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface WeakTopicInsight {
  topic: string;
  subject: string;
  incorrectCount: number;
  totalAttempts: number;
  errorRate: number;
  recommendation: string;
}

export interface AppPreferences {
  defaultExplanationsEnabled: boolean;
  defaultTimerEnabled: boolean;
}

export interface ValidationErrors {
  [field: string]: string;
}

export interface QuizGenerationInput {
  notes: string;
  subject: string;
  settings: QuizSettings;
  focusTopics?: string[];
}

export interface QuizGenerationProvider {
  readonly providerName: string;
  generateQuiz(input: QuizGenerationInput): Promise<QuizQuestion[]>;
}
