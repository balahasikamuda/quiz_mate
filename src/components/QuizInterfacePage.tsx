import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Layers,
  Send,
  Settings2,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { QuizQuestion, QuizSettings } from '../types/quiz';

interface QuizInterfacePageProps {
  title: string;
  subject: string;
  questions: QuizQuestion[];
  settings: QuizSettings;
  bookmarkedIds: Set<string>;
  onToggleBookmark: (question: QuizQuestion) => void;
  onSubmitQuiz: (answers: Record<string, number[]>, timeTakenSeconds: number) => void;
  onExitQuiz: () => void;
}

function formatClock(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const QuizInterfacePage: React.FC<QuizInterfacePageProps> = ({
  title,
  subject,
  questions,
  settings,
  bookmarkedIds,
  onToggleBookmark,
  onSubmitQuiz,
  onExitQuiz,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [showNavigator, setShowNavigator] = useState(true);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const hasSubmittedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const settingsMenuRef = useRef<HTMLDivElement | null>(null);

  const playTone = useCallback(
    (freq: number, durationSec = 0.06, gainPeak = 0.04) => {
      if (!soundEnabled || typeof window === 'undefined') return;
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioCtx();
        }
        const ctx = audioCtxRef.current;
        if (ctx.state === 'suspended') {
          void ctx.resume();
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        gain.gain.setValueAtTime(0.001, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + durationSec);
      } catch {
        // Ignore audio context restrictions
      }
    },
    [soundEnabled]
  );

  const totalLimitSeconds = settings.enableTimer ? settings.timeLimitMinutes * 60 : null;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        if (totalLimitSeconds !== null && next >= totalLimitSeconds && !hasSubmittedRef.current) {
          hasSubmittedRef.current = true;
          window.clearInterval(timer);
          onSubmitQuiz(answersRef.current, next);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [totalLimitSeconds, onSubmitQuiz]);

  useEffect(() => {
    if (!showSettingsMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (settingsMenuRef.current && !settingsMenuRef.current.contains(e.target as Node)) {
        setShowSettingsMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [showSettingsMenu]);

  const currentQuestion = questions[currentIndex];
  const currentSelected = answers[currentQuestion.id] ?? [];
  const isBookmarked = bookmarkedIds.has(currentQuestion.id);

  const attemptedCount = questions.filter((q) => (answers[q.id]?.length ?? 0) > 0).length;
  const unansweredCount = questions.length - attemptedCount;
  const progressPercent = Math.round(((currentIndex + 1) / questions.length) * 100);
  const completionPercent = Math.round((attemptedCount / questions.length) * 100);

  const handleSelectOption = (optionIndex: number) => {
    playTone(540, 0.055, 0.035);
    setAnswers((prev) => {
      const existing = prev[currentQuestion.id] ?? [];
      if (currentQuestion.type === 'single') {
        return { ...prev, [currentQuestion.id]: [optionIndex] };
      }
      const next = existing.includes(optionIndex)
        ? existing.filter((i) => i !== optionIndex)
        : [...existing, optionIndex].sort((a, b) => a - b);
      return { ...prev, [currentQuestion.id]: next };
    });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showConfirmModal) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowRight' && currentIndex < questions.length - 1) {
        setCurrentIndex((i) => Math.min(questions.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft' && currentIndex > 0) {
        setCurrentIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentIndex, questions.length, showConfirmModal]);

  const handleConfirmSubmit = () => {
    if (hasSubmittedRef.current) return;
    hasSubmittedRef.current = true;
    playTone(720, 0.1, 0.05);
    setShowConfirmModal(false);
    onSubmitQuiz(answers, elapsedSeconds);
  };

  const remainingSeconds =
    totalLimitSeconds !== null ? Math.max(0, totalLimitSeconds - elapsedSeconds) : null;

  const isLowTime = remainingSeconds !== null && remainingSeconds <= 60;

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-50 flex flex-col">
      {/* Clean Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-[#0B1120]/95 backdrop-blur-md border-b border-slate-800/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitQuiz}
              aria-label="Back to Dashboard"
              className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-slate-700/80 bg-[#111827] text-slate-200 hover:text-white hover:border-cyan-500/50 hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-cyan-300 truncate">{subject}</p>
              <h1 className="font-display text-sm sm:text-base font-bold text-white truncate">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Sound Control */}
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute quiz sound effects' : 'Enable quiz sound effects'}
              aria-pressed={soundEnabled}
              title={soundEnabled ? 'Sound On' : 'Sound Off'}
              className={`inline-flex items-center justify-center h-9 w-9 rounded-xl border transition-colors cursor-pointer ${
                soundEnabled
                  ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20'
                  : 'border-slate-700 bg-[#111827] text-slate-400 hover:text-slate-200'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {/* Quick Quiz View Settings */}
            <div className="relative" ref={settingsMenuRef}>
              <button
                type="button"
                onClick={() => setShowSettingsMenu((prev) => !prev)}
                aria-label="Quiz interface settings"
                aria-expanded={showSettingsMenu}
                className="inline-flex items-center justify-center h-9 w-9 rounded-xl border border-slate-700 bg-[#111827] text-slate-300 hover:text-white hover:border-violet-500/50 transition-colors cursor-pointer"
              >
                <Settings2 className="h-4 w-4" aria-hidden="true" />
              </button>

              {showSettingsMenu && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-700/90 bg-[#111827] p-4 shadow-2xl space-y-3 z-40">
                  <p className="text-xs font-semibold text-slate-300">Quiz Display Options</p>
                  <label className="flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer">
                    <span>Show question navigator</span>
                    <input
                      type="checkbox"
                      checked={showNavigator}
                      onChange={(e) => setShowNavigator(e.target.checked)}
                      className="h-4 w-4 accent-cyan-500 rounded cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-xs text-slate-200 cursor-pointer">
                    <span>Selection sound effects</span>
                    <input
                      type="checkbox"
                      checked={soundEnabled}
                      onChange={(e) => setSoundEnabled(e.target.checked)}
                      className="h-4 w-4 accent-cyan-500 rounded cursor-pointer"
                    />
                  </label>
                  <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                    Tip: Use Left / Right arrow keys to move between questions.
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowConfirmModal(true)}
              className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md shadow-blue-950/50 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Submit Quiz</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Colourful Subject & Level Information Banner Card */}
        <section className="relative overflow-hidden rounded-2xl border border-cyan-500/25 bg-gradient-to-r from-[#0F1B3D] via-[#172554] to-[#2E1065] p-5 sm:p-6 shadow-xl shadow-slate-950/60">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-200 font-semibold">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{subject}</span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/20 border border-violet-400/30 text-violet-200 font-semibold">
                  Level: {currentQuestion.difficulty}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-500/15 border border-orange-400/30 text-orange-200 font-semibold">
                  {currentQuestion.type === 'single' ? 'Single Choice' : 'Multiple Choice'}
                </span>
              </div>

              <div className="flex items-baseline gap-3 pt-1">
                <p className="font-display text-lg sm:text-xl font-bold text-white tabular-nums">
                  Question {currentIndex + 1} of {questions.length}
                </p>
                <span className="text-xs text-slate-300 tabular-nums">
                  ({attemptedCount} answered · {unansweredCount} remaining)
                </span>
              </div>
            </div>

            {/* Timer Badge */}
            <div className="flex items-center gap-3 shrink-0">
              {remainingSeconds !== null ? (
                <div
                  aria-label="Time remaining"
                  className={`inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border font-mono text-sm font-bold tabular-nums shadow-sm ${
                    isLowTime
                      ? 'bg-red-500/20 border-red-400/50 text-red-200'
                      : 'bg-[#0B1120]/80 border-orange-400/40 text-orange-200'
                  }`}
                >
                  <span
                    className={`h-7 w-7 rounded-lg flex items-center justify-center ${
                      isLowTime
                        ? 'bg-red-500/25 text-red-300'
                        : 'bg-orange-500/20 text-orange-300'
                    }`}
                  >
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="text-left leading-tight">
                    <span className="block text-[10px] font-sans font-medium text-slate-300">
                      Remaining
                    </span>
                    <span>{formatClock(remainingSeconds)}</span>
                  </div>
                </div>
              ) : (
                <div
                  aria-label="Elapsed time"
                  className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-cyan-400/35 bg-[#0B1120]/80 font-mono text-sm font-bold text-cyan-200 tabular-nums shadow-sm"
                >
                  <span className="h-7 w-7 rounded-lg bg-cyan-500/20 text-cyan-300 flex items-center justify-center">
                    <Clock className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="text-left leading-tight">
                    <span className="block text-[10px] font-sans font-medium text-slate-300">
                      Elapsed
                    </span>
                    <span>{formatClock(elapsedSeconds)}</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Visually Attractive Gradient Progress Bar */}
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-300 tabular-nums">
              <span>Question {currentIndex + 1} / {questions.length}</span>
              <span className="text-cyan-300 font-semibold">{completionPercent}% completed</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-950/70 border border-white/10 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 transition-all duration-300"
                style={{ width: `${Math.max(4, progressPercent)}%` }}
                role="progressbar"
                aria-valuenow={completionPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Quiz completion progress"
              />
            </div>
          </div>
        </section>

        {/* Main Quiz Card + Navigator Grid */}
        <div
          className={`grid grid-cols-1 gap-6 items-start ${
            showNavigator ? 'lg:grid-cols-12' : 'lg:grid-cols-1'
          }`}
        >
          <section
            className={`${
              showNavigator ? 'lg:col-span-8' : 'max-w-4xl mx-auto w-full'
            } rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-8 shadow-xl shadow-slate-950/50 animate-surface-in`}
          >
            {/* Question Metadata + Bookmark */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-800">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="font-mono font-bold text-cyan-300 px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-500/25 tabular-nums">
                  Q{currentIndex + 1}
                </span>
                <span className="text-slate-400">{currentQuestion.topic}</span>
              </div>

              <button
                type="button"
                onClick={() => onToggleBookmark(currentQuestion)}
                aria-pressed={isBookmarked}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  isBookmarked
                    ? 'border-orange-400/50 bg-orange-500/15 text-orange-200'
                    : 'border-slate-700 bg-[#0B1120] text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-orange-400 text-orange-400' : ''}`}
                  aria-hidden="true"
                />
                <span>{isBookmarked ? 'Bookmarked' : 'Bookmark'}</span>
              </button>
            </div>

            {/* Spacious Readable Question Prompt */}
            <div className="mt-6 rounded-2xl border border-slate-800/90 bg-[#0B1120]/80 p-5 sm:p-6">
              <h2 className="font-display text-lg sm:text-xl font-semibold text-white leading-relaxed">
                {currentQuestion.question}
              </h2>
            </div>

            {/* Four Separate Interactive A / B / C / D Option Cards */}
            <div
              className="mt-6 space-y-3.5"
              role={currentQuestion.type === 'single' ? 'radiogroup' : 'group'}
              aria-label={`Answer options for question ${currentIndex + 1}`}
            >
              {currentQuestion.options.map((optionText, optIdx) => {
                const isSelected = currentSelected.includes(optIdx);
                const letter = String.fromCharCode(65 + optIdx);

                return (
                  <button
                    key={optIdx}
                    type="button"
                    role={currentQuestion.type === 'single' ? 'radio' : 'checkbox'}
                    aria-checked={isSelected}
                    onClick={() => handleSelectOption(optIdx)}
                    className={`group w-full text-left flex items-center justify-between gap-4 p-4 sm:p-4.5 rounded-2xl border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                      isSelected
                        ? 'border-cyan-400 bg-gradient-to-r from-cyan-500/20 via-blue-600/20 to-violet-600/15 shadow-lg shadow-cyan-950/30'
                        : 'border-slate-800 bg-[#0B1120]/90 hover:border-blue-500/50 hover:bg-[#131D35]'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 min-w-0">
                      <span
                        className={`mt-0.5 inline-flex h-8 w-8 items-center justify-center text-xs font-mono font-bold shrink-0 transition-all ${
                          currentQuestion.type === 'single' ? 'rounded-xl' : 'rounded-lg'
                        } ${
                          isSelected
                            ? 'bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-sm'
                            : 'bg-slate-800/90 text-cyan-300 border border-slate-700 group-hover:border-cyan-400/50'
                        }`}
                      >
                        {letter}
                      </span>
                      <span
                        className={`text-sm sm:text-base leading-snug pt-1 ${
                          isSelected ? 'text-white font-medium' : 'text-slate-200'
                        }`}
                      >
                        {optionText}
                      </span>
                    </div>

                    <span
                      className={`h-6 w-6 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                        isSelected
                          ? 'border-cyan-400 bg-cyan-400 text-slate-950'
                          : 'border-slate-700 bg-slate-900/70 text-transparent'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Bottom Navigation Controls */}
            <div className="mt-8 pt-5 border-t border-slate-800 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-200 bg-[#0B1120] border border-slate-700 hover:border-slate-500 hover:bg-slate-800 rounded-xl transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <div className="flex items-center gap-3">
                {currentIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md shadow-blue-950/50 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Next Question</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowConfirmModal(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-orange-500 to-violet-600 hover:from-orange-400 hover:to-violet-500 rounded-xl shadow-md shadow-orange-950/40 transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="h-4 w-4" aria-hidden="true" />
                    <span>Submit Quiz</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Question Navigator Panel */}
          {showNavigator && (
            <aside className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#111827] p-5 shadow-xl shadow-slate-950/40 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-7 w-7 rounded-lg bg-violet-500/15 text-violet-300 flex items-center justify-center">
                    <Layers className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h2 className="font-display text-sm font-bold text-white">Question Navigator</h2>
                </div>
                <span className="font-mono text-xs text-cyan-300 font-semibold tabular-nums">
                  {attemptedCount}/{questions.length} done
                </span>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, idx) => {
                  const isAnswered = (answers[q.id]?.length ?? 0) > 0;
                  const isCurrent = idx === currentIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(idx)}
                      aria-label={`Question ${idx + 1}, ${isAnswered ? 'answered' : 'unanswered'}`}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`h-10 rounded-xl font-mono text-xs font-bold tabular-nums border transition-all cursor-pointer ${
                        isCurrent
                          ? 'border-cyan-400 bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md shadow-cyan-950/50'
                          : isAnswered
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                            : 'border-slate-700 bg-[#0B1120] text-slate-400 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-slate-300">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    <span>Attempted</span>
                  </span>
                  <span className="font-mono font-bold text-emerald-300 tabular-nums">
                    {attemptedCount}
                  </span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-600" aria-hidden="true" />
                    <span>Unanswered</span>
                  </span>
                  <span className="font-mono font-bold text-slate-300 tabular-nums">
                    {unansweredCount}
                  </span>
                </div>
              </div>

              <div className="pt-2 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setShowConfirmModal(true)}
                  className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl transition-all cursor-pointer"
                >
                  Submit Quiz
                </button>
                <button
                  type="button"
                  onClick={onExitQuiz}
                  className="w-full py-2 px-4 text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/70 rounded-xl transition-colors cursor-pointer"
                >
                  Exit to Dashboard
                </button>
              </div>
            </aside>
          )}
        </div>
      </main>

      {/* Submit Confirmation Modal */}
      {showConfirmModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-submit-title"
        >
          <div className="max-w-md w-full rounded-2xl border border-slate-700 bg-[#111827] p-6 shadow-2xl">
            <div className="flex items-start gap-3.5">
              <span className="h-11 w-11 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-300 flex items-center justify-center shrink-0">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id="confirm-submit-title" className="font-display text-lg font-bold text-white">
                  Submit Quiz?
                </h2>
                <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                  You have answered <strong className="text-white tabular-nums">{attemptedCount}</strong> of{' '}
                  <strong className="text-white tabular-nums">{questions.length}</strong> questions.
                  {unansweredCount > 0 && (
                    <span>
                      {' '}
                      <strong className="text-orange-300 tabular-nums">{unansweredCount}</strong>{' '}
                      {unansweredCount === 1 ? 'question is' : 'questions are'} still unanswered.
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="px-4 py-2.5 text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
              >
                Continue Quiz
              </button>
              <button
                type="button"
                onClick={handleConfirmSubmit}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md transition-all cursor-pointer"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
