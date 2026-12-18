import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, Clock, Loader2, Sparkles } from 'lucide-react';
import {
  DifficultyLevel,
  QuestionType,
  QuizSettings,
  QuizSettingsDraft,
  ValidationErrors,
} from '../types/quiz';
import { QuizGenerationError, validateQuizSettingsDraft } from '../utils/quizLogic';

interface QuizSettingsPageProps {
  subject: string;
  notesCharCount: number;
  hasStudyNotes?: boolean;
  hasPdfSource?: boolean;
  pdfFileName?: string;
  pdfPageCount?: number;
  initialDraft?: QuizSettingsDraft;
  onBack: () => void;
  onGenerateQuiz: (settings: QuizSettings, quizTitle: string) => Promise<void> | void;
}

const QUICK_QUESTION_COUNTS = [5, 10, 15, 20];

export const QuizSettingsPage: React.FC<QuizSettingsPageProps> = ({
  subject,
  notesCharCount,
  hasStudyNotes = true,
  hasPdfSource = false,
  pdfFileName,
  pdfPageCount,
  initialDraft,
  onBack,
  onGenerateQuiz,
}) => {
  const [quizTitle, setQuizTitle] = useState('');
  const [draft, setDraft] = useState<QuizSettingsDraft>(
    initialDraft ?? {
      questionCount: '',
      difficulty: '',
      questionType: '',
      enableExplanations: false,
      enableTimer: false,
      timeLimitMinutes: '',
    }
  );
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<{
    message: string;
    recommendedMaxQuestions?: number;
  } | null>(null);

  const clearError = (field: string) => {
    setGenerationError(null);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGenerating) return;
    setGenerationError(null);

    const { errors: valErrors, parsed } = validateQuizSettingsDraft(draft);
    if (Object.keys(valErrors).length > 0 || !parsed) {
      setErrors(valErrors);
      return;
    }

    setIsGenerating(true);
    try {
      await onGenerateQuiz(parsed, quizTitle.trim() || `${subject} Quiz`);
    } catch (err) {
      if (err instanceof QuizGenerationError) {
        setGenerationError({
          message: err.message,
          recommendedMaxQuestions: err.recommendedMaxQuestions,
        });
      } else {
        setGenerationError({
          message:
            err instanceof Error
              ? err.message
              : 'Unable to generate quiz from these notes. Please try again.',
        });
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const sourceSummary =
    hasStudyNotes && hasPdfSource
      ? `Study Notes + ${pdfFileName || 'PDF'}`
      : hasPdfSource
        ? `${pdfFileName || 'Uploaded PDF'}${pdfPageCount ? ` (${pdfPageCount}p)` : ''}`
        : 'Study Notes';

  return (
    <div className="max-w-5xl mx-auto animate-surface-in">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        <div className="lg:col-span-8 rounded-2xl border border-slate-800 bg-[#111827] shadow-xl shadow-slate-950/50 overflow-hidden">
          <div className="px-6 sm:px-8 py-6 border-b border-slate-800 bg-gradient-to-r from-[#0F1B3D] via-[#131F48] to-[#24134A]">
            <p className="text-xs font-semibold text-cyan-300">Step 2 of 2 · Configuration</p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white mt-0.5">
              Customize Your Quiz
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Set the quiz format and difficulty for <strong className="text-white">{subject}</strong>.
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <div>
              <label
                htmlFor="quiz-title-input"
                className="block text-sm font-semibold text-slate-200 mb-1.5"
              >
                Quiz Title <span className="font-normal text-slate-400">(Optional)</span>
              </label>
              <input
                id="quiz-title-input"
                type="text"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder={`Enter quiz title (e.g., ${subject} Practice Quiz)`}
                className="w-full px-4 py-2.5 text-sm rounded-xl border border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/25"
              />
            </div>

            {/* Number of Questions */}
            <div>
              <label
                htmlFor="question-count-input"
                className="block text-sm font-semibold text-slate-200 mb-2"
              >
                Number of Questions
              </label>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {QUICK_QUESTION_COUNTS.map((count) => {
                  const isSelected = draft.questionCount === String(count);
                  return (
                    <button
                      key={count}
                      type="button"
                      onClick={() => {
                        setDraft((p) => ({ ...p, questionCount: String(count) }));
                        clearError('questionCount');
                      }}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold tabular-nums border transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                        isSelected
                          ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-cyan-400 shadow-sm'
                          : 'bg-[#0B1120] text-slate-300 border-slate-700 hover:border-cyan-500/50 hover:text-white'
                      }`}
                    >
                      {count} Questions
                    </button>
                  );
                })}
              </div>
              <input
                id="question-count-input"
                type="number"
                min={1}
                max={50}
                value={draft.questionCount}
                onChange={(e) => {
                  setDraft((p) => ({ ...p, questionCount: e.target.value }));
                  clearError('questionCount');
                }}
                placeholder="Enter number of questions"
                className={`w-full px-4 py-2.5 text-sm rounded-xl border bg-[#0B1120] text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/25 ${
                  errors.questionCount ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
                }`}
              />
              {errors.questionCount && (
                <p className="mt-1.5 text-xs font-medium text-red-400">{errors.questionCount}</p>
              )}
            </div>

            {/* Difficulty & Question Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="difficulty-select"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Difficulty Level
                </label>
                <select
                  id="difficulty-select"
                  value={draft.difficulty}
                  onChange={(e) => {
                    setDraft((p) => ({
                      ...p,
                      difficulty: e.target.value as '' | DifficultyLevel,
                    }));
                    clearError('difficulty');
                  }}
                  className={`w-full px-4 py-2.5 text-sm rounded-xl border bg-[#0B1120] text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/25 ${
                    errors.difficulty ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
                  }`}
                >
                  <option value="">Select difficulty</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                  <option value="Mixed">Mixed</option>
                </select>
                {errors.difficulty && (
                  <p className="mt-1.5 text-xs font-medium text-red-400">{errors.difficulty}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="question-type-select"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Question Type
                </label>
                <select
                  id="question-type-select"
                  value={draft.questionType}
                  onChange={(e) => {
                    setDraft((p) => ({
                      ...p,
                      questionType: e.target.value as '' | QuestionType,
                    }));
                    clearError('questionType');
                  }}
                  className={`w-full px-4 py-2.5 text-sm rounded-xl border bg-[#0B1120] text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/25 ${
                    errors.questionType ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
                  }`}
                >
                  <option value="">Select question type</option>
                  <option value="single">Single correct answer</option>
                  <option value="multiple">Multiple correct answers</option>
                </select>
                {errors.questionType && (
                  <p className="mt-1.5 text-xs font-medium text-red-400">{errors.questionType}</p>
                )}
              </div>
            </div>

            {/* Optional Timer & Explanations */}
            <div className="space-y-3 pt-1">
              <label className="flex items-center justify-between gap-4 p-4 rounded-xl border border-slate-800 bg-[#0B1120] cursor-pointer hover:border-cyan-500/40 transition-colors">
                <div>
                  <span className="text-sm font-semibold text-white block">
                    Enable explanations
                  </span>
                  <span className="text-xs text-slate-400">
                    Show note-backed explanations for every question after submitting
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draft.enableExplanations}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, enableExplanations: e.target.checked }))
                  }
                  className="h-4 w-4 accent-cyan-500 rounded cursor-pointer"
                />
              </label>

              <div className="p-4 rounded-xl border border-slate-800 bg-[#0B1120] space-y-3">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <span className="text-sm font-semibold text-white block">
                      Optional timer
                    </span>
                    <span className="text-xs text-slate-400">
                      Set a countdown timer for this quiz attempt
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={draft.enableTimer}
                    onChange={(e) => {
                      setDraft((p) => ({ ...p, enableTimer: e.target.checked }));
                      clearError('timeLimitMinutes');
                    }}
                    className="h-4 w-4 accent-cyan-500 rounded cursor-pointer"
                  />
                </label>

                {draft.enableTimer && (
                  <div className="pt-3 border-t border-slate-800">
                    <div className="flex items-center gap-3">
                      <Clock className="h-4 w-4 text-orange-300 shrink-0" aria-hidden="true" />
                      <label htmlFor="timer-minutes-input" className="text-xs font-semibold text-slate-300">
                        Timer (minutes):
                      </label>
                      <input
                        id="timer-minutes-input"
                        type="number"
                        min={1}
                        max={180}
                        value={draft.timeLimitMinutes}
                        onChange={(e) => {
                          setDraft((p) => ({ ...p, timeLimitMinutes: e.target.value }));
                          clearError('timeLimitMinutes');
                        }}
                        placeholder="Enter minutes"
                        className="w-36 px-3 py-1.5 text-xs font-mono tabular-nums rounded-lg border border-slate-700 bg-[#111827] text-white"
                      />
                    </div>
                    {errors.timeLimitMinutes && (
                      <p className="mt-1.5 text-xs font-medium text-red-400">
                        {errors.timeLimitMinutes}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-200 bg-[#0B1120] border border-slate-700 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Sources</span>
              </button>
            </div>
          </div>
        </div>

        {/* Settings Summary */}
        <aside className="lg:col-span-4 rounded-2xl border border-cyan-500/25 bg-gradient-to-b from-[#111827] to-[#0B1120] p-6 shadow-xl shadow-slate-950/50 space-y-5 lg:sticky lg:top-24">
          <div>
            <h3 className="font-display text-base font-bold text-white">Quiz Summary</h3>
            <p className="text-xs text-slate-400 mt-1">
              Review your study source and quiz options before generating.
            </p>
          </div>

          <dl className="space-y-3 text-sm border-y border-slate-800 py-4">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Subject</dt>
              <dd className="font-semibold text-white truncate max-w-[180px]">{subject}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Source</dt>
              <dd className="font-medium text-cyan-300 truncate max-w-[180px]">
                {sourceSummary}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Content Size</dt>
              <dd className="font-mono text-xs text-slate-300 tabular-nums">
                {notesCharCount.toLocaleString()} chars
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Questions</dt>
              <dd className="font-mono font-semibold text-white tabular-nums">
                {draft.questionCount || 'Not selected'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Difficulty</dt>
              <dd className="font-medium text-white">
                {draft.difficulty || 'Not selected'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Question Type</dt>
              <dd className="font-medium text-white">
                {draft.questionType === 'single'
                  ? 'Single correct'
                  : draft.questionType === 'multiple'
                    ? 'Multiple correct'
                    : 'Not selected'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Explanations</dt>
              <dd className="font-medium text-white">
                {draft.enableExplanations ? 'Enabled' : 'Disabled'}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-slate-400">Timer</dt>
              <dd className="font-medium text-white tabular-nums">
                {draft.enableTimer
                  ? draft.timeLimitMinutes
                    ? `${draft.timeLimitMinutes} min`
                    : 'Minutes required'
                  : 'Off'}
              </dd>
            </div>
          </dl>

          {generationError && (
            <div
              role="alert"
              className="rounded-xl border border-orange-500/40 bg-orange-500/10 p-3.5 space-y-2.5 text-xs text-orange-100"
            >
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-orange-300 shrink-0 mt-0.5" aria-hidden="true" />
                <p className="leading-relaxed">{generationError.message}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {generationError.recommendedMaxQuestions !== undefined &&
                  generationError.recommendedMaxQuestions >= 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraft((p) => ({
                          ...p,
                          questionCount: String(generationError.recommendedMaxQuestions),
                        }));
                        setGenerationError(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-semibold hover:bg-cyan-500/30 transition-colors cursor-pointer"
                    >
                      Use {generationError.recommendedMaxQuestions}{' '}
                      {generationError.recommendedMaxQuestions === 1 ? 'Question' : 'Questions'}
                    </button>
                  )}
                <button
                  type="button"
                  onClick={onBack}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 font-medium hover:bg-slate-700 transition-colors cursor-pointer"
                >
                  Add More Notes
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isGenerating}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-lg shadow-blue-950/50 transition-all disabled:opacity-65 disabled:cursor-wait whitespace-nowrap cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Analyzing &amp; Verifying Quiz...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>Generate Quiz</span>
              </>
            )}
          </button>
        </aside>
      </form>
    </div>
  );
};
