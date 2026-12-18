import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  FileText,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  User,
  X,
} from 'lucide-react';
import { AppView, StudentAccount } from '../types/quiz';

interface AppShellProps {
  activeView: AppView;
  account: StudentAccount;
  pageTitle: string;
  onNavigate: (view: AppView) => void;
  onCreateQuiz: () => void;
  onLogout: () => void;
  children: React.ReactNode;
}

interface NavGroup {
  label: string;
  items: Array<{
    id: AppView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'notes-input', label: 'Create Quiz', icon: PlusCircle },
    ],
  },
  {
    label: 'Study Library',
    items: [
      { id: 'my-notes', label: 'My Notes', icon: FileText },
      { id: 'my-quizzes', label: 'My Quizzes', icon: Layers },
      { id: 'quiz-history', label: 'Quiz History', icon: History },
      { id: 'bookmarks', label: 'Bookmarked Questions', icon: Bookmark },
    ],
  },
  {
    label: 'Account',
    items: [
      { id: 'profile', label: 'Profile', icon: User },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeView,
  account,
  pageTitle,
  onNavigate,
  onCreateQuiz,
  onLogout,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSelectNav = (id: AppView) => {
    setSidebarOpen(false);
    if (id === 'notes-input') {
      onCreateQuiz();
      return;
    }
    onNavigate(id);
  };

  const initials =
    account.fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'S';

  const navContent = (
    <div className="flex flex-col h-full bg-[#0B1120] text-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 text-white shadow-sm">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="font-display">QuizMate AI</span>
        </button>

        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav aria-label="Student workspace navigation" className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold text-slate-500 tracking-wide">
              {group.label}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                activeView === item.id ||
                (item.id === 'notes-input' && activeView === 'quiz-settings');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectNav(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/15 via-blue-600/15 to-violet-600/15 text-cyan-200 border border-cyan-500/30 font-semibold shadow-xs'
                      : 'text-slate-300 border border-transparent hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800/80 space-y-2">
        <button
          type="button"
          onClick={() => handleSelectNav('profile')}
          className="w-full text-left px-3 py-2.5 rounded-xl bg-[#111827] border border-slate-800 hover:border-cyan-500/40 transition-colors flex items-center gap-2.5 cursor-pointer"
        >
          <span className="h-8 w-8 rounded-lg bg-gradient-to-br from-cyan-500 via-blue-600 to-violet-600 text-white font-display text-xs font-bold flex items-center justify-center shrink-0">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{account.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate">{account.email}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#070B19] text-slate-50 flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-[#0B1120] border-r border-slate-800/80 sticky top-0 h-screen">
        {navContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-[#0B1120] h-full border-r border-slate-800 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-[#070B19]/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center h-10 w-10 rounded-lg border border-slate-700 bg-[#111827] text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-base sm:text-lg font-bold text-white truncate">
              {pageTitle}
            </h1>
          </div>

          <button
            type="button"
            onClick={onCreateQuiz}
            className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-violet-600 hover:from-cyan-400 hover:to-violet-500 rounded-xl shadow-md shadow-blue-950/40 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Create Quiz</span>
            <span className="sm:hidden">New Quiz</span>
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
