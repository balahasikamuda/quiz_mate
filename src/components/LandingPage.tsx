import React, { useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  FileDown,
  FileText,
  GraduationCap,
  Layers,
  Menu,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onLogin: () => void;
}

const FEATURES = [
  {
    number: '01',
    title: 'Notes & PDF Quiz Generation',
    description:
      'Upload a lecture PDF, paste your study notes, or combine both sources to build clear, directly grounded multiple-choice questions.',
    icon: Sparkles,
    accent: 'from-cyan-500/20 to-blue-600/20 text-cyan-300 border-cyan-500/30',
  },
  {
    number: '02',
    title: 'Customizable Quiz Settings',
    description:
      'Choose your exact question count, Easy/Medium/Hard/Mixed difficulty, single or multiple correct answers, and optional countdown timers.',
    icon: SlidersHorizontal,
    accent: 'from-violet-500/20 to-indigo-600/20 text-violet-300 border-violet-500/30',
  },
  {
    number: '03',
    title: 'Instant Note-Backed Review',
    description:
      'Check every response immediately after submission with clear green and red indicators alongside explanations drawn from your material.',
    icon: CheckCircle2,
    accent: 'from-emerald-500/20 to-cyan-600/20 text-emerald-300 border-emerald-500/30',
  },
  {
    number: '04',
    title: 'Live Progress Analytics',
    description:
      'Monitor attempted quizzes, average scores, subject-wise performance, and score trends directly inside your personal student dashboard.',
    icon: BarChart3,
    accent: 'from-blue-500/20 to-indigo-600/20 text-blue-300 border-blue-500/30',
  },
  {
    number: '05',
    title: 'Downloadable PDF Reports',
    description:
      'Export a targeted Wrong Answers PDF or a complete Scorecard PDF after any quiz attempt for focused offline exam revision.',
    icon: FileDown,
    accent: 'from-orange-500/20 to-amber-600/20 text-orange-300 border-orange-500/30',
  },
];

const WORKFLOW_STEPS = [
  {
    step: 'Step 01',
    title: 'Upload PDF or Paste Notes',
    description:
      'Add typed study notes, upload a PDF or TXT handout, or combine both sources under your chosen subject.',
    icon: Upload,
    badgeCls: 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-cyan-500/20',
  },
  {
    step: 'Step 02',
    title: 'Configure & Take Quiz',
    description:
      'Pick question count, difficulty, and answer format, then work through one focused question card at a time.',
    icon: Layers,
    badgeCls: 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-violet-500/20',
  },
  {
    step: 'Step 03',
    title: 'Review & Export Scorecards',
    description:
      'Inspect right and wrong answers, earn mastery badges and certificates, download PDF reports, and track growth.',
    icon: BarChart3,
    badgeCls: 'bg-gradient-to-br from-orange-500 to-amber-500 text-white shadow-orange-500/20',
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onLogin }) => {
  const [imgError, setImgError] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-50 flex flex-col">
      {/* Top Bar Contract: 3 zones */}
      <header className="sticky top-0 z-30 bg-[#070B19]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="#home"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 text-white shadow-md shadow-indigo-950/60">
              <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span className="font-display">QuizMate AI</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
          >
            <a
              href="#home"
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              Home
            </a>
            <a
              href="#features"
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              How It Works
            </a>
            <a
              href="#about"
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 py-1"
            >
              About
            </a>
            <button
              type="button"
              onClick={onLogin}
              className="hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
            >
              Login
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onGetStarted}
              className="hidden sm:inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-md shadow-blue-950/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center h-10 w-10 rounded-xl border border-slate-700/80 bg-[#111827] text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-800 bg-[#0B1120] px-4 py-4 space-y-1.5">
            <a
              href="#home"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              Home
            </a>
            <a
              href="#features"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              How It Works
            </a>
            <a
              href="#about"
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70"
            >
              About
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onLogin();
              }}
              className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-200 hover:bg-slate-800/70 cursor-pointer"
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onGetStarted();
              }}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 rounded-xl cursor-pointer"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section
          id="home"
          className="relative border-b border-slate-800/80 overflow-hidden"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 18% 12%, rgba(37, 99, 235, 0.22), transparent 60%), radial-gradient(ellipse 65% 55% at 85% 22%, rgba(124, 58, 237, 0.20), transparent 60%), #070B19',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-cyan-300 mb-3">
                  <GraduationCap className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                  <span>Smart Notes &amp; PDF to Quiz Platform</span>
                </p>
                <h1
                  className="font-display font-bold tracking-tight text-white leading-[1.08] max-w-xl"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
                >
                  Transform Your Notes Into{' '}
                  <span className="bg-gradient-to-r from-cyan-300 via-blue-300 to-violet-300 bg-clip-text text-transparent">
                    Smart Quizzes.
                  </span>
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                  Add your study notes, upload a PDF document, or combine both to generate focused
                  multiple-choice quizzes with clear explanations, earned achievement badges, and
                  downloadable PDF scorecards.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3.5">
                  <button
                    type="button"
                    onClick={onGetStarted}
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-lg shadow-blue-950/50 transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                  >
                    <span>Get Started</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={onLogin}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-semibold text-slate-100 bg-[#111827] border border-slate-700/80 hover:border-cyan-400/60 hover:bg-[#172136] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Student Login</span>
                  </button>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-medium text-slate-400">
                  <span className="whitespace-nowrap">Notes &amp; PDF Extraction</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">Single &amp; Multi-Select</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">Scorecard &amp; Wrong PDFs</span>
                </div>
              </div>

              <div className="lg:col-span-6 flex">
                <div className="w-full rounded-2xl border border-slate-700/70 bg-[#111827]/90 p-3.5 shadow-2xl shadow-indigo-950/40 flex flex-col justify-between">
                  <div className="rounded-xl overflow-hidden border border-slate-700/60 bg-[#0B1120] aspect-[16/10] flex items-center justify-center">
                    {!imgError ? (
                      <img
                        src="/src/assets/images/quizmate_hero_study_1797583945770.jpg"
                        alt="Organized student study workspace with notebooks and interactive QuizMate AI quiz analytics"
                        referrerPolicy="no-referrer"
                        onError={() => setImgError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="p-10 text-center bg-gradient-to-br from-[#0F172A] via-[#172554] to-[#2E1065] w-full h-full flex flex-col items-center justify-center">
                        <BookOpen className="h-12 w-12 text-cyan-300 mb-3" />
                        <p className="font-display font-semibold text-white">
                          Study Notes &amp; PDFs Converted to Structured MCQs
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2.5 text-left">
                    <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-3">
                      <p className="text-[11px] font-semibold text-cyan-300">Input Sources</p>
                      <p className="text-xs font-medium text-slate-200 mt-0.5">
                        Notes, PDF, or both
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-3">
                      <p className="text-[11px] font-semibold text-violet-300">Question Pattern</p>
                      <p className="text-xs font-medium text-slate-200 mt-0.5">
                        Clear 4-option MCQs
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#0B1120] border border-slate-800 p-3">
                      <p className="text-[11px] font-semibold text-orange-300">Exports</p>
                      <p className="text-xs font-medium text-slate-200 mt-0.5">
                        Scorecard &amp; Wrong PDF
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-16 lg:py-20 bg-[#0B1120] border-b border-slate-800/80">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-cyan-300 mb-2">Platform Features</p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Everything built for active recall and measurable exam preparation
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5">
              {FEATURES.map((feature, index) => {
                const Icon = feature.icon;
                const spanClass = index < 2 ? 'lg:col-span-3' : 'lg:col-span-2';
                return (
                  <div
                    key={feature.number}
                    className={`${spanClass} rounded-2xl border border-slate-800 bg-[#111827] p-6 hover:border-slate-700 hover:bg-[#151F33] transition-all shadow-sm`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border bg-gradient-to-br ${feature.accent}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                        {feature.number}
                      </span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {feature.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section
          id="how-it-works"
          className="py-16 lg:py-20 bg-[#070B19] border-b border-slate-800/80"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-sm font-semibold text-violet-300 mb-2">How It Works</p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Three clear steps from study material to verified mastery
                </h2>
              </div>
              <button
                type="button"
                onClick={onGetStarted}
                className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:text-cyan-200 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Create student account</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {WORKFLOW_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="rounded-2xl border border-slate-800 bg-[#111827] p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center gap-3 mb-4">
                        <span
                          className={`inline-flex h-11 w-11 items-center justify-center rounded-xl shadow-md ${item.badgeCls}`}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span className="text-xs font-semibold text-slate-400">{item.step}</span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-300 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* About Section */}
        <section id="about" className="py-16 lg:py-20 bg-[#0B1120]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-sm font-semibold text-orange-300">About QuizMate AI</p>
              <h2
                className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white"
                style={{ textWrap: 'balance' }}
              >
                Focused academic revision built around your own notes
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                QuizMate AI helps students turn typed class summaries and uploaded PDF handouts into
                clear, engaging practice quizzes. Every score, chart, achievement badge, certificate,
                and exportable report reflects only your actual study sessions.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-md shadow-blue-950/40"
                >
                  <span>Start Practicing Now</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5">
                <div className="h-9 w-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 flex items-center justify-center mb-3">
                  <FileText className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-sm font-bold text-white">
                  Note &amp; Quiz Library
                </h3>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  Organize saved notes, generated quizzes, attempt history, and bookmarked questions
                  across dedicated pages.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5">
                <div className="h-9 w-9 rounded-xl bg-violet-500/15 border border-violet-500/30 text-violet-300 flex items-center justify-center mb-3">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-sm font-bold text-white">
                  Source-Grounded Questions
                </h3>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  Every question and all four answer choices come strictly from your uploaded text or
                  PDF content.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5">
                <div className="h-9 w-9 rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-300 flex items-center justify-center mb-3">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-sm font-bold text-white">
                  Single &amp; Multi-Select
                </h3>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  Switch smoothly between standard single-correct MCQs and multi-select knowledge
                  checks.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-[#111827] p-5">
                <div className="h-9 w-9 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-300 flex items-center justify-center mb-3">
                  <FileDown className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-sm font-bold text-white">Offline PDF Exports</h3>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
                  Download formatted Wrong Answers and Complete Scorecard PDFs straight from any
                  finished quiz.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800 bg-[#070B19] py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 text-white">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold text-white">QuizMate AI</p>
              <p className="text-xs text-slate-400">
                Smart Notes &amp; PDF to Quiz Generator · Academic Clarity &amp; Active Recall
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-slate-400">
            <a href="#home" className="hover:text-cyan-300">
              Home
            </a>
            <a href="#features" className="hover:text-cyan-300">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-cyan-300">
              How It Works
            </a>
            <a href="#about" className="hover:text-cyan-300">
              About
            </a>
            <button type="button" onClick={onLogin} className="hover:text-cyan-300 cursor-pointer">
              Login
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
