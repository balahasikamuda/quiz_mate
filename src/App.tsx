import { useCallback, useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { LoginPage, RegistrationPage } from './components/AuthPages';
import { DashboardPage } from './components/DashboardPage';
import { LandingPage } from './components/LandingPage';
import { NotesContinuePayload, NotesInputPage } from './components/NotesInputPage';
import { QuizInterfacePage } from './components/QuizInterfacePage';
import { QuizSettingsPage } from './components/QuizSettingsPage';
import { ResultsScorecardPage } from './components/ResultsScorecardPage';
import {
  BookmarkedQuestionsPage,
  MyNotesPage,
  MyQuizzesPage,
  ProfilePage,
  QuizHistoryPage,
  SettingsPage,
} from './components/SubPages';
import { storageService } from './services/storageService';
import {
  AppPreferences,
  AppView,
  BookmarkedQuestion,
  QuizAttempt,
  QuizQuestion,
  QuizSettings,
  SavedNote,
  SavedQuiz,
  StudentAccount,
  StudentDetails,
} from './types/quiz';
import { GeminiServerQuizProvider, evaluateQuizSubmission } from './utils/quizLogic';

const quizProvider = new GeminiServerQuizProvider();

export default function App() {
  const [account, setAccount] = useState<StudentAccount | null>(() =>
    storageService.loadCurrentAccount()
  );
  const [view, setView] = useState<AppView>(() =>
    storageService.loadCurrentAccount() ? 'dashboard' : 'landing'
  );

  const [history, setHistory] = useState<QuizAttempt[]>(() =>
    account ? storageService.loadHistory(account.id) : []
  );
  const [savedNotes, setSavedNotes] = useState<SavedNote[]>(() =>
    account ? storageService.loadNotes(account.id) : []
  );
  const [savedQuizzes, setSavedQuizzes] = useState<SavedQuiz[]>(() =>
    account ? storageService.loadQuizzes(account.id) : []
  );
  const [bookmarks, setBookmarks] = useState<BookmarkedQuestion[]>(() =>
    account ? storageService.loadBookmarks(account.id) : []
  );
  const [preferences, setPreferences] = useState<AppPreferences>(() =>
    account
      ? storageService.loadPreferences(account.id)
      : { defaultExplanationsEnabled: false, defaultTimerEnabled: false }
  );

  // Draft note + PDF source state (initially empty)
  const [draftSubject, setDraftSubject] = useState('');
  const [draftStudyNotes, setDraftStudyNotes] = useState('');
  const [draftPdfText, setDraftPdfText] = useState('');
  const [draftPdfPageCount, setDraftPdfPageCount] = useState<number | undefined>(undefined);
  const [draftFileName, setDraftFileName] = useState<string | undefined>(undefined);
  const [draftNotes, setDraftNotes] = useState('');

  // Active quiz runner state
  const [activeQuizTitle, setActiveQuizTitle] = useState('');
  const [activeQuizSubject, setActiveQuizSubject] = useState('');
  const [activeQuestions, setActiveQuestions] = useState<QuizQuestion[]>([]);
  const [activeSettings, setActiveSettings] = useState<QuizSettings | null>(null);

  // Active scorecard result
  const [currentAttempt, setCurrentAttempt] = useState<QuizAttempt | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [view]);

  const resetDraftSources = useCallback(() => {
    setDraftSubject('');
    setDraftStudyNotes('');
    setDraftPdfText('');
    setDraftPdfPageCount(undefined);
    setDraftFileName(undefined);
    setDraftNotes('');
  }, []);

  const hydrateUserWorkspace = useCallback(
    (user: StudentAccount) => {
      setAccount(user);
      setHistory(storageService.loadHistory(user.id));
      setSavedNotes(storageService.loadNotes(user.id));
      setSavedQuizzes(storageService.loadQuizzes(user.id));
      setBookmarks(storageService.loadBookmarks(user.id));
      setPreferences(storageService.loadPreferences(user.id));
      resetDraftSources();
      setView('dashboard');
    },
    [resetDraftSources]
  );

  const handleRegister = (data: {
    fullName: string;
    email: string;
    password: string;
  }): string | null => {
    const res = storageService.registerAccount(data);
    if (res.error || !res.account) {
      return res.error ?? 'Registration failed.';
    }
    hydrateUserWorkspace(res.account);
    return null;
  };

  const handleLogin = (email: string, password: string): string | null => {
    const res = storageService.loginAccount(email, password);
    if (res.error || !res.account) {
      return res.error ?? 'Login failed.';
    }
    hydrateUserWorkspace(res.account);
    return null;
  };

  const handleLogout = () => {
    storageService.logout();
    setAccount(null);
    setHistory([]);
    setSavedNotes([]);
    setSavedQuizzes([]);
    setBookmarks([]);
    resetDraftSources();
    setCurrentAttempt(null);
    setView('landing');
  };

  const handleStartCreateQuiz = () => {
    resetDraftSources();
    setView('notes-input');
  };

  const handleNotesContinue = (data: NotesContinuePayload) => {
    if (!account) return;
    setDraftSubject(data.subject);
    setDraftStudyNotes(data.studyNotes);
    setDraftPdfText(data.pdfText);
    setDraftPdfPageCount(data.pdfPageCount);
    setDraftFileName(data.fileName);
    setDraftNotes(data.combinedNotes);

    const duplicate = savedNotes.find(
      (n) =>
        n.content.trim() === data.combinedNotes.trim() &&
        n.subject.toLowerCase() === data.subject.toLowerCase()
    );
    if (!duplicate) {
      const note: SavedNote = {
        id: `note-${Date.now()}`,
        title: data.fileName
          ? data.fileName.replace(/\.[^.]+$/, '')
          : `${data.subject} Notes`,
        subject: data.subject,
        content: data.combinedNotes,
        studyNotes: data.studyNotes || undefined,
        pdfText: data.pdfText || undefined,
        pdfPageCount: data.pdfPageCount,
        fileName: data.fileName,
        characterCount: data.combinedNotes.length,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setSavedNotes(storageService.saveNote(account.id, note));
    }
    setView('quiz-settings');
  };

  const handleGenerateQuiz = async (settings: QuizSettings, quizTitle: string) => {
    if (!account) return;
    const generated = await quizProvider.generateQuiz({
      notes: draftNotes,
      subject: draftSubject,
      settings,
    });

    const newQuiz: SavedQuiz = {
      id: `quiz-${Date.now()}`,
      title: quizTitle,
      subject: draftSubject,
      settings,
      questions: generated,
      createdAt: new Date().toISOString(),
    };
    setSavedQuizzes(storageService.saveQuiz(account.id, newQuiz));

    setActiveQuizTitle(quizTitle);
    setActiveQuizSubject(draftSubject);
    setActiveQuestions(generated);
    setActiveSettings(settings);
    setView('quiz-active');
  };

  const studentSnapshot: StudentDetails = useMemo(
    () => ({
      name: account?.fullName ?? '',
      email: account?.email ?? '',
      course: '',
      yearOfStudy: '',
      subject: activeQuizSubject,
    }),
    [account, activeQuizSubject]
  );

  const handleSubmitQuiz = useCallback(
    (answers: Record<string, number[]>, timeTakenSeconds: number) => {
      if (!account || !activeSettings) return;
      const attempt = evaluateQuizSubmission({
        title: activeQuizTitle,
        subject: activeQuizSubject,
        questions: activeQuestions,
        answers,
        student: studentSnapshot,
        settings: activeSettings,
        timeTakenSeconds,
      });
      setHistory(storageService.saveAttempt(account.id, attempt));
      setCurrentAttempt(attempt);
      setView('quiz-results');
    },
    [account, activeSettings, activeQuizTitle, activeQuizSubject, activeQuestions, studentSnapshot]
  );

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.question.id)),
    [bookmarks]
  );

  const handleToggleBookmark = (question: QuizQuestion) => {
    if (!account) return;
    const updated = storageService.toggleBookmark(account.id, {
      id: `bm-${question.id}`,
      subject: question.subject || activeQuizSubject || currentAttempt?.subject || 'General',
      quizTitle: activeQuizTitle || currentAttempt?.title || 'Quiz',
      question,
      bookmarkedAt: new Date().toISOString(),
    });
    setBookmarks(updated);
  };

  const handleLaunchSavedQuiz = (quiz: SavedQuiz) => {
    setActiveQuizTitle(quiz.title);
    setActiveQuizSubject(quiz.subject);
    setActiveQuestions(quiz.questions);
    setActiveSettings(quiz.settings);
    setView('quiz-active');
  };

  const handleRetakeAttempt = (attempt: QuizAttempt) => {
    setActiveQuizTitle(`${attempt.title} (Retake)`);
    setActiveQuizSubject(attempt.subject);
    setActiveQuestions(attempt.questions);
    setActiveSettings(attempt.settings);
    setView('quiz-active');
  };

  const handlePracticeBookmarks = () => {
    if (bookmarks.length === 0) return;
    const qs = bookmarks.map((b) => b.question);
    setActiveQuizTitle('Bookmarked Questions Practice');
    setActiveQuizSubject('Bookmarked Review');
    setActiveQuestions(qs);
    setActiveSettings({
      questionCount: qs.length,
      difficulty: 'Mixed',
      questionType: qs[0]?.type ?? 'single',
      enableExplanations: true,
      enableTimer: false,
      timeLimitMinutes: 0,
    });
    setView('quiz-active');
  };

  if (view === 'landing') {
    return (
      <LandingPage
        onGetStarted={() => setView(account ? 'dashboard' : 'register')}
        onLogin={() => setView(account ? 'dashboard' : 'login')}
      />
    );
  }

  if (view === 'register') {
    return (
      <RegistrationPage
        onRegister={handleRegister}
        onGoToLogin={() => setView('login')}
        onBackHome={() => setView('landing')}
      />
    );
  }

  if (view === 'login') {
    return (
      <LoginPage
        onLogin={handleLogin}
        onGoToRegister={() => setView('register')}
        onBackHome={() => setView('landing')}
      />
    );
  }

  if (!account) {
    return (
      <RegistrationPage
        onRegister={handleRegister}
        onGoToLogin={() => setView('login')}
        onBackHome={() => setView('landing')}
      />
    );
  }

  if (view === 'quiz-active' && activeQuestions.length > 0 && activeSettings) {
    return (
      <QuizInterfacePage
        title={activeQuizTitle}
        subject={activeQuizSubject}
        questions={activeQuestions}
        settings={activeSettings}
        bookmarkedIds={bookmarkedIds}
        onToggleBookmark={handleToggleBookmark}
        onSubmitQuiz={handleSubmitQuiz}
        onExitQuiz={() => setView('dashboard')}
      />
    );
  }

  if (view === 'quiz-results' && currentAttempt) {
    return (
      <ResultsScorecardPage
        attempt={currentAttempt}
        student={{
          name: account.fullName,
          email: account.email,
          course: '',
          yearOfStudy: '',
          subject: currentAttempt.subject,
        }}
        bookmarkedIds={bookmarkedIds}
        onToggleBookmark={handleToggleBookmark}
        onRetakeQuiz={() => handleRetakeAttempt(currentAttempt)}
        onGenerateNewQuiz={handleStartCreateQuiz}
        onGoToDashboard={() => setView('dashboard')}
      />
    );
  }

  const pageTitleMap: Record<string, string> = {
    dashboard: 'Dashboard',
    'notes-input': 'Create Quiz — Notes & PDF',
    'quiz-settings': 'Create Quiz — Quiz Settings',
    'my-notes': 'My Notes',
    'my-quizzes': 'My Quizzes',
    'quiz-history': 'Quiz History',
    bookmarks: 'Bookmarked Questions',
    profile: 'Profile',
    settings: 'Settings',
  };

  return (
    <AppShell
      activeView={view}
      account={account}
      pageTitle={pageTitleMap[view] ?? 'Dashboard'}
      onNavigate={setView}
      onCreateQuiz={handleStartCreateQuiz}
      onLogout={handleLogout}
    >
      {view === 'dashboard' && (
        <DashboardPage
          studentName={account.fullName}
          history={history}
          savedQuizzes={savedQuizzes}
          savedNotesCount={savedNotes.length}
          onCreateQuiz={handleStartCreateQuiz}
          onViewNotes={() => setView('my-notes')}
          onViewResults={(attempt) => {
            setCurrentAttempt(attempt);
            setView('quiz-results');
          }}
        />
      )}

      {view === 'notes-input' && (
        <NotesInputPage
          initialSubject={draftSubject}
          initialStudyNotes={draftStudyNotes}
          initialPdfText={draftPdfText}
          initialPdfPageCount={draftPdfPageCount}
          initialFileName={draftFileName}
          onContinue={handleNotesContinue}
        />
      )}

      {view === 'quiz-settings' && (
        <QuizSettingsPage
          subject={draftSubject}
          notesCharCount={draftNotes.length}
          hasStudyNotes={draftStudyNotes.trim().length > 0}
          hasPdfSource={draftPdfText.trim().length > 0}
          pdfFileName={draftFileName}
          pdfPageCount={draftPdfPageCount}
          initialDraft={{
            questionCount: '',
            difficulty: '',
            questionType: '',
            enableExplanations: preferences.defaultExplanationsEnabled,
            enableTimer: preferences.defaultTimerEnabled,
            timeLimitMinutes: '',
          }}
          onBack={() => setView('notes-input')}
          onGenerateQuiz={handleGenerateQuiz}
        />
      )}

      {view === 'my-notes' && (
        <MyNotesPage
          notes={savedNotes}
          onCreateQuizFromNote={(note) => {
            setDraftSubject(note.subject);
            setDraftStudyNotes(note.studyNotes ?? (note.pdfText ? '' : note.content));
            setDraftPdfText(note.pdfText ?? '');
            setDraftPdfPageCount(note.pdfPageCount);
            setDraftFileName(note.fileName);
            setDraftNotes(note.content);
            setView('quiz-settings');
          }}
          onDeleteNote={(id) => setSavedNotes(storageService.deleteNote(account.id, id))}
          onAddNewNote={handleStartCreateQuiz}
        />
      )}

      {view === 'my-quizzes' && (
        <MyQuizzesPage
          quizzes={savedQuizzes}
          onStartQuiz={handleLaunchSavedQuiz}
          onDeleteQuiz={(id) => setSavedQuizzes(storageService.deleteQuiz(account.id, id))}
          onCreateQuiz={handleStartCreateQuiz}
        />
      )}

      {view === 'quiz-history' && (
        <QuizHistoryPage
          history={history}
          onViewResults={(attempt) => {
            setCurrentAttempt(attempt);
            setView('quiz-results');
          }}
          onRetakeAttempt={handleRetakeAttempt}
        />
      )}

      {view === 'bookmarks' && (
        <BookmarkedQuestionsPage
          bookmarks={bookmarks}
          onRemoveBookmark={(qId) =>
            setBookmarks(storageService.removeBookmark(account.id, qId))
          }
          onPracticeBookmarks={handlePracticeBookmarks}
        />
      )}

      {view === 'profile' && (
        <ProfilePage
          account={account}
          history={history}
          notesCount={savedNotes.length}
          quizzesCount={savedQuizzes.length}
          bookmarksCount={bookmarks.length}
          onUpdateProfile={(updates) => {
            const updated = storageService.updateAccountProfile(account.id, updates);
            if (updated) setAccount(updated);
          }}
          onOpenReports={() => setView('quiz-history')}
          onOpenSettings={() => setView('settings')}
          onViewAttemptResult={(attempt) => {
            setCurrentAttempt(attempt);
            setView('quiz-results');
          }}
          onLogout={handleLogout}
        />
      )}

      {view === 'settings' && (
        <SettingsPage
          preferences={preferences}
          onSavePreferences={(prefs) => {
            setPreferences(prefs);
            storageService.savePreferences(account.id, prefs);
          }}
          onClearAllData={() => {
            storageService.clearUserData(account.id);
            setHistory([]);
            setSavedNotes([]);
            setSavedQuizzes([]);
            setBookmarks([]);
            setPreferences({ defaultExplanationsEnabled: false, defaultTimerEnabled: false });
          }}
        />
      )}
    </AppShell>
  );
}
