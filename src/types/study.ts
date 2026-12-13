export type AppTab = 'chat' | 'flashcards' | 'quiz' | 'games' | 'friends';

export type InboxTab = 'chats' | 'updates' | 'games' | 'contacts';

export type UpdatesSubTab = 'flashcards' | 'quiz';

export type ThemeMode = 'dark' | 'light';

export type ChatActionMode =
  | 'chat'
  | 'summarize'
  | 'flashcards'
  | 'quiz'
  | 'explain_simple'
  | 'exam_mode';

export interface GroupMemberScore {
  id: string;
  name: string;
  phoneNumber?: string;
  isUser?: boolean;
  points: number;
}

export interface ActiveTriviaQuestion {
  id: string;
  roundNumber: number;
  subject: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  pointsValue: number;
  answeredBy?: string;
  selectedOptionIndex?: number;
  wasCorrect?: boolean;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  senderName?: string;
  text: string;
  timestamp: string;
  status?: 'sent' | 'read';
  mode?: ChatActionMode;
  imageDataUrl?: string;
  showQuickReplies?: boolean;
  generatedFlashcardsCount?: number;
  generatedQuizCount?: number;
  triviaRound?: ActiveTriviaQuestion;
}

export interface StudyThread {
  id: string;
  title: string;
  subtitle: string;
  avatarText: string;
  pinned?: boolean;
  unreadCount: number;
  messages: ChatMessage[];
  isGroup?: boolean;
  subject?: string;
  members?: GroupMemberScore[];
  activeTrivia?: ActiveTriviaQuestion | null;
  triviaRoundCount?: number;
}

export type FlashcardStatus = 'new' | 'needs_review' | 'mastered';

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  topic: string;
  status: FlashcardStatus;
  createdAt: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

export interface QuizChallengePayload {
  challengerName: string;
  challengerCorrect: number;
  challengerTotal: number;
  challengerPercentage: number;
  topic: string;
  questions: QuizQuestion[];
}

export interface StudyStats {
  streakDays: number;
  lastStudyDate: string | null;
  quizzesCompleted: number;
  flashcardsReviewed: number;
  bestQuizScorePct: number;
  totalQuestionsAnswered: number;
  mathBestScore: number;
  scrambleBestScore: number;
  reflexBestScore: number;
  memoryBestMoves: number | null;
  simonBestRound: number;
}

export interface BreakState {
  unlocked: boolean;
  startedAtMs: number | null;
  expiredNotified: boolean;
}

export interface UserProfile {
  displayName: string;
  phoneNumber: string;
}

export interface StudyFriend {
  id: string;
  name: string;
  phoneNumber: string;
  addedAt: string;
}

export interface GeneratedStudyResponse {
  reply: string;
  flashcards: Array<{
    front: string;
    back: string;
    topic: string;
  }>;
  quizQuestions: Array<{
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    topic: string;
  }>;
}
