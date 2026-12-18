import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  UserPlus,
} from 'lucide-react';
import { ValidationErrors } from '../types/quiz';
import { validateLogin, validateRegistration } from '../utils/quizLogic';

interface RegistrationPageProps {
  onRegister: (data: { fullName: string; email: string; password: string }) => string | null;
  onGoToLogin: () => void;
  onBackHome: () => void;
}

const AuthSidePanel: React.FC<{ heading: string; description: string }> = ({
  heading,
  description,
}) => (
  <aside
    className="hidden lg:flex lg:w-[44%] text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden border-r border-slate-800/80"
    style={{
      background:
        'radial-gradient(circle at 20% 20%, rgba(6, 182, 212, 0.22), transparent 55%), radial-gradient(circle at 80% 80%, rgba(124, 58, 237, 0.25), transparent 55%), #0B1120',
    }}
  >
    <div className="relative z-10">
      <div className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 to-violet-600 text-white shadow-md shadow-indigo-950/50">
          <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
        </span>
        <span className="font-display">QuizMate AI</span>
      </div>

      <h2
        className="mt-10 font-display text-3xl xl:text-4xl font-bold leading-tight text-white"
        style={{ textWrap: 'balance' }}
      >
        {heading}
      </h2>
      <p className="mt-4 text-sm xl:text-base text-slate-300 leading-relaxed max-w-md">
        {description}
      </p>

      <ul className="mt-8 space-y-3.5 text-sm text-slate-200">
        <li className="flex items-start gap-3">
          <CheckCircle2 className="h-4.5 w-4.5 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>Upload PDF handouts, paste class notes, or combine both sources together.</span>
        </li>
        <li className="flex items-start gap-3">
          <CheckCircle2 className="h-4.5 w-4.5 text-violet-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>Generate clear 4-option MCQs strictly grounded in your uploaded content.</span>
        </li>
        <li className="flex items-start gap-3">
          <CheckCircle2 className="h-4.5 w-4.5 text-orange-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span>Earn study badges, review answers, and download formatted PDF scorecards.</span>
        </li>
      </ul>
    </div>

    <p className="relative z-10 text-xs text-slate-400">
      QuizMate AI · Structured Study &amp; Assessment Workspace
    </p>
  </aside>
);

export const RegistrationPage: React.FC<RegistrationPageProps> = ({
  onRegister,
  onGoToLogin,
  onBackHome,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const val = validateRegistration({ fullName, email, password, confirmPassword });
    if (Object.keys(val).length > 0) {
      setErrors(val);
      return;
    }
    const err = onRegister({ fullName, email, password });
    if (err) {
      setSubmitError(err);
    }
  };

  const clearFieldError = (field: string) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-50 flex flex-col">
      <header className="bg-[#070B19]/95 border-b border-slate-800/80 h-16 px-4 sm:px-8 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackHome}
          className="flex items-center gap-2.5 text-base font-bold text-white cursor-pointer"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 text-white">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display">QuizMate AI</span>
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-cyan-300 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Home</span>
        </button>
      </header>

      <div className="flex-1 flex">
        <AuthSidePanel
          heading="Turn lecture notes and PDFs into exam-ready practice."
          description="Create your student workspace in seconds to generate custom quizzes, save study notes, and track accuracy across subjects."
        />

        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-8 shadow-2xl shadow-indigo-950/30 animate-surface-in">
            <div className="flex items-start gap-3.5 pb-6 border-b border-slate-800">
              <span className="h-10 w-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-600/20 border border-cyan-500/30 text-cyan-300 flex items-center justify-center shrink-0">
                <UserPlus className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-display text-2xl font-bold text-white">
                  Student Registration
                </h1>
                <p className="text-sm text-slate-300 mt-1">
                  Create your account to organize notes, build quizzes, and track scores.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="reg-fullname"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError('fullName');
                  }}
                  placeholder="Enter your full name"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-[#0B1120] text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 ${
                    errors.fullName ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
                  }`}
                />
                {errors.fullName && <p className="mt-1 text-xs text-red-400">{errors.fullName}</p>}
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError('email');
                  }}
                  placeholder="Enter your email address"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-[#0B1120] text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 ${
                    errors.email ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
                  }`}
                />
                {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
              </div>

              <div>
                <label
                  htmlFor="reg-password"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    placeholder="Create a password (min. 6 characters)"
                    className={`w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border bg-[#0B1120] text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 ${
                      errors.password ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-cyan-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password}</p>}
              </div>

              <div>
                <label
                  htmlFor="reg-confirm-password"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="reg-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    clearFieldError('confirmPassword');
                  }}
                  placeholder="Re-enter your password"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-[#0B1120] text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 ${
                    errors.confirmPassword
                      ? 'border-red-500'
                      : 'border-slate-700 focus:border-cyan-400'
                  }`}
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-400">{errors.confirmPassword}</p>
                )}
              </div>

              {submitError && (
                <p className="text-xs font-medium text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md shadow-blue-950/40 transition-all cursor-pointer"
              >
                <span>Create Account</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <p className="mt-6 pt-5 border-t border-slate-800 text-center text-xs text-slate-400">
              Already have an account?{' '}
              <button
                type="button"
                onClick={onGoToLogin}
                className="font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Login here
              </button>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
};

interface LoginPageProps {
  onLogin: (email: string, password: string) => string | null;
  onGoToRegister: () => void;
  onBackHome: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLogin,
  onGoToRegister,
  onBackHome,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const val = validateLogin({ email, password });
    if (Object.keys(val).length > 0) {
      setErrors(val);
      return;
    }
    const err = onLogin(email, password);
    if (err) {
      setSubmitError(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-50 flex flex-col">
      <header className="bg-[#070B19]/95 border-b border-slate-800/80 h-16 px-4 sm:px-8 flex items-center justify-between">
        <button
          type="button"
          onClick={onBackHome}
          className="flex items-center gap-2.5 text-base font-bold text-white cursor-pointer"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-violet-600 text-white">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display">QuizMate AI</span>
        </button>

        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-cyan-300 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Home</span>
        </button>
      </header>

      <div className="flex-1 flex">
        <AuthSidePanel
          heading="Pick up your revision right where you left off."
          description="Sign in to access your saved study notes, custom quizzes, achievement badges, certificates, and score progression charts."
        />

        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-8 shadow-2xl shadow-indigo-950/30 animate-surface-in">
            <div className="flex items-start gap-3.5 pb-6 border-b border-slate-800">
              <span className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500/20 to-indigo-600/20 border border-violet-500/30 text-violet-300 flex items-center justify-center shrink-0">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h1 className="font-display text-2xl font-bold text-white">Student Login</h1>
                <p className="text-sm text-slate-300 mt-1">
                  Sign in with your registered email and password to open your dashboard.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Email Address
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                    setSubmitError(null);
                  }}
                  placeholder="Enter your email address"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border bg-[#0B1120] text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 ${
                    errors.email ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
                  }`}
                />
                {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email}</p>}
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-slate-200 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                      setSubmitError(null);
                    }}
                    placeholder="Enter your password"
                    className={`w-full pl-3.5 pr-10 py-2.5 text-sm rounded-xl border bg-[#0B1120] text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-400/25 ${
                      errors.password ? 'border-red-500' : 'border-slate-700 focus:border-cyan-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-cyan-300 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password}</p>}
              </div>

              {submitError && (
                <p className="text-xs font-medium text-red-300 bg-red-500/10 border border-red-500/30 rounded-xl px-3.5 py-2.5">
                  {submitError}
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md shadow-blue-950/40 transition-all cursor-pointer"
              >
                <span>Login to Dashboard</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <p className="mt-6 pt-5 border-t border-slate-800 text-center text-xs text-slate-400">
              New to QuizMate AI?{' '}
              <button
                type="button"
                onClick={onGoToRegister}
                className="font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Register a student account
              </button>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
};
