import type {
  BreakState,
  ChatMessage,
  Flashcard,
  QuizQuestion,
  StudyFriend,
  StudyStats,
  StudyThread,
  ThemeMode,
  UserProfile,
} from '../types/study';

const KEYS = {
  theme: 'studyloop_theme',
  messages: 'studyloop_messages',
  threads: 'studyloop_threads',
  flashcards: 'studyloop_flashcards',
  quiz: 'studyloop_quiz',
  stats: 'studyloop_stats',
  breakState: 'studyloop_break_state',
  profile: 'studyloop_profile',
  friends: 'studyloop_friends',
  muted: 'studyloop_muted',
} as const;

export function formatTimeStamp(date: Date = new Date()): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const PINNED_AI_THREAD_ID = 'studyloop-ai';

export const STARTER_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome-1',
    sender: 'ai',
    text: "Welcome to StudyLoop! Paste your class notes, snap a photo of a textbook page, or ask any academic question below.\n\nTap the quick-action chip icon inside the input bar to Summarize Notes, Make Flashcards, or Quiz Me — and unlock a 10-minute Break Game session after completing 1 quiz or reviewing 5 flashcards.",
    timestamp: formatTimeStamp(),
    status: 'read',
  },
];

export const STARTER_SUBJECT_THREADS: StudyThread[] = [
  {
    id: 'topic-biology',
    title: 'Biology — Cell & Plant Notes',
    subtitle: 'Photosynthesis, ATP & Mitosis prep',
    avatarText: 'BI',
    unreadCount: 2,
    messages: [
      {
        id: 'bio-welcome',
        sender: 'ai',
        text: 'Biology Study Room ready! Ask about cellular respiration, photosynthesis, mitosis, or paste your lab notes to generate flashcards and practice quizzes.',
        timestamp: '10:30 AM',
        status: 'read',
        showQuickReplies: true,
      },
    ],
  },
  {
    id: 'topic-physics',
    title: 'Physics — Forces & Motion',
    subtitle: 'Newton’s Laws, momentum & kinematics',
    avatarText: 'PH',
    unreadCount: 0,
    messages: [
      {
        id: 'phys-welcome',
        sender: 'ai',
        text: 'Physics Study Room ready! Upload a diagram photo or ask about F = m·a, energy conservation, or kinematics formulas.',
        timestamp: 'Yesterday',
        status: 'read',
        showQuickReplies: true,
      },
    ],
  },
];

export const STARTER_FLASHCARDS: Flashcard[] = [
  {
    id: 'starter-fc-1',
    front: 'What is Active Recall?',
    back: 'A study technique where you actively stimulate memory during learning by testing yourself rather than passively re-reading notes.',
    topic: 'Study Science',
    status: 'new',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'starter-fc-2',
    front: 'What does the Mitochondria do in a eukaryotic cell?',
    back: 'Generates most of the cell’s chemical energy in the form of adenosine triphosphate (ATP) through cellular respiration.',
    topic: 'Cell Biology',
    status: 'new',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'starter-fc-3',
    front: 'State Newton’s Second Law of Motion.',
    back: 'Force equals mass times acceleration (F = m × a): the acceleration of an object depends directly on net force and inversely on mass.',
    topic: 'Physics',
    status: 'new',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'starter-fc-4',
    front: 'What is Spaced Repetition?',
    back: 'Reviewing information at gradually increasing intervals over time to combat the forgetting curve and build long-term retention.',
    topic: 'Study Science',
    status: 'new',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'starter-fc-5',
    front: 'What is the main difference between Mitosis and Meiosis?',
    back: 'Mitosis produces two genetically identical diploid cells for growth/repair; meiosis produces four genetically unique haploid gametes.',
    topic: 'Cell Biology',
    status: 'new',
    createdAt: new Date().toISOString(),
  },
];

export const STARTER_QUIZ: QuizQuestion[] = [
  {
    id: 'starter-q-1',
    question: 'Which study strategy has the strongest evidence for long-term exam retention?',
    options: [
      'Highlighting every sentence in a textbook',
      'Active recall combined with spaced repetition',
      'Re-reading class notes three times the night before',
      'Listening to music while copying slides word-for-word',
    ],
    correctIndex: 1,
    explanation: 'Active recall forces memory retrieval, and spacing reviews over time strengthens neural pathways.',
    topic: 'Study Science',
  },
  {
    id: 'starter-q-2',
    question: 'Which molecule serves as the primary energy currency inside cells?',
    options: ['DNA', 'Glucose', 'ATP (Adenosine triphosphate)', 'Hemoglobin'],
    correctIndex: 2,
    explanation: 'Cells break down glucose to produce ATP, which directly powers cellular work.',
    topic: 'Cell Biology',
  },
  {
    id: 'starter-q-3',
    question: 'If net force on an object doubles while its mass stays constant, what happens to its acceleration?',
    options: [
      'It stays the same',
      'It doubles',
      'It is cut in half',
      'It drops to zero',
    ],
    correctIndex: 1,
    explanation: 'By Newton’s Second Law (F = m·a), acceleration is directly proportional to net force when mass is constant.',
    topic: 'Physics',
  },
];

export const DEFAULT_STATS: StudyStats = {
  streakDays: 0,
  lastStudyDate: null,
  quizzesCompleted: 0,
  flashcardsReviewed: 0,
  bestQuizScorePct: 0,
  totalQuestionsAnswered: 0,
  mathBestScore: 0,
  scrambleBestScore: 0,
  reflexBestScore: 0,
  memoryBestMoves: null,
  simonBestRound: 0,
};

export const DEFAULT_BREAK_STATE: BreakState = {
  unlocked: false,
  startedAtMs: null,
  expiredNotified: false,
};

export const DEFAULT_PROFILE: UserProfile = {
  displayName: '',
  phoneNumber: '',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors silently
  }
}

export const storage = {
  getTheme(): ThemeMode {
    try {
      const saved = localStorage.getItem(KEYS.theme);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  },
  setTheme(theme: ThemeMode): void {
    try {
      localStorage.setItem(KEYS.theme, theme);
    } catch {
      // Ignore
    }
  },
  getMessages(): ChatMessage[] {
    const saved = readJson<ChatMessage[]>(KEYS.messages, []);
    return saved.length > 0 ? saved : STARTER_MESSAGES;
  },
  setMessages(messages: ChatMessage[]): void {
    writeJson(KEYS.messages, messages);
  },
  getExtraThreads(): StudyThread[] {
    const saved = readJson<StudyThread[] | null>(KEYS.threads, null);
    return saved && saved.length > 0 ? saved : STARTER_SUBJECT_THREADS;
  },
  setExtraThreads(threads: StudyThread[]): void {
    writeJson(KEYS.threads, threads);
  },
  getFlashcards(): Flashcard[] {
    return readJson<Flashcard[]>(KEYS.flashcards, STARTER_FLASHCARDS);
  },
  setFlashcards(cards: Flashcard[]): void {
    writeJson(KEYS.flashcards, cards);
  },
  getQuizQuestions(): QuizQuestion[] {
    return readJson<QuizQuestion[]>(KEYS.quiz, STARTER_QUIZ);
  },
  setQuizQuestions(questions: QuizQuestion[]): void {
    writeJson(KEYS.quiz, questions);
  },
  getStats(): StudyStats {
    return { ...DEFAULT_STATS, ...readJson<Partial<StudyStats>>(KEYS.stats, {}) };
  },
  setStats(stats: StudyStats): void {
    writeJson(KEYS.stats, stats);
  },
  getBreakState(): BreakState {
    return { ...DEFAULT_BREAK_STATE, ...readJson<Partial<BreakState>>(KEYS.breakState, {}) };
  },
  setBreakState(state: BreakState): void {
    writeJson(KEYS.breakState, state);
  },
  getProfile(): UserProfile {
    return { ...DEFAULT_PROFILE, ...readJson<Partial<UserProfile>>(KEYS.profile, {}) };
  },
  setProfile(profile: UserProfile): void {
    writeJson(KEYS.profile, profile);
  },
  getFriends(): StudyFriend[] {
    return readJson<StudyFriend[]>(KEYS.friends, []);
  },
  setFriends(friends: StudyFriend[]): void {
    writeJson(KEYS.friends, friends);
  },
  getMuted(): boolean {
    try {
      return localStorage.getItem(KEYS.muted) === 'true';
    } catch {
      return false;
    }
  },
  setMuted(muted: boolean): void {
    try {
      localStorage.setItem(KEYS.muted, String(muted));
    } catch {
      // Ignore
    }
  },
};
