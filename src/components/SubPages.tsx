import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  Flame,
  History,
  Layers,
  Lock,
  LogOut,
  Play,
  PlusCircle,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  AppPreferences,
  BookmarkedQuestion,
  DifficultyLevel,
  QuizAttempt,
  SavedNote,
  SavedQuiz,
  StudentAccount,
  ValidationErrors,
} from '../types/quiz';
import { formatDuration } from '../utils/quizLogic';

/* 1. My Notes Page */
export const MyNotesPage: React.FC<{
  notes: SavedNote[];
  onCreateQuizFromNote: (note: SavedNote) => void;
  onDeleteNote: (noteId: string) => void;
  onAddNewNote: () => void;
}> = ({ notes, onCreateQuizFromNote, onDeleteNote, onAddNewNote }) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
    );
  }, [notes, query]);

  return (
    <div className="space-y-6 animate-surface-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="notes-search" className="sr-only">
            Search saved notes
          </label>
          <input
            id="notes-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes by title or subject..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-700 bg-[#111827] text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/25 focus:border-cyan-400"
          />
        </div>

        <button
          type="button"
          onClick={onAddNewNote}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>Add New Notes</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-12 text-center space-y-3 shadow-md">
          <FileText className="h-10 w-10 text-slate-600 mx-auto" aria-hidden="true" />
          <p className="font-display text-base font-semibold text-white">
            {notes.length === 0 ? 'No notes saved yet' : 'No matching notes found'}
          </p>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {notes.length === 0
              ? 'Add Study Notes or upload a PDF or TXT document to start building your study library.'
              : 'Try searching with a different keyword or subject.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((note) => {
            const sourceInfo = note.fileName
              ? note.studyNotes?.trim()
                ? `Notes + ${note.fileName}`
                : note.fileName
              : 'Study Notes';

            return (
              <article
                key={note.id}
                className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-md hover:border-cyan-500/40 transition-colors flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
                    <span className="font-semibold text-cyan-300">{note.subject}</span>
                    <span className="font-mono tabular-nums">
                      {note.characterCount.toLocaleString()} chars ·{' '}
                      {new Date(note.updatedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h2 className="font-display text-base font-bold text-white">{note.title}</h2>
                  <p className="mt-1 text-xs font-medium text-violet-300 truncate">
                    Source: {sourceInfo}
                  </p>
                  <p className="mt-2 text-sm text-slate-300 line-clamp-3 leading-relaxed">
                    {note.content}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onCreateQuizFromNote(note)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-lg transition-all whitespace-nowrap cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Create Quiz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(note.id)}
                    aria-label={`Delete '${note.title}'`}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-400 hover:text-red-300 hover:bg-red-500/15 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* 2. My Quizzes Page */
export const MyQuizzesPage: React.FC<{
  quizzes: SavedQuiz[];
  onStartQuiz: (quiz: SavedQuiz) => void;
  onDeleteQuiz: (quizId: string) => void;
  onCreateQuiz: () => void;
}> = ({ quizzes, onStartQuiz, onDeleteQuiz, onCreateQuiz }) => {
  return (
    <div className="space-y-6 animate-surface-in">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-slate-300">
          Quizzes generated from your notes and PDFs are saved here for quick practice.
        </p>
        <button
          type="button"
          onClick={onCreateQuiz}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <PlusCircle className="h-4 w-4" aria-hidden="true" />
          <span>New Quiz</span>
        </button>
      </div>

      {quizzes.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-12 text-center space-y-3 shadow-md">
          <Layers className="h-10 w-10 text-slate-600 mx-auto" aria-hidden="true" />
          <p className="font-display text-base font-semibold text-white">
            No generated quizzes yet
          </p>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Create a quiz from your study notes or PDF file to save and launch it anytime.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {quizzes.map((quiz) => (
            <article
              key={quiz.id}
              className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-md hover:border-violet-500/40 transition-colors flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1.5">
                  <span className="font-semibold text-cyan-300">{quiz.subject}</span>
                  <span className="font-mono tabular-nums">
                    {new Date(quiz.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <h2 className="font-display text-base font-bold text-white">{quiz.title}</h2>
                <p className="mt-2 text-xs text-slate-300 tabular-nums">
                  {quiz.questions.length} questions · {quiz.settings.difficulty} ·{' '}
                  {quiz.settings.questionType === 'single' ? 'Single choice' : 'Multiple choice'}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onStartQuiz(quiz)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-lg transition-all cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Attempt Quiz</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteQuiz(quiz.id)}
                  aria-label={`Delete '${quiz.title}'`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-400 hover:text-red-300 hover:bg-red-500/15 rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

/* 3. Quiz History Page */
export const QuizHistoryPage: React.FC<{
  history: QuizAttempt[];
  onViewResults: (attempt: QuizAttempt) => void;
  onRetakeAttempt: (attempt: QuizAttempt) => void;
}> = ({ history, onViewResults, onRetakeAttempt }) => {
  const [subjectFilter, setSubjectFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [search, setSearch] = useState('');

  const subjects = useMemo(
    () => ['All', ...Array.from(new Set(history.map((h) => h.subject)))],
    [history]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return history.filter((item) => {
      if (subjectFilter !== 'All' && item.subject !== subjectFilter) return false;
      if (difficultyFilter !== 'All' && item.difficulty !== difficultyFilter) return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.subject.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [history, subjectFilter, difficultyFilter, search]);

  if (history.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-12 text-center space-y-3 shadow-md animate-surface-in">
        <History className="h-10 w-10 text-slate-600 mx-auto" aria-hidden="true" />
        <p className="font-display text-base font-semibold text-white">No quiz history yet</p>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          Completed quiz attempts, scores, and downloadable PDF reports will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-surface-in">
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-4 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search
            className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <label htmlFor="history-search" className="sr-only">
            Search quiz history
          </label>
          <input
            id="history-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search quiz title or subject..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-700 bg-[#0B1120] text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/25 focus:border-cyan-400"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Filter history by subject"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-[#0B1120] text-slate-200"
          >
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s === 'All' ? 'All Subjects' : s}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter history by difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as 'All' | DifficultyLevel)}
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-[#0B1120] text-slate-200"
          >
            <option value="All">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
            <option value="Mixed">Mixed</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-800 bg-[#111827] shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-[#0B1120] text-xs font-semibold text-slate-400">
                <th className="py-3.5 px-5">Quiz Name</th>
                <th className="py-3.5 px-4">Subject</th>
                <th className="py-3.5 px-4">Difficulty</th>
                <th className="py-3.5 px-4 text-right">Questions</th>
                <th className="py-3.5 px-4 text-right">Score</th>
                <th className="py-3.5 px-4 text-right">Time</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-sm">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-slate-800/40">
                  <td className="py-3.5 px-5 font-medium text-white">{item.title}</td>
                  <td className="py-3.5 px-4 text-cyan-300 font-medium">{item.subject}</td>
                  <td className="py-3.5 px-4 text-slate-300">{item.difficulty}</td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-300">
                    {item.totalQuestions}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-white">
                    {item.score}/{item.maxScore} ({item.accuracy}%)
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-400 tabular-nums">
                    {formatDuration(item.timeTakenSeconds)}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-400 tabular-nums">
                    {new Date(item.completedAt).toLocaleDateString()}
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewResults(item)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-cyan-200 bg-cyan-500/15 border border-cyan-500/30 hover:bg-cyan-500/25 rounded-lg whitespace-nowrap cursor-pointer"
                      >
                        View Results
                      </button>
                      <button
                        type="button"
                        onClick={() => onRetakeAttempt(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        <span>Retake</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* 4. Bookmarked Questions Page */
export const BookmarkedQuestionsPage: React.FC<{
  bookmarks: BookmarkedQuestion[];
  onRemoveBookmark: (questionId: string) => void;
  onPracticeBookmarks: () => void;
}> = ({ bookmarks, onRemoveBookmark, onPracticeBookmarks }) => {
  return (
    <div className="space-y-6 animate-surface-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <p className="text-sm text-slate-300">
          Questions you bookmark during quizzes or answer reviews are saved here for focused study.
        </p>
        {bookmarks.length > 0 && (
          <button
            type="button"
            onClick={onPracticeBookmarks}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Practice Bookmarked ({bookmarks.length})</span>
          </button>
        )}
      </div>

      {bookmarks.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-[#111827] p-12 text-center space-y-3 shadow-md">
          <Bookmark className="h-10 w-10 text-slate-600 mx-auto" aria-hidden="true" />
          <p className="font-display text-base font-semibold text-white">
            No bookmarked questions yet
          </p>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Click the Bookmark button while attempting a quiz or reviewing results to save questions
            for later revision.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookmarks.map((item) => (
            <article
              key={item.id}
              className="rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-md space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-semibold text-cyan-300">{item.subject}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.quizTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.question.difficulty}</span>
                  </div>
                  <h2 className="font-display text-base font-semibold text-white">
                    {item.question.question}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveBookmark(item.question.id)}
                  aria-label={`Remove bookmark for ${item.question.topic}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/15 rounded-lg cursor-pointer shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-xs sm:text-sm text-emerald-100">
                <p>
                  <strong className="text-emerald-300">Correct Answer:</strong>{' '}
                  {item.question.correctIndices
                    .map((i) => `${String.fromCharCode(65 + i)}. ${item.question.options[i]}`)
                    .join('; ')}
                </p>
                <p className="text-slate-300 mt-1.5">
                  <strong className="text-white">Explanation:</strong> {item.question.explanation}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

/* Certificate PNG Generator (local canvas export without altering pdfExport.ts) */
function downloadCertificateImage(studentName: string, attempt: QuizAttempt) {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 820;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 820);
  bgGrad.addColorStop(0, '#070B19');
  bgGrad.addColorStop(0.5, '#0F1B3D');
  bgGrad.addColorStop(1, '#24134A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 820);

  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, 1116, 736);

  ctx.strokeStyle = 'rgba(139, 92, 246, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(58, 58, 1084, 704);

  ctx.fillStyle = '#22D3EE';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('QUIZMATE AI · CERTIFICATE OF ACHIEVEMENT', 600, 140);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '24px sans-serif';
  ctx.fillText('This certifies that', 600, 230);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText(studentName, 600, 315);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '24px sans-serif';
  ctx.fillText('has successfully completed the quiz', 600, 395);

  ctx.fillStyle = '#A78BFA';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(`${attempt.title} (${attempt.subject})`, 600, 460);

  ctx.fillStyle = '#34D399';
  ctx.font = 'bold 30px monospace';
  ctx.fillText(
    `Score: ${attempt.score}/${attempt.maxScore} · Accuracy: ${attempt.accuracy}%`,
    600,
    545
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = '20px sans-serif';
  ctx.fillText(
    `Completed on ${new Date(attempt.completedAt).toLocaleDateString()} · ${attempt.difficulty} Difficulty`,
    600,
    665
  );

  const link = document.createElement('a');
  link.download = `QuizMate-Certificate-${attempt.subject.replace(/\s+/g, '-')}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/* 5. Profile Page */
export const ProfilePage: React.FC<{
  account: StudentAccount;
  history: QuizAttempt[];
  notesCount: number;
  quizzesCount: number;
  bookmarksCount: number;
  onUpdateProfile: (updates: { fullName: string; email: string }) => void;
  onOpenReports: () => void;
  onOpenSettings: () => void;
  onViewAttemptResult: (attempt: QuizAttempt) => void;
  onLogout: () => void;
}> = ({
  account,
  history,
  notesCount,
  quizzesCount,
  bookmarksCount,
  onUpdateProfile,
  onOpenReports,
  onOpenSettings,
  onViewAttemptResult,
  onLogout,
}) => {
  const [fullName, setFullName] = useState(account.fullName);
  const [email, setEmail] = useState(account.email);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [savedNotice, setSavedNotice] = useState(false);

  const initials =
    account.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'S';

  const averageAccuracy = useMemo(() => {
    if (history.length === 0) return 0;
    return Math.round(history.reduce((sum, item) => sum + item.accuracy, 0) / history.length);
  }, [history]);

  const badges = useMemo(
    () => [
      {
        id: 'first-notes',
        title: 'Note Builder',
        description: 'Save at least 1 set of study notes or PDF',
        unlocked: notesCount >= 1,
        icon: BookOpen,
        accent: 'from-cyan-500 to-blue-600',
      },
      {
        id: 'first-quiz',
        title: 'First Milestone',
        description: 'Complete your very first quiz attempt',
        unlocked: history.length >= 1,
        icon: Sparkles,
        accent: 'from-violet-500 to-indigo-600',
      },
      {
        id: 'high-accuracy',
        title: 'Sharp Scholar',
        description: 'Score 80% or higher on a completed quiz',
        unlocked: history.some((h) => h.accuracy >= 80),
        icon: ShieldCheck,
        accent: 'from-emerald-500 to-teal-600',
      },
      {
        id: 'quiz-streak',
        title: 'Consistent Learner',
        description: 'Complete 5 quizzes across any subjects',
        unlocked: history.length >= 5,
        icon: Flame,
        accent: 'from-orange-500 to-amber-500',
      },
      {
        id: 'perfect-score',
        title: 'Perfect Run',
        description: 'Achieve 100% accuracy on a quiz',
        unlocked: history.some((h) => h.accuracy === 100),
        icon: Trophy,
        accent: 'from-amber-400 to-orange-600',
      },
      {
        id: 'bookmark-curator',
        title: 'Focus Curator',
        description: 'Bookmark 3 or more questions for revision',
        unlocked: bookmarksCount >= 3,
        icon: Bookmark,
        accent: 'from-blue-500 to-cyan-500',
      },
    ],
    [notesCount, history, bookmarksCount]
  );

  const earnedCertificates = useMemo(
    () => history.filter((item) => item.accuracy >= 70).slice(0, 6),
    [history]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: ValidationErrors = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      nextErrors.fullName = 'Please enter your full name.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    onUpdateProfile({ fullName: fullName.trim(), email: email.trim() });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="space-y-6 animate-surface-in">
      {/* Premium Profile Header Card */}
      <section className="relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-gradient-to-br from-[#0F1B3D] via-[#131F48] to-[#24134A] p-6 sm:p-8 shadow-xl shadow-slate-950/50">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl bg-gradient-to-br from-cyan-400 via-blue-600 to-violet-600 text-white font-display text-2xl sm:text-3xl font-bold flex items-center justify-center shrink-0 shadow-lg shadow-blue-950/60 border border-white/20">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-cyan-300">Student Account</p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate mt-0.5">
                {account.fullName}
              </h2>
              <p className="text-sm text-slate-300 truncate">{account.email}</p>
              <p className="text-xs text-slate-400 mt-1 tabular-nums">
                Member since {new Date(account.createdAt).toLocaleDateString()}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenReports}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md transition-all whitespace-nowrap cursor-pointer"
            >
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
              <span>My Report</span>
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-200 bg-[#0B1120]/80 border border-slate-700 hover:border-cyan-400/50 hover:text-white rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-red-200 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mt-6 pt-6 border-t border-white/10">
          <div className="rounded-xl bg-[#0B1120]/70 border border-white/10 px-4 py-3">
            <dt className="text-xs text-slate-400">Quizzes Completed</dt>
            <dd className="mt-1 font-mono text-xl font-bold text-white tabular-nums">
              {history.length}
            </dd>
          </div>
          <div className="rounded-xl bg-[#0B1120]/70 border border-white/10 px-4 py-3">
            <dt className="text-xs text-slate-400">Average Accuracy</dt>
            <dd className="mt-1 font-mono text-xl font-bold text-cyan-300 tabular-nums">
              {averageAccuracy}%
            </dd>
          </div>
          <div className="rounded-xl bg-[#0B1120]/70 border border-white/10 px-4 py-3">
            <dt className="text-xs text-slate-400">Saved Quizzes</dt>
            <dd className="mt-1 font-mono text-xl font-bold text-violet-300 tabular-nums">
              {quizzesCount}
            </dd>
          </div>
          <div className="rounded-xl bg-[#0B1120]/70 border border-white/10 px-4 py-3">
            <dt className="text-xs text-slate-400">Saved Notes</dt>
            <dd className="mt-1 font-mono text-xl font-bold text-orange-300 tabular-nums">
              {notesCount}
            </dd>
          </div>
        </dl>
      </section>

      {/* Main Profile Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Edit Profile Details */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="xl:col-span-5 rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-md space-y-5"
        >
          <div className="pb-4 border-b border-slate-800">
            <h3 className="font-display text-lg font-bold text-white">Account Information</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Update your name or email address used on scorecards and certificates.
            </p>
          </div>

          <div>
            <label htmlFor="profile-fullname" className="block text-sm font-semibold text-slate-200 mb-1.5">
              Full Name
            </label>
            <input
              id="profile-fullname"
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setErrors((p) => ({ ...p, fullName: '' }));
              }}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-700 bg-[#0B1120] text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/25 focus:border-cyan-400"
            />
            {errors.fullName && <p className="mt-1 text-xs text-red-400">{errors.fullName}</p>}
          </div>

          <div>
            <label htmlFor="profile-email" className="block text-sm font-semibold text-slate-200 mb-1.5">
              Email Address
            </label>
            <input
              id="profile-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((p) => ({ ...p, email: '' }));
              }}
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-700 bg-[#0B1120] text-white focus:outline-none focus:ring-2 focus:ring-cyan-500/25 focus:border-cyan-400"
            />
            {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
          </div>

          <div className="flex items-center justify-between pt-2">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Profile updated</span>
              </span>
            ) : (
              <span />
            )}
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl transition-all cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>

        {/* Achievement Badges */}
        <section className="xl:col-span-7 rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-md space-y-5">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-800">
            <div>
              <h3 className="font-display text-lg font-bold text-white">Achievement Badges</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Unlock study milestones automatically as you add notes and complete quizzes.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-cyan-300 tabular-nums shrink-0">
              {badges.filter((b) => b.unlocked).length}/{badges.length} Unlocked
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {badges.map((badge) => {
              const Icon = badge.icon;
              return (
                <div
                  key={badge.id}
                  className={`rounded-xl border p-4 transition-all ${
                    badge.unlocked
                      ? 'border-cyan-500/35 bg-[#0B1120] shadow-md'
                      : 'border-slate-800/90 bg-[#0B1120]/50 opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                        badge.unlocked
                          ? `bg-gradient-to-br ${badge.accent} text-white shadow-sm`
                          : 'bg-slate-800 text-slate-500'
                      }`}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    {badge.unlocked ? (
                      <span className="text-[11px] font-semibold text-emerald-300">Unlocked</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Lock className="h-3 w-3" aria-hidden="true" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>
                  <p className="font-display text-sm font-bold text-white">{badge.title}</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{badge.description}</p>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* My Certificates Section */}
      <section className="rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-md space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-800">
          <div>
            <h3 className="font-display text-lg font-bold text-white">My Certificates</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Earned automatically when you complete a quiz with 70% accuracy or higher.
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-orange-300 tabular-nums">
            {earnedCertificates.length} earned
          </span>
        </div>

        {earnedCertificates.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 bg-[#0B1120]/70 p-8 text-center space-y-2">
            <Award className="h-9 w-9 text-slate-600 mx-auto" aria-hidden="true" />
            <p className="font-display text-sm font-semibold text-white">No certificates earned yet</p>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Complete any generated quiz with at least 70% accuracy to unlock and download a
              completion certificate.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {earnedCertificates.map((attempt) => (
              <article
                key={attempt.id}
                className="rounded-xl border border-cyan-500/30 bg-gradient-to-br from-[#0B1120] to-[#131D3A] p-4 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300">
                      <Award className="h-4 w-4 text-orange-400" aria-hidden="true" />
                      <span>{attempt.subject}</span>
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-300 tabular-nums">
                      {attempt.accuracy}%
                    </span>
                  </div>
                  <h4 className="font-display text-sm font-bold text-white truncate">
                    {attempt.title}
                  </h4>
                  <p className="text-xs text-slate-400 tabular-nums">
                    Score {attempt.score}/{attempt.maxScore} ·{' '}
                    {new Date(attempt.completedAt).toLocaleDateString()}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => downloadCertificateImage(account.fullName, attempt)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 rounded-lg transition-all cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download PNG</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onViewAttemptResult(attempt)}
                    className="px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
                  >
                    Scorecard
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/* 6. Settings Page */
export const SettingsPage: React.FC<{
  preferences: AppPreferences;
  onSavePreferences: (prefs: AppPreferences) => void;
  onClearAllData: () => void;
}> = ({ preferences, onSavePreferences, onClearAllData }) => {
  const [form, setForm] = useState<AppPreferences>(preferences);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSavePreferences(form);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="max-w-2xl space-y-6 animate-surface-in">
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-800 bg-[#111827] p-6 shadow-md space-y-5"
      >
        <div className="pb-4 border-b border-slate-800">
          <h2 className="font-display text-lg font-bold text-white">Workspace Settings</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Manage your QuizMate AI preferences and stored study data.
          </p>
        </div>

        <div className="space-y-3">
          <label className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#0B1120] cursor-pointer hover:border-cyan-500/40 transition-colors">
            <span className="text-sm font-medium text-slate-200">
              Enable explanations option when opening Quiz Settings
            </span>
            <input
              type="checkbox"
              checked={form.defaultExplanationsEnabled}
              onChange={(e) =>
                setForm((p) => ({ ...p, defaultExplanationsEnabled: e.target.checked }))
              }
              className="h-4 w-4 accent-cyan-500 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-[#0B1120] cursor-pointer hover:border-cyan-500/40 transition-colors">
            <span className="text-sm font-medium text-slate-200">
              Enable timer option when opening Quiz Settings
            </span>
            <input
              type="checkbox"
              checked={form.defaultTimerEnabled}
              onChange={(e) =>
                setForm((p) => ({ ...p, defaultTimerEnabled: e.target.checked }))
              }
              className="h-4 w-4 accent-cyan-500 rounded cursor-pointer"
            />
          </label>
        </div>

        <div className="flex items-center justify-between pt-2">
          {saved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Settings saved</span>
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl transition-all cursor-pointer"
          >
            Save Settings
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-red-500/30 bg-[#111827] p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold text-white">Clear Study Data</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Remove all saved notes, quizzes, history, and bookmarks for this account.
          </p>
        </div>
        <button
          type="button"
          onClick={onClearAllData}
          className="px-4 py-2 text-xs font-semibold text-red-200 bg-red-500/15 border border-red-500/35 hover:bg-red-500/25 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        >
          Clear All Data
        </button>
      </div>
    </div>
  );
};
