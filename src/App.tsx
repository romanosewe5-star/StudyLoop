import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { BreakGamesView } from './components/BreakGamesView';
import { CheatSheetPrintView } from './components/CheatSheetPrintView';
import { StudyChatView } from './components/StudyChatView';
import { StudyFriendsView } from './components/StudyFriendsView';
import { StudyInboxSidebar } from './components/StudyInboxSidebar';
import { UpdatesView } from './components/UpdatesView';
import type {
  ActiveTriviaQuestion,
  BreakState,
  ChatActionMode,
  ChatMessage,
  Flashcard,
  InboxTab,
  QuizChallengePayload,
  QuizQuestion,
  StudyFriend,
  StudyStats,
  StudyThread,
  ThemeMode,
  UpdatesSubTab,
  UserProfile,
} from './types/study';
import {
  formatTimeStamp,
  PINNED_AI_THREAD_ID,
  STARTER_MESSAGES,
  storage,
} from './utils/storage';
import {
  awardTriviaPoints,
  BREAK_DURATION_SECONDS,
  buildOfflineTriviaQuestion,
  canUnlockBreakGames,
  createStudyGroupMembers,
  decodeQuizChallenge,
  extractBase64FromDataUrl,
  extractChallengeTokenFromLocation,
  getBreakSecondsRemaining,
  getLocalDateKey,
  isBreakExpired,
  parseGeneratedStudyPayload,
  parseTriviaAnswerInput,
  sortGroupLeaderboard,
  updateStudyStreak,
} from './utils/studyLogic';
import { useOnlineStatus } from './utils/useOnlineStatus';
import { usePWAInstall } from './utils/usePWAInstall';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeAvatarInitials(title: string): string {
  const letters = title
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('');
  return letters || 'ST';
}

function readInitialChallengeFromWindow(): QuizChallengePayload | null {
  if (typeof window === 'undefined') return null;
  const token = extractChallengeTokenFromLocation(
    window.location.search,
    window.location.hash,
  );
  return token ? decodeQuizChallenge(token) : null;
}

export default function App() {
  const isOnline = useOnlineStatus();
  const pwa = usePWAInstall();

  const initialChallengeRef = useRef<QuizChallengePayload | null | undefined>(undefined);
  if (initialChallengeRef.current === undefined) {
    initialChallengeRef.current = readInitialChallengeFromWindow();
  }
  const initialChallenge = initialChallengeRef.current;

  const [theme, setTheme] = useState<ThemeMode>(() => storage.getTheme());
  const [activeTab, setActiveTab] = useState<InboxTab>(() =>
    initialChallenge ? 'updates' : 'chats',
  );
  const [updatesSubTab, setUpdatesSubTab] = useState<UpdatesSubTab>(() =>
    initialChallenge ? 'quiz' : 'flashcards',
  );
  const [activeThreadId, setActiveThreadId] = useState<string>(PINNED_AI_THREAD_ID);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  const [incomingChallenge, setIncomingChallenge] = useState<QuizChallengePayload | null>(
    initialChallenge,
  );

  const [aiMessages, setAiMessages] = useState<ChatMessage[]>(() => storage.getMessages());
  const [extraThreads, setExtraThreads] = useState<StudyThread[]>(() =>
    storage.getExtraThreads(),
  );
  const [aiUnreadCount, setAiUnreadCount] = useState(0);

  const [flashcards, setFlashcards] = useState<Flashcard[]>(() => storage.getFlashcards());
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>(() =>
    initialChallenge ? initialChallenge.questions : storage.getQuizQuestions(),
  );
  const [stats, setStats] = useState<StudyStats>(() => storage.getStats());
  const [breakState, setBreakState] = useState<BreakState>(() => storage.getBreakState());
  const [profile, setProfile] = useState<UserProfile>(() => storage.getProfile());
  const [friends, setFriends] = useState<StudyFriend[]>(() => storage.getFriends());
  const [muted, setMuted] = useState<boolean>(() => storage.getMuted());

  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [pendingCameraFile, setPendingCameraFile] = useState<File | null>(null);
  const [breakSecondsLeft, setBreakSecondsLeft] = useState<number>(() =>
    getBreakSecondsRemaining(storage.getBreakState(), Date.now()),
  );

  useEffect(() => {
    const handleHashOrQueryChallenge = () => {
      const parsed = readInitialChallengeFromWindow();
      if (parsed) {
        setIncomingChallenge(parsed);
        setQuizQuestions(parsed.questions);
        setActiveTab('updates');
        setUpdatesSubTab('quiz');
        setMobileChatOpen(false);
      }
    };
    window.addEventListener('hashchange', handleHashOrQueryChallenge);
    return () => window.removeEventListener('hashchange', handleHashOrQueryChallenge);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    storage.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    storage.setMessages(aiMessages);
  }, [aiMessages]);

  useEffect(() => {
    storage.setExtraThreads(extraThreads);
  }, [extraThreads]);

  useEffect(() => {
    storage.setFlashcards(flashcards);
  }, [flashcards]);

  useEffect(() => {
    storage.setQuizQuestions(quizQuestions);
  }, [quizQuestions]);

  useEffect(() => {
    storage.setStats(stats);
  }, [stats]);

  useEffect(() => {
    storage.setBreakState(breakState);
  }, [breakState]);

  useEffect(() => {
    storage.setProfile(profile);
  }, [profile]);

  useEffect(() => {
    storage.setFriends(friends);
  }, [friends]);

  useEffect(() => {
    storage.setMuted(muted);
  }, [muted]);

  const allThreads: StudyThread[] = useMemo(() => {
    const pinnedThread: StudyThread = {
      id: PINNED_AI_THREAD_ID,
      title: 'StudyLoop AI',
      subtitle: 'Academic tutor, notes, page photos & quizzes',
      avatarText: 'AI',
      pinned: true,
      unreadCount: aiUnreadCount,
      messages: aiMessages,
    };
    return [pinnedThread, ...extraThreads];
  }, [aiMessages, aiUnreadCount, extraThreads]);

  const activeThread = useMemo(() => {
    return allThreads.find((t) => t.id === activeThreadId) ?? allThreads[0];
  }, [allThreads, activeThreadId]);

  const gamesUnlocked = breakState.unlocked || canUnlockBreakGames(stats);
  const breakTimerRunning = breakState.unlocked && breakState.startedAtMs !== null;

  const lockExpiredBreak = useCallback(() => {
    setBreakState({
      unlocked: false,
      startedAtMs: null,
      expiredNotified: true,
    });
    setStats((prev) => ({
      ...prev,
      quizzesCompleted: 0,
      flashcardsReviewed: 0,
    }));
    setBreakSecondsLeft(BREAK_DURATION_SECONDS);
    setActiveTab('chats');
    setActiveThreadId(PINNED_AI_THREAD_ID);
    setMobileChatOpen(true);
    setAiMessages((prev) => [
      ...prev,
      {
        id: makeId('break-end'),
        sender: 'ai',
        text: 'Your 10-minute study break has ended and Break Games are locked again. Ready for another study round? Paste notes or ask a question whenever you are ready!',
        timestamp: formatTimeStamp(),
        status: 'read',
      },
    ]);
  }, []);

  useEffect(() => {
    if (!breakTimerRunning) {
      setBreakSecondsLeft(BREAK_DURATION_SECONDS);
      return;
    }

    const syncTimer = () => {
      const now = Date.now();
      if (isBreakExpired(breakState, now)) {
        lockExpiredBreak();
        return;
      }
      setBreakSecondsLeft(getBreakSecondsRemaining(breakState, now));
    };

    syncTimer();
    const intervalId = window.setInterval(syncTimer, 1000);
    return () => window.clearInterval(intervalId);
  }, [breakTimerRunning, breakState, lockExpiredBreak]);

  const handleStartBreakTimerIfNeeded = useCallback(() => {
    if (!gamesUnlocked) return;
    setBreakState((prev) => {
      if (prev.unlocked && prev.startedAtMs !== null) {
        return prev;
      }
      return {
        unlocked: true,
        startedAtMs: Date.now(),
        expiredNotified: false,
      };
    });
  }, [gamesUnlocked]);

  function updateThreadMessages(
    targetThreadId: string,
    updater: (prev: ChatMessage[]) => ChatMessage[],
  ) {
    if (targetThreadId === PINNED_AI_THREAD_ID) {
      setAiMessages(updater);
      return;
    }
    setExtraThreads((prev) =>
      prev.map((t) =>
        t.id === targetThreadId
          ? { ...t, unreadCount: 0, messages: updater(t.messages) }
          : t,
      ),
    );
  }

  async function requestTriviaRoundForThread(targetThread: StudyThread) {
    const subject = targetThread.subject ?? targetThread.title;
    const nextRound = (targetThread.triviaRoundCount ?? 0) + 1;
    const priorQuestions = targetThread.messages
      .map((m) => m.triviaRound?.question)
      .filter((q): q is string => Boolean(q));
    const sorted = sortGroupLeaderboard(targetThread.members ?? []);
    const leaderboardSummary = sorted.map((m) => `${m.name}: ${m.points} pts`).join(', ');

    setChatError(null);

    if (!isOnline) {
      const offlineTrivia = buildOfflineTriviaQuestion(
        subject,
        quizQuestions,
        flashcards,
        nextRound,
      );
      const triviaMsg: ChatMessage = {
        id: makeId('trivia'),
        sender: 'ai',
        senderName: 'StudyLoop Quizmaster',
        text: `Offline Trivia Round ${nextRound} (${subject}) — pulled from saved study material:`,
        timestamp: formatTimeStamp(),
        status: 'read',
        triviaRound: offlineTrivia,
      };
      setExtraThreads((prev) =>
        prev.map((t) =>
          t.id === targetThread.id
            ? {
                ...t,
                activeTrivia: offlineTrivia,
                triviaRoundCount: nextRound,
                messages: [...t.messages, triviaMsg],
              }
            : t,
        ),
      );
      return;
    }

    setChatLoading(true);
    try {
      const res = await fetch('/api/study/trivia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          roundNumber: nextRound,
          previousQuestions: priorQuestions,
          leaderboardSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not load next AI Quizmaster trivia round.');
      }

      const trivia: ActiveTriviaQuestion = {
        id: makeId('trivia-q'),
        roundNumber: nextRound,
        subject,
        question: data.question,
        options: Array.isArray(data.options) ? data.options : [],
        correctIndex: typeof data.correctIndex === 'number' ? data.correctIndex : 0,
        explanation: data.explanation || 'Great study practice!',
        pointsValue: typeof data.pointsValue === 'number' ? data.pointsValue : 10,
      };

      const triviaMsg: ChatMessage = {
        id: makeId('trivia'),
        sender: 'ai',
        senderName: 'StudyLoop Quizmaster',
        text: data.quizmasterIntro || `Round ${nextRound} — ${subject} rapid-fire!`,
        timestamp: formatTimeStamp(),
        status: 'read',
        triviaRound: trivia,
      };

      setExtraThreads((prev) =>
        prev.map((t) =>
          t.id === targetThread.id
            ? {
                ...t,
                activeTrivia: trivia,
                triviaRoundCount: nextRound,
                messages: [...t.messages, triviaMsg],
              }
            : t,
        ),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not fetch trivia question.';
      setChatError(msg);
    } finally {
      setChatLoading(false);
    }
  }

  function handleAnswerTrivia(triviaId: string, optionIndex: number, responderId: string) {
    const targetThread = extraThreads.find((t) => t.id === activeThread.id);
    if (!targetThread || !targetThread.isGroup) return;

    const members = targetThread.members ?? [];
    const responder = members.find((m) => m.id === responderId) ?? members[0];
    if (!responder) return;

    const targetMsg = [...targetThread.messages]
      .reverse()
      .find((m) => m.triviaRound?.id === triviaId);
    const trivia = targetMsg?.triviaRound;
    if (!trivia || trivia.answeredBy !== undefined) return;

    const isCorrect = optionIndex === trivia.correctIndex;
    const updatedMembers = isCorrect
      ? awardTriviaPoints(members, responder.id, trivia.pointsValue)
      : members;
    const ranked = sortGroupLeaderboard(updatedMembers);
    const leader = ranked[0];

    const userAnswerMsg: ChatMessage = {
      id: makeId('grp-ans'),
      sender: 'user',
      senderName: responder.name,
      text: `${OPTION_LETTERS[optionIndex] ?? optionIndex + 1}: ${trivia.options[optionIndex] ?? ''}`,
      timestamp: formatTimeStamp(),
      status: 'read',
    };

    const resultText = isCorrect
      ? `Correct! +${trivia.pointsValue} pts to ${responder.name}! ${trivia.explanation}\n\nLeader: #1 ${leader.name} (${leader.points} pts).`
      : `Not quite, ${responder.name} — the answer was ${OPTION_LETTERS[trivia.correctIndex] ?? ''}: ${trivia.options[trivia.correctIndex] ?? ''}. ${trivia.explanation}`;

    const quizmasterReplyMsg: ChatMessage = {
      id: makeId('grp-qm'),
      sender: 'ai',
      senderName: 'StudyLoop Quizmaster',
      text: resultText,
      timestamp: formatTimeStamp(),
      status: 'read',
    };

    setExtraThreads((prev) =>
      prev.map((t) => {
        if (t.id !== targetThread.id) return t;
        const updatedMessages = t.messages.map((m) =>
          m.triviaRound?.id === triviaId
            ? {
                ...m,
                triviaRound: {
                  ...m.triviaRound,
                  answeredBy: responder.name,
                  selectedOptionIndex: optionIndex,
                  wasCorrect: isCorrect,
                },
              }
            : m,
        );
        return {
          ...t,
          members: updatedMembers,
          activeTrivia: null,
          messages: [...updatedMessages, userAnswerMsg, quizmasterReplyMsg],
        };
      }),
    );

    setStats((prev) => updateStudyStreak(prev, getLocalDateKey()));
  }

  async function handleSendMessage(
    text: string,
    mode: ChatActionMode,
    imageDataUrl?: string,
    groupResponderId?: string,
  ) {
    const targetThread = activeThread;

    if (targetThread.isGroup && targetThread.activeTrivia && !imageDataUrl && mode === 'chat') {
      const parsedIdx = parseTriviaAnswerInput(text, targetThread.activeTrivia.options);
      if (parsedIdx !== null) {
        handleAnswerTrivia(
          targetThread.activeTrivia.id,
          parsedIdx,
          groupResponderId ?? 'member-you',
        );
        return;
      }
    }

    if (!isOnline) {
      setChatError(
        'You are offline — saved chats, flashcards, cheat sheets, and break games remain available. Reconnect to send new AI questions.',
      );
      return;
    }

    const targetThreadId = targetThread.id;
    const currentMessages = targetThread.messages;
    const responderName = targetThread.isGroup
      ? targetThread.members?.find((m) => m.id === groupResponderId)?.name ||
        profile.displayName.trim() ||
        'You'
      : undefined;

    const userMsg: ChatMessage = {
      id: makeId('user'),
      sender: 'user',
      senderName: responderName,
      text,
      timestamp: formatTimeStamp(),
      status: 'sent',
      mode,
      imageDataUrl,
    };

    const nextMessages = [...currentMessages, userMsg];
    updateThreadMessages(targetThreadId, () => nextMessages);
    setChatError(null);
    setChatLoading(true);

    try {
      const historyPayload = nextMessages.slice(-8).map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('model' as const),
        text: m.text,
      }));

      const imageParts = imageDataUrl ? extractBase64FromDataUrl(imageDataUrl) : null;

      const res = await fetch('/api/study/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          mode,
          history: historyPayload.slice(0, -1),
          imageBase64: imageParts?.data,
          imageMimeType: imageParts?.mimeType,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not reach StudyLoop AI.');
      }

      const parsed = parseGeneratedStudyPayload(data);

      let addedFlashcardsCount = 0;
      if (parsed.flashcards.length > 0) {
        const newCards: Flashcard[] = parsed.flashcards.map((c) => ({
          id: makeId('fc'),
          front: c.front,
          back: c.back,
          topic: c.topic,
          status: 'new',
          createdAt: new Date().toISOString(),
        }));
        addedFlashcardsCount = newCards.length;
        setFlashcards((prev) => [...newCards, ...prev]);
      }

      let addedQuizCount = 0;
      if (parsed.quizQuestions.length > 0) {
        const newQuestions: QuizQuestion[] = parsed.quizQuestions.map((q) => ({
          id: makeId('quiz'),
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          topic: q.topic,
        }));
        addedQuizCount = newQuestions.length;
        setQuizQuestions(newQuestions);
      }

      const aiMsg: ChatMessage = {
        id: makeId('ai'),
        sender: 'ai',
        senderName: targetThread.isGroup ? 'StudyLoop Quizmaster' : undefined,
        text: parsed.reply,
        timestamp: formatTimeStamp(),
        status: 'read',
        showQuickReplies: true,
        generatedFlashcardsCount: addedFlashcardsCount,
        generatedQuizCount: addedQuizCount,
      };

      updateThreadMessages(targetThreadId, (prev) => [
        ...prev.map((m) => (m.id === userMsg.id ? { ...m, status: 'read' as const } : m)),
        aiMsg,
      ]);

      setStats((prev) => updateStudyStreak(prev, getLocalDateKey()));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      setChatError(msg);
    } finally {
      setChatLoading(false);
    }
  }

  function handleSelectThread(threadId: string) {
    setActiveThreadId(threadId);
    setActiveTab('chats');
    setMobileChatOpen(true);
    setChatError(null);
    if (threadId === PINNED_AI_THREAD_ID) {
      setAiUnreadCount(0);
    } else {
      setExtraThreads((prev) =>
        prev.map((t) => (t.id === threadId ? { ...t, unreadCount: 0 } : t)),
      );
    }
  }

  function handleCreateThread(title: string) {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const newThread: StudyThread = {
      id: makeId('thread'),
      title: cleanTitle,
      subtitle: `${cleanTitle} study chat`,
      avatarText: makeAvatarInitials(cleanTitle),
      unreadCount: 0,
      messages: [
        {
          id: makeId('welcome'),
          sender: 'ai',
          text: `${cleanTitle} study session started! Paste your notes, snap a textbook page photo, or ask a question about ${cleanTitle}.`,
          timestamp: formatTimeStamp(),
          status: 'read',
          showQuickReplies: true,
        },
      ],
    };
    setExtraThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setActiveTab('chats');
    setMobileChatOpen(true);
  }

  function handleCreateGroupThread(subject: string, selectedFriends: StudyFriend[]) {
    const cleanSubject = subject.trim() || 'General Study';
    const members = createStudyGroupMembers(profile, selectedFriends);
    const memberNames = members.map((m) => m.name).join(', ');
    const newThread: StudyThread = {
      id: makeId('group'),
      title: `${cleanSubject} Study Group`,
      subtitle: `${memberNames} · AI Quizmaster`,
      avatarText: makeAvatarInitials(cleanSubject),
      unreadCount: 0,
      isGroup: true,
      subject: cleanSubject,
      members,
      triviaRoundCount: 0,
      activeTrivia: null,
      messages: [
        {
          id: makeId('grp-welcome'),
          sender: 'ai',
          senderName: 'StudyLoop Quizmaster',
          text: `Welcome to the ${cleanSubject} Study Group (${memberNames})! Answer rapid-fire trivia questions below to earn points on the live leaderboard.`,
          timestamp: formatTimeStamp(),
          status: 'read',
        },
      ],
    };

    setExtraThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setActiveTab('chats');
    setMobileChatOpen(true);
    void requestTriviaRoundForThread(newThread);
  }

  function handleClearChat() {
    if (activeThread.id === PINNED_AI_THREAD_ID) {
      setAiMessages(STARTER_MESSAGES);
    } else if (activeThread.isGroup) {
      setExtraThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? {
                ...t,
                activeTrivia: null,
                triviaRoundCount: 0,
                members: (t.members ?? []).map((m) => ({ ...m, points: 0 })),
                messages: [
                  {
                    id: makeId('reset'),
                    sender: 'ai',
                    senderName: 'StudyLoop Quizmaster',
                    text: `${t.title} reset! Scores cleared to 0 pts. Tap "Next Trivia" to start a fresh round.`,
                    timestamp: formatTimeStamp(),
                    status: 'read',
                  },
                ],
              }
            : t,
        ),
      );
    } else {
      updateThreadMessages(activeThread.id, () => [
        {
          id: makeId('reset'),
          sender: 'ai',
          text: `${activeThread.title} chat cleared. Ask a new question or paste notes anytime!`,
          timestamp: formatTimeStamp(),
          status: 'read',
        },
      ]);
    }
    setChatError(null);
  }

  function handleDownloadCheatSheet() {
    window.print();
  }

  function handleDismissChallenge() {
    setIncomingChallenge(null);
    if (typeof window !== 'undefined' && window.location.hash.includes('challenge=')) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  }

  function handleMarkFlashcard(cardId: string, status: 'needs_review' | 'mastered') {
    setFlashcards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, status } : c)),
    );
    setStats((prev) => {
      const updated = updateStudyStreak(
        {
          ...prev,
          flashcardsReviewed: prev.flashcardsReviewed + 1,
        },
        getLocalDateKey(),
      );
      if (canUnlockBreakGames(updated)) {
        setBreakState((b) => (b.unlocked ? b : { ...b, unlocked: true }));
      }
      return updated;
    });
  }

  function handleAddFlashcard(front: string, back: string, topic: string) {
    const card: Flashcard = {
      id: makeId('fc'),
      front,
      back,
      topic,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    setFlashcards((prev) => [card, ...prev]);
  }

  function handleDeleteFlashcard(cardId: string) {
    setFlashcards((prev) => prev.filter((c) => c.id !== cardId));
  }

  function handleCompleteQuiz(_correct: number, total: number, percentage: number) {
    setStats((prev) => {
      const updated = updateStudyStreak(
        {
          ...prev,
          quizzesCompleted: prev.quizzesCompleted + 1,
          bestQuizScorePct: Math.max(prev.bestQuizScorePct, percentage),
          totalQuestionsAnswered: prev.totalQuestionsAnswered + total,
        },
        getLocalDateKey(),
      );
      if (canUnlockBreakGames(updated)) {
        setBreakState((b) => (b.unlocked ? b : { ...b, unlocked: true }));
      }
      return updated;
    });
  }

  const handleSaveMathBest = useCallback((score: number) => {
    setStats((prev) => ({
      ...prev,
      mathBestScore: Math.max(prev.mathBestScore, score),
    }));
  }, []);

  const handleSaveScrambleBest = useCallback((score: number) => {
    setStats((prev) => ({
      ...prev,
      scrambleBestScore: Math.max(prev.scrambleBestScore, score),
    }));
  }, []);

  const handleSaveReflexBest = useCallback((score: number) => {
    setStats((prev) => ({
      ...prev,
      reflexBestScore: Math.max(prev.reflexBestScore, score),
    }));
  }, []);

  const handleSaveMemoryBestMoves = useCallback((moves: number) => {
    setStats((prev) => ({
      ...prev,
      memoryBestMoves:
        prev.memoryBestMoves === null ? moves : Math.min(prev.memoryBestMoves, moves),
    }));
  }, []);

  const handleSaveSimonBestRound = useCallback((round: number) => {
    setStats((prev) => ({
      ...prev,
      simonBestRound: Math.max(prev.simonBestRound, round),
    }));
  }, []);

  function handleAddFriend(name: string, phoneNumber: string): StudyFriend {
    const friend: StudyFriend = {
      id: makeId('friend'),
      name,
      phoneNumber,
      addedAt: new Date().toISOString(),
    };
    setFriends((prev) => [friend, ...prev]);
    return friend;
  }

  function handleRemoveFriend(friendId: string) {
    setFriends((prev) => prev.filter((f) => f.id !== friendId));
  }

  const handleQuickCameraSnap = useCallback((file: File) => {
    setActiveThreadId(PINNED_AI_THREAD_ID);
    setActiveTab('chats');
    setMobileChatOpen(true);
    setPendingCameraFile(file);
  }, []);

  const consumePendingImage = useCallback(() => {
    setPendingCameraFile(null);
  }, []);

  function openUpdates(subTab: UpdatesSubTab) {
    setUpdatesSubTab(subTab);
    setActiveTab('updates');
    setMobileChatOpen(false);
  }

  function openGames() {
    setActiveTab('games');
    setMobileChatOpen(false);
  }

  function openContacts() {
    setActiveTab('contacts');
    setMobileChatOpen(false);
  }

  function openChatsHome() {
    setActiveTab('chats');
    setMobileChatOpen(true);
  }

  const updatesContent = (
    <UpdatesView
      subTab={updatesSubTab}
      onSelectSubTab={setUpdatesSubTab}
      cards={flashcards}
      reviewedCount={stats.flashcardsReviewed}
      questions={quizQuestions}
      bestScorePct={stats.bestQuizScorePct}
      muted={muted}
      profile={profile}
      friends={friends}
      streakDays={stats.streakDays}
      incomingChallenge={incomingChallenge}
      onDismissChallenge={handleDismissChallenge}
      onMarkCard={handleMarkFlashcard}
      onAddCard={handleAddFlashcard}
      onDeleteCard={handleDeleteFlashcard}
      onCompleteQuiz={handleCompleteQuiz}
      onGoToChat={openChatsHome}
      onGoToGames={openGames}
      onGoToContacts={openContacts}
      onDownloadCheatSheet={handleDownloadCheatSheet}
    />
  );

  const gamesContent = (
    <BreakGamesView
      unlocked={gamesUnlocked}
      stats={stats}
      breakSecondsLeft={breakSecondsLeft}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onStartBreakTimerIfNeeded={handleStartBreakTimerIfNeeded}
      onReturnToStudy={openChatsHome}
      onGoToQuiz={() => openUpdates('quiz')}
      onGoToFlashcards={() => openUpdates('flashcards')}
      onSaveMathBest={handleSaveMathBest}
      onSaveScrambleBest={handleSaveScrambleBest}
      onSaveMemoryBestMoves={handleSaveMemoryBestMoves}
      onSaveReflexBest={handleSaveReflexBest}
      onSaveSimonBestRound={handleSaveSimonBestRound}
    />
  );

  const contactsContent = (
    <StudyFriendsView
      profile={profile}
      friends={friends}
      stats={stats}
      onSaveProfile={setProfile}
      onAddFriend={handleAddFriend}
      onRemoveFriend={handleRemoveFriend}
    />
  );

  const showMainOnMobile = mobileChatOpen || activeTab !== 'chats';

  return (
    <>
      <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#eef2f6] text-[#1e293b] dark:bg-[#0f172a] dark:text-slate-100 print:hidden">
        {/* Clean WhatsApp-Style Offline Mode Banner */}
        {!isOnline ? (
          <div
            role="status"
            aria-live="polite"
            className="flex shrink-0 items-center justify-center gap-2 border-b border-amber-300 bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-950 dark:border-amber-700/60 dark:bg-amber-950 dark:text-amber-200"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Offline Mode — Saved Notes Available</span>
          </div>
        ) : null}

        {/* Edge-to-Edge WhatsApp Shell (Mobile Single-Screen / Desktop Split-Pane) */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden md:flex-row">
          <aside
            aria-label="StudyLoop Inbox"
            className={`min-h-0 flex-col border-r border-[#e2e8f0] dark:border-slate-800 md:flex md:h-full md:w-[360px] md:shrink-0 lg:w-[400px] ${
              mobileChatOpen
                ? 'hidden'
                : activeTab === 'chats'
                  ? 'flex h-full w-full'
                  : 'flex w-full shrink-0'
            }`}
          >
            <StudyInboxSidebar
              threads={allThreads}
              friends={friends}
              activeThreadId={activeThread.id}
              activeTab={activeTab}
              theme={theme}
              streakDays={stats.streakDays}
              breakActive={breakTimerRunning}
              breakSecondsLeft={breakSecondsLeft}
              canInstallPWA={!pwa.isInstalled && pwa.isInstallable}
              onInstallPWA={() => void pwa.install()}
              onSelectTab={(tab) => {
                setActiveTab(tab);
                setMobileChatOpen(false);
              }}
              onSelectThread={handleSelectThread}
              onCreateThread={handleCreateThread}
              onCreateGroupThread={handleCreateGroupThread}
              onAddFriend={handleAddFriend}
              onQuickCameraSnap={handleQuickCameraSnap}
              onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              onDownloadCheatSheet={handleDownloadCheatSheet}
            />
          </aside>

          <main
            className={`min-h-0 min-w-0 flex-1 flex-col md:flex md:h-full ${
              showMainOnMobile ? 'flex w-full' : 'hidden'
            }`}
          >
            {activeTab === 'updates' ? (
              updatesContent
            ) : activeTab === 'games' ? (
              gamesContent
            ) : activeTab === 'contacts' ? (
              contactsContent
            ) : (
              <StudyChatView
                activeThread={activeThread}
                profile={profile}
                isLoading={chatLoading}
                isOnline={isOnline}
                errorMessage={chatError}
                theme={theme}
                pendingImageFile={pendingCameraFile}
                onConsumePendingImage={consumePendingImage}
                onDismissError={() => setChatError(null)}
                onSendMessage={handleSendMessage}
                onAnswerTrivia={handleAnswerTrivia}
                onRequestNextTrivia={() => requestTriviaRoundForThread(activeThread)}
                onClearChat={handleClearChat}
                onOpenUpdates={openUpdates}
                onDownloadCheatSheet={handleDownloadCheatSheet}
                onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
                onBackToInbox={() => setMobileChatOpen(false)}
              />
            )}
          </main>
        </div>
      </div>

      <CheatSheetPrintView messages={activeThread.messages} flashcards={flashcards} />
    </>
  );
}
