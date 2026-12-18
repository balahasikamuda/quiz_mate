import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  FileDown,
  LayoutDashboard,
  MinusCircle,
  PlusCircle,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { QuizAttempt, QuizQuestion, StudentDetails } from '../types/quiz';
import { formatDuration } from '../utils/quizLogic';
import { downloadScorecardPdf, downloadWrongAnswersPdf } from '../utils/pdfExport';

interface ResultsScorecardPageProps {
  attempt: QuizAttempt;
  student: StudentDetails;
  bookmarkedIds: Set<string>;
  onToggleBookmark: (question: QuizQuestion) => void;
  onRetakeQuiz: () => void;
  onGenerateNewQuiz: () => void;
  onGoToDashboard: () => void;
}

function formatSelectionText(options: string[], indices: number[]): string {
  if (indices.length === 0) return 'No option selected';
  return indices.map((idx) => `${String.fromCharCode(65 + idx)}. ${options[idx]}`).join('; ');
}

export const ResultsScorecardPage: React.FC<ResultsScorecardPageProps> = ({
  attempt,
  student,
  bookmarkedIds,
  onToggleBookmark,
  onRetakeQuiz,
  onGenerateNewQuiz,
  onGoToDashboard,
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'wrong'>('all');
  const [downloadFeedback, setDownloadFeedback] = useState<string | null>(null);

  const incorrectCount = attempt.wrongCount + attempt.unansweredCount;
  const displayedReviews =
    filterMode === 'wrong'
      ? attempt.reviews.filter((r) => !r.isCorrect)
      : attempt.reviews;

  const handleDownloadWrongPdf = () => {
    downloadWrongAnswersPdf(attempt, student);
    setDownloadFeedback('Downloaded Wrong Answers PDF.');
  };

  const handleDownloadScorecardPdf = () => {
    downloadScorecardPdf(attempt, student);
    setDownloadFeedback('Downloaded Complete Scorecard PDF.');
  };

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-50 py-8 sm:py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-6 animate-surface-in">
        {/* Scorecard Hero */}
        <section className="rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-[#0F1B3D] via-[#131F48] to-[#24134A] p-6 sm:p-8 shadow-2xl shadow-slate-950/60">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-white/10">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 mb-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-semibold">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{attempt.subject}</span>
                </span>
                <span aria-hidden="true">·</span>
                <span>{attempt.difficulty} Difficulty</span>
                <span aria-hidden="true">·</span>
                <span>{new Date(attempt.completedAt).toLocaleDateString()}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {attempt.title}
              </h1>
              <p className="text-sm text-slate-300 mt-1">
                Student: <strong className="text-white">{student.name}</strong> ({student.email})
              </p>
            </div>

            <div className="flex items-center gap-5 shrink-0">
              <div className="text-right">
                <p className="text-xs font-medium text-slate-300">Performance Status</p>
                <p
                  className={`font-display text-lg font-bold ${
                    attempt.accuracy >= 85
                      ? 'text-emerald-300'
                      : attempt.accuracy >= 70
                        ? 'text-cyan-300'
                        : attempt.accuracy >= 50
                          ? 'text-orange-300'
                          : 'text-red-300'
                  }`}
                >
                  {attempt.performanceStatus}
                </p>
              </div>

              <div className="h-22 w-22 rounded-2xl bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 text-white flex flex-col items-center justify-center shrink-0 shadow-lg shadow-blue-950/60 border border-white/20">
                <span className="font-mono text-2xl font-bold tabular-nums leading-none">
                  {attempt.accuracy}%
                </span>
                <span className="text-[11px] text-cyan-100 mt-1">Accuracy</span>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 pt-6">
            <div className="rounded-xl bg-[#0B1120]/80 border border-white/10 p-3.5">
              <dt className="text-xs text-slate-400">Total Questions</dt>
              <dd className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
                {attempt.totalQuestions}
              </dd>
            </div>
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5">
              <dt className="text-xs text-emerald-300">Correct Answers</dt>
              <dd className="mt-1 font-mono text-xl font-bold text-emerald-300 tabular-nums">
                {attempt.correctCount}
              </dd>
            </div>
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-3.5">
              <dt className="text-xs text-red-300">Wrong Answers</dt>
              <dd className="mt-1 font-mono text-xl font-bold text-red-300 tabular-nums">
                {attempt.wrongCount}
              </dd>
            </div>
            <div className="rounded-xl bg-[#0B1120]/80 border border-white/10 p-3.5">
              <dt className="text-xs text-slate-400">Unanswered</dt>
              <dd className="mt-1 font-mono text-xl font-bold text-slate-200 tabular-nums">
                {attempt.unansweredCount}
              </dd>
            </div>
            <div className="rounded-xl bg-violet-500/15 border border-violet-500/30 p-3.5">
              <dt className="text-xs text-violet-200">Score</dt>
              <dd className="mt-1 font-mono text-xl font-bold text-violet-200 tabular-nums">
                {attempt.score}/{attempt.maxScore}
              </dd>
            </div>
            <div className="rounded-xl bg-orange-500/10 border border-orange-500/30 p-3.5">
              <dt className="text-xs text-orange-200">Time Taken</dt>
              <dd className="mt-1 font-mono text-xl font-bold text-orange-200 tabular-nums">
                {formatDuration(attempt.timeTakenSeconds)}
              </dd>
            </div>
          </dl>

          <div className="mt-6 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleDownloadWrongPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-red-200 bg-red-500/15 border border-red-500/35 hover:bg-red-500/25 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="h-4 w-4 text-red-300" aria-hidden="true" />
                <span>Download Wrong Answers PDF</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadScorecardPdf}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FileDown className="h-4 w-4" aria-hidden="true" />
                <span>Download Complete Scorecard PDF</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onRetakeQuiz}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-200 bg-[#0B1120] border border-slate-700 hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Retake Quiz</span>
              </button>
              <button
                type="button"
                onClick={onGenerateNewQuiz}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-cyan-200 bg-cyan-500/15 border border-cyan-500/30 hover:bg-cyan-500/25 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>New Quiz</span>
              </button>
              <button
                type="button"
                onClick={onGoToDashboard}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                <span>Go to Dashboard</span>
              </button>
            </div>
          </div>

          {downloadFeedback && (
            <p className="mt-3 text-xs font-medium text-emerald-200 bg-emerald-500/15 border border-emerald-500/30 rounded-lg px-3.5 py-2">
              {downloadFeedback}
            </p>
          )}
        </section>

        {/* Answer Review Section */}
        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-8 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Answer Review</h2>
              <p className="text-sm text-slate-400 mt-0.5">
                Green highlights show the correct answer; red highlights mark incorrect selections.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#0B1120] border border-slate-800 rounded-xl shrink-0">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === 'all'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                All ({attempt.reviews.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('wrong')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  filterMode === 'wrong'
                    ? 'bg-gradient-to-r from-orange-500 to-red-600 text-white shadow-xs'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Incorrect / Skipped ({incorrectCount})
              </button>
            </div>
          </div>

          <div className="space-y-5">
            {displayedReviews.map((review) => {
              const qIndex = attempt.reviews.findIndex((r) => r.question.id === review.question.id);
              const isBookmarked = bookmarkedIds.has(review.question.id);
              const statusBadge = review.isCorrect
                ? {
                    icon: CheckCircle2,
                    text: 'Correct',
                    cls: 'text-emerald-200 bg-emerald-500/15 border-emerald-500/35',
                  }
                : review.isUnanswered
                  ? {
                      icon: MinusCircle,
                      text: 'Unanswered',
                      cls: 'text-slate-300 bg-slate-800 border-slate-700',
                    }
                  : {
                      icon: XCircle,
                      text: 'Incorrect',
                      cls: 'text-red-200 bg-red-500/15 border-red-500/35',
                    };
              const StatusIcon = statusBadge.icon;

              return (
                <article
                  key={review.question.id}
                  className="rounded-2xl border border-slate-800 bg-[#0B1120] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                          Question {qIndex + 1}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{review.question.topic}</span>
                        <span aria-hidden="true">·</span>
                        <span>{review.question.difficulty}</span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-white">
                        {review.question.question}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleBookmark(review.question)}
                        aria-pressed={isBookmarked}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium cursor-pointer ${
                          isBookmarked
                            ? 'border-orange-400/50 bg-orange-500/15 text-orange-200'
                            : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <Bookmark
                          className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-orange-400 text-orange-400' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
                      </button>

                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${statusBadge.cls}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{statusBadge.text}</span>
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {review.question.options.map((optText, optIdx) => {
                      const isCorrectOpt = review.question.correctIndices.includes(optIdx);
                      const isStudentOpt = review.selectedIndices.includes(optIdx);
                      const letter = String.fromCharCode(65 + optIdx);

                      let styleClass = 'border-slate-800 bg-[#111827] text-slate-300';
                      let marker = null;

                      if (isCorrectOpt) {
                        styleClass = 'border-emerald-500/60 bg-emerald-500/15 text-emerald-100 font-medium';
                        marker = (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 shrink-0">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            <span>Correct</span>
                          </span>
                        );
                      } else if (isStudentOpt && !isCorrectOpt) {
                        styleClass = 'border-red-500/60 bg-red-500/15 text-red-100 font-medium';
                        marker = (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-300 shrink-0">
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            <span>Your Choice</span>
                          </span>
                        );
                      }

                      return (
                        <div
                          key={optIdx}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-sm ${styleClass}`}
                        >
                          <span>
                            <strong className="mr-1.5">{letter}.</strong>
                            {optText}
                          </span>
                          {marker}
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl bg-[#111827] border border-slate-800 p-3.5 space-y-1.5 text-xs sm:text-sm">
                    <p className="text-slate-300">
                      <strong className="text-white">Your Answer:</strong>{' '}
                      <span
                        className={
                          review.isCorrect ? 'text-emerald-300 font-medium' : 'text-red-300 font-medium'
                        }
                      >
                        {formatSelectionText(review.question.options, review.selectedIndices)}
                      </span>
                    </p>
                    {!review.isCorrect && (
                      <p className="text-slate-300">
                        <strong className="text-white">Correct Answer:</strong>{' '}
                        <span className="text-emerald-300 font-medium">
                          {formatSelectionText(
                            review.question.options,
                            review.question.correctIndices
                          )}
                        </span>
                      </p>
                    )}
                    <p className="text-slate-300 leading-relaxed pt-1.5 border-t border-slate-800">
                      <strong className="text-cyan-300">Explanation:</strong>{' '}
                      {review.question.explanation}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
