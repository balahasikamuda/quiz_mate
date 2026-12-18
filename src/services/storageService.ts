import {
  AppPreferences,
  BookmarkedQuestion,
  QuizAttempt,
  SavedNote,
  SavedQuiz,
  StudentAccount,
} from '../types/quiz';

const KEYS = {
  ACCOUNTS: 'quizmate_accounts_v2',
  CURRENT_USER_ID: 'quizmate_current_user_v2',
  HISTORY_PREFIX: 'quizmate_history_v2_',
  NOTES_PREFIX: 'quizmate_notes_v2_',
  QUIZZES_PREFIX: 'quizmate_quizzes_v2_',
  BOOKMARKS_PREFIX: 'quizmate_bookmarks_v2_',
  PREFS_PREFIX: 'quizmate_prefs_v2_',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues
  }
}

export const storageService = {
  loadAccounts(): StudentAccount[] {
    return safeRead<StudentAccount[]>(KEYS.ACCOUNTS, []);
  },

  registerAccount(input: { fullName: string; email: string; password: string }): {
    account?: StudentAccount;
    error?: string;
  } {
    const accounts = this.loadAccounts();
    const normalizedEmail = input.email.trim().toLowerCase();
    if (accounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
      return { error: 'An account with this email address already exists.' };
    }
    const account: StudentAccount = {
      id: `user-${Date.now()}`,
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      password: input.password,
      createdAt: new Date().toISOString(),
    };
    safeWrite(KEYS.ACCOUNTS, [...accounts, account]);
    safeWrite(KEYS.CURRENT_USER_ID, account.id);
    return { account };
  },

  loginAccount(email: string, password: string): {
    account?: StudentAccount;
    error?: string;
  } {
    const accounts = this.loadAccounts();
    const match = accounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
    );
    if (!match) {
      return { error: 'Invalid email address or password. Please register first if you are a new student.' };
    }
    safeWrite(KEYS.CURRENT_USER_ID, match.id);
    return { account: match };
  },

  loadCurrentAccount(): StudentAccount | null {
    const userId = safeRead<string | null>(KEYS.CURRENT_USER_ID, null);
    if (!userId) return null;
    const accounts = this.loadAccounts();
    return accounts.find((a) => a.id === userId) ?? null;
  },

  updateAccountProfile(userId: string, updates: { fullName: string; email: string }): StudentAccount | null {
    const accounts = this.loadAccounts();
    let updatedAccount: StudentAccount | null = null;
    const next = accounts.map((acc) => {
      if (acc.id !== userId) return acc;
      updatedAccount = {
        ...acc,
        fullName: updates.fullName.trim(),
        email: updates.email.trim(),
      };
      return updatedAccount;
    });
    safeWrite(KEYS.ACCOUNTS, next);
    return updatedAccount;
  },

  logout(): void {
    try {
      localStorage.removeItem(KEYS.CURRENT_USER_ID);
    } catch {
      // Ignore
    }
  },

  loadHistory(userId: string): QuizAttempt[] {
    return safeRead<QuizAttempt[]>(`${KEYS.HISTORY_PREFIX}${userId}`, []);
  },

  saveAttempt(userId: string, attempt: QuizAttempt): QuizAttempt[] {
    const existing = this.loadHistory(userId);
    const updated = [attempt, ...existing.filter((item) => item.id !== attempt.id)];
    safeWrite(`${KEYS.HISTORY_PREFIX}${userId}`, updated);
    return updated;
  },

  loadNotes(userId: string): SavedNote[] {
    return safeRead<SavedNote[]>(`${KEYS.NOTES_PREFIX}${userId}`, []);
  },

  saveNote(userId: string, note: SavedNote): SavedNote[] {
    const existing = this.loadNotes(userId);
    const updated = [note, ...existing.filter((n) => n.id !== note.id)];
    safeWrite(`${KEYS.NOTES_PREFIX}${userId}`, updated);
    return updated;
  },

  deleteNote(userId: string, noteId: string): SavedNote[] {
    const existing = this.loadNotes(userId);
    const updated = existing.filter((n) => n.id !== noteId);
    safeWrite(`${KEYS.NOTES_PREFIX}${userId}`, updated);
    return updated;
  },

  loadQuizzes(userId: string): SavedQuiz[] {
    return safeRead<SavedQuiz[]>(`${KEYS.QUIZZES_PREFIX}${userId}`, []);
  },

  saveQuiz(userId: string, quiz: SavedQuiz): SavedQuiz[] {
    const existing = this.loadQuizzes(userId);
    const updated = [quiz, ...existing.filter((q) => q.id !== quiz.id)];
    safeWrite(`${KEYS.QUIZZES_PREFIX}${userId}`, updated);
    return updated;
  },

  deleteQuiz(userId: string, quizId: string): SavedQuiz[] {
    const existing = this.loadQuizzes(userId);
    const updated = existing.filter((q) => q.id !== quizId);
    safeWrite(`${KEYS.QUIZZES_PREFIX}${userId}`, updated);
    return updated;
  },

  loadBookmarks(userId: string): BookmarkedQuestion[] {
    return safeRead<BookmarkedQuestion[]>(`${KEYS.BOOKMARKS_PREFIX}${userId}`, []);
  },

  toggleBookmark(userId: string, item: BookmarkedQuestion): BookmarkedQuestion[] {
    const existing = this.loadBookmarks(userId);
    const exists = existing.some((b) => b.question.id === item.question.id);
    const updated = exists
      ? existing.filter((b) => b.question.id !== item.question.id)
      : [item, ...existing];
    safeWrite(`${KEYS.BOOKMARKS_PREFIX}${userId}`, updated);
    return updated;
  },

  removeBookmark(userId: string, questionId: string): BookmarkedQuestion[] {
    const existing = this.loadBookmarks(userId);
    const updated = existing.filter((b) => b.question.id !== questionId);
    safeWrite(`${KEYS.BOOKMARKS_PREFIX}${userId}`, updated);
    return updated;
  },

  loadPreferences(userId: string): AppPreferences {
    return safeRead<AppPreferences>(`${KEYS.PREFS_PREFIX}${userId}`, {
      defaultExplanationsEnabled: false,
      defaultTimerEnabled: false,
    });
  },

  savePreferences(userId: string, prefs: AppPreferences): void {
    safeWrite(`${KEYS.PREFS_PREFIX}${userId}`, prefs);
  },

  clearUserData(userId: string): void {
    try {
      localStorage.removeItem(`${KEYS.HISTORY_PREFIX}${userId}`);
      localStorage.removeItem(`${KEYS.NOTES_PREFIX}${userId}`);
      localStorage.removeItem(`${KEYS.QUIZZES_PREFIX}${userId}`);
      localStorage.removeItem(`${KEYS.BOOKMARKS_PREFIX}${userId}`);
      localStorage.removeItem(`${KEYS.PREFS_PREFIX}${userId}`);
    } catch {
      // Ignore
    }
  },
};
