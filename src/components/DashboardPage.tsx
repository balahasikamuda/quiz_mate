import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  FileText,
  Layers,
  PlusCircle,
  Sparkles,
  Target,
} from 'lucide-react';
import { QuizAttempt, SavedQuiz } from '../types/quiz';
import { computeDashboardAnalytics, formatDuration } from '../utils/quizLogic';
import {
  AnswerComparisonBarChart,
  OutcomeDistributionPieChart,
  ScoreTrendLineChart,
  SubjectPerformanceChart,
} from './Charts';

interface DashboardPageProps {
  studentName: string;
  history: QuizAttempt[];
  savedQuizzes: SavedQuiz[];
  savedNotesCount: number;
  onCreateQuiz: () => void;
  onViewNotes: () => void;
  onViewResults: (attempt: QuizAttempt) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  studentName,
  history,
  savedQuizzes,
  savedNotesCount,
  onCreateQuiz,
  onViewNotes,
  onViewResults,
}) => {
  const analytics = useMemo(
    () => computeDashboardAnalytics(history, savedQuizzes.length),
    [history, savedQuizzes.length]
  );

  const hasActivity = history.length > 0;

  return (
    <div className="space-y-6 animate-surface-in">
      {/* Welcome Banner + Quick Actions */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-[#0F1B3D] via-[#131F48] to-[#24134A] p-6 sm:p-7 shadow-xl shadow-slate-950/50 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-semibold text-cyan-300 inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Student Workspace</span>
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1.5">
              Welcome, {studentName}
            </h2>
            <p className="text-sm text-slate-300 mt-1.5 max-w-2xl leading-relaxed">
              {hasActivity
                ? 'Track your score progression, inspect subject strengths, and launch another quiz from your notes or PDFs.'
                : 'Your study workspace is ready. Add Study Notes or upload a PDF document to generate your first multiple-choice quiz.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onCreateQuiz}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-lg shadow-blue-950/50 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              <span>Create Quiz from Notes</span>
            </button>

            <button
              type="button"
              onClick={onViewNotes}
              className="inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold text-slate-200 bg-[#0B1120]/80 border border-slate-700 hover:border-cyan-400/50 hover:text-white rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-cyan-300" aria-hidden="true" />
              <span>View Notes ({savedNotesCount})</span>
            </button>
          </div>
        </div>

        {/* Quick Actions Card */}
        <div className="xl:col-span-4 rounded-2xl border border-slate-800 bg-[#111827] p-5 sm:p-6 shadow-lg shadow-slate-950/40 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-white">Quick Actions</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Jump directly to your most-used study tools
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onCreateQuiz}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/15 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-9 w-9 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center shrink-0">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">Create Quiz</p>
                  <p className="text-xs text-slate-400 truncate">Notes or PDF upload</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-cyan-300 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onViewNotes}
              className="w-full flex items-center justify-between gap-3 p-3.5 rounded-xl border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/15 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="h-9 w-9 rounded-lg bg-violet-500/20 text-violet-300 flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">View Notes</p>
                  <p className="text-xs text-slate-400 tabular-nums truncate">
                    {savedNotesCount} saved {savedNotesCount === 1 ? 'note' : 'notes'}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-violet-300 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 Overview Metrics (Strictly 0 initially) */}
      <section aria-label="Dashboard statistics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-md hover:border-cyan-500/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-400">Total Quizzes</p>
              <span className="h-9 w-9 rounded-xl bg-cyan-500/15 border border-cyan-500/25 text-cyan-300 flex items-center justify-center">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-3xl font-bold text-white tabular-nums">
              {analytics.totalQuizzes}
            </p>
            <p className="mt-1 text-xs text-slate-400">Generated quizzes</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-md hover:border-blue-500/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-400">Quizzes Attempted</p>
              <span className="h-9 w-9 rounded-xl bg-blue-500/15 border border-blue-500/25 text-blue-300 flex items-center justify-center">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-3xl font-bold text-white tabular-nums">
              {analytics.quizzesAttempted}
            </p>
            <p className="mt-1 text-xs text-slate-400">Completed attempts</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-md hover:border-violet-500/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-400">Average Score</p>
              <span className="h-9 w-9 rounded-xl bg-violet-500/15 border border-violet-500/25 text-violet-300 flex items-center justify-center">
                <Award className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-3xl font-bold text-violet-300 tabular-nums">
              {analytics.averageScorePercent}%
            </p>
            <p className="mt-1 text-xs text-slate-400">Across completed quizzes</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-md hover:border-orange-500/40 transition-colors">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-400">Accuracy</p>
              <span className="h-9 w-9 rounded-xl bg-orange-500/15 border border-orange-500/25 text-orange-300 flex items-center justify-center">
                <Target className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <p className="mt-3 font-mono text-3xl font-bold text-orange-300 tabular-nums">
              {analytics.overallAccuracy}%
            </p>
            <p className="mt-1 text-xs text-slate-400">Correct answers rate</p>
          </div>
        </div>
      </section>

      {/* Performance Graphs */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6" aria-label="Performance graphs">
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-md">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-white">Score Progression</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Accuracy trend across attempted quizzes
            </p>
          </div>
          {hasActivity ? (
            <ScoreTrendLineChart data={analytics.scoreTrend} />
          ) : (
            <div className="h-52 rounded-xl border border-dashed border-slate-700 bg-[#0B1120]/70 flex flex-col items-center justify-center text-center p-6">
              <BarChart3 className="h-8 w-8 text-cyan-400/40 mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-200">No score data yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Complete a quiz to plot your score progression.
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-md">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-white">
              Correct vs. Incorrect Answers
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Question outcomes per attempted quiz
            </p>
          </div>
          {hasActivity ? (
            <AnswerComparisonBarChart data={analytics.scoreTrend} />
          ) : (
            <div className="h-52 rounded-xl border border-dashed border-slate-700 bg-[#0B1120]/70 flex flex-col items-center justify-center text-center p-6">
              <BarChart3 className="h-8 w-8 text-violet-400/40 mb-2" aria-hidden="true" />
              <p className="text-sm font-medium text-slate-200">No comparison data yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Your correct and wrong counts will appear here after your first quiz.
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-md">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-white">Answer Distribution</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Overall share of correct, wrong, and unanswered items
            </p>
          </div>
          {hasActivity ? (
            <OutcomeDistributionPieChart
              correct={analytics.answerDistribution.correct}
              wrong={analytics.answerDistribution.wrong}
              unanswered={analytics.answerDistribution.unanswered}
            />
          ) : (
            <div className="h-44 rounded-xl border border-dashed border-slate-700 bg-[#0B1120]/70 flex flex-col items-center justify-center text-center p-6">
              <p className="text-sm font-medium text-slate-200">No responses recorded</p>
              <p className="text-xs text-slate-400 mt-1">
                Submit a quiz to view your accuracy breakdown.
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-md">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-white">Subject Performance</h3>
            <p className="text-xs text-slate-400 mt-0.5">Average score grouped by subject</p>
          </div>
          {hasActivity ? (
            <SubjectPerformanceChart data={analytics.subjectPerformance} />
          ) : (
            <div className="h-44 rounded-xl border border-dashed border-slate-700 bg-[#0B1120]/70 flex flex-col items-center justify-center text-center p-6">
              <p className="text-sm font-medium text-slate-200">No subjects evaluated yet</p>
              <p className="text-xs text-slate-400 mt-1">
                Add notes or upload a PDF under any subject to track subject-level scores.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Weak Topic Insights */}
      {analytics.weakTopics.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-md">
          <div className="mb-4">
            <h3 className="font-display text-base font-bold text-white">Weak Topic Insights</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Topics where missed questions suggest another focused review session
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {analytics.weakTopics.map((item) => (
              <div
                key={`${item.subject}-${item.topic}`}
                className="rounded-xl border border-slate-800 bg-[#0B1120] p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-cyan-300 truncate">{item.subject}</span>
                  <span className="font-mono text-orange-300 font-semibold tabular-nums shrink-0">
                    {item.errorRate}% missed
                  </span>
                </div>
                <p className="font-display text-sm font-bold text-white truncate">{item.topic}</p>
                <p className="text-xs text-slate-400 leading-relaxed">{item.recommendation}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Activity */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] shadow-md overflow-hidden">
        <div className="p-6 border-b border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-white">Recent Quiz Activity</h3>
            <p className="text-xs text-slate-400 mt-0.5">Your latest completed quiz attempts</p>
          </div>
        </div>

        {!hasActivity ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="h-10 w-10 text-slate-600 mx-auto" aria-hidden="true" />
            <p className="font-display text-base font-semibold text-white">
              No recent activity yet
            </p>
            <p className="text-sm text-slate-400 max-w-md mx-auto">
              Upload a PDF or paste your study notes, configure your quiz settings, and submit an
              attempt to see your results and analytics here.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onCreateQuiz}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl transition-all cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                <span>Create Your First Quiz</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {history.slice(0, 5).map((attempt) => (
              <div
                key={attempt.id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{attempt.title}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="text-cyan-300 font-medium">{attempt.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{attempt.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {formatDuration(attempt.timeTakenSeconds)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {new Date(attempt.completedAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="text-right">
                    <p className="font-mono text-sm font-bold text-white tabular-nums">
                      {attempt.score}/{attempt.maxScore} ({attempt.accuracy}%)
                    </p>
                    <p className="text-xs text-cyan-300">{attempt.performanceStatus}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onViewResults(attempt)}
                    className="px-3.5 py-2 text-xs font-semibold text-cyan-200 bg-cyan-500/15 border border-cyan-500/30 hover:bg-cyan-500/25 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    View Results
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
