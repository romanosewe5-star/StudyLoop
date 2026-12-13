import LZString from 'lz-string';
import type {
  ActiveTriviaQuestion,
  BreakState,
  ChatMessage,
  Flashcard,
  GeneratedStudyResponse,
  GroupMemberScore,
  QuizChallengePayload,
  QuizQuestion,
  StudyFriend,
  StudyStats,
  UserProfile,
} from '../types/study';

export const BREAK_DURATION_SECONDS = 600;
export const FLASHCARD_UNLOCK_THRESHOLD = 5;
export const QUIZ_UNLOCK_THRESHOLD = 1;

export interface MemoryCard {
  id: string;
  pairId: string;
  symbol: string;
  label: string;
  flipped: boolean;
  matched: boolean;
}

const STUDY_MEMORY_SYMBOLS: Array<{ pairId: string; symbol: string; label: string }> = [
  { pairId: 'atom', symbol: '⚛️', label: 'Physics Atom' },
  { pairId: 'dna', symbol: '🧬', label: 'Biology DNA' },
  { pairId: 'microscope', symbol: '🔬', label: 'Lab Microscope' },
  { pairId: 'books', symbol: '📚', label: 'Textbooks' },
  { pairId: 'abacus', symbol: '🧮', label: 'Math Abacus' },
  { pairId: 'globe', symbol: '🌍', label: 'Geography Globe' },
  { pairId: 'bulb', symbol: '💡', label: 'Bright Idea' },
  { pairId: 'telescope', symbol: '🔭', label: 'Astronomy' },
  { pairId: 'testtube', symbol: '🧪', label: 'Chemistry' },
  { pairId: 'ruler', symbol: '📐', label: 'Geometry' },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function updateStudyStreak(stats: StudyStats, todayKey: string): StudyStats {
  if (stats.lastStudyDate === todayKey) {
    return {
      ...stats,
      streakDays: Math.max(1, stats.streakDays),
    };
  }

  const yesterdayKey = getPreviousDateKey(todayKey);
  const nextStreak = stats.lastStudyDate === yesterdayKey ? stats.streakDays + 1 : 1;

  return {
    ...stats,
    streakDays: nextStreak,
    lastStudyDate: todayKey,
  };
}

export function canUnlockBreakGames(
  stats: Pick<StudyStats, 'quizzesCompleted' | 'flashcardsReviewed'>,
): boolean {
  return (
    stats.quizzesCompleted >= QUIZ_UNLOCK_THRESHOLD ||
    stats.flashcardsReviewed >= FLASHCARD_UNLOCK_THRESHOLD
  );
}

export function getBreakSecondsRemaining(breakState: BreakState, nowMs: number): number {
  if (!breakState.unlocked || breakState.startedAtMs === null) {
    return BREAK_DURATION_SECONDS;
  }
  const elapsedSeconds = Math.floor((nowMs - breakState.startedAtMs) / 1000);
  return Math.max(0, BREAK_DURATION_SECONDS - elapsedSeconds);
}

export function isBreakExpired(breakState: BreakState, nowMs: number): boolean {
  if (!breakState.unlocked || breakState.startedAtMs === null) {
    return false;
  }
  return getBreakSecondsRemaining(breakState, nowMs) <= 0;
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function sanitizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

export function isValidPhoneNumber(phone: string): boolean {
  const digits = sanitizePhoneDigits(phone);
  return digits.length >= 7 && digits.length <= 15;
}

export function buildWhatsAppInviteUrl(
  friendPhone: string,
  profile: UserProfile,
  streakDays: number,
  bestQuizPct: number,
  appUrl: string,
): string {
  const digits = sanitizePhoneDigits(friendPhone);
  const challengerName = profile.displayName.trim() || 'Your study partner';
  const streakPart =
    streakDays > 0
      ? `I'm on a ${streakDays}-day study streak`
      : `I just started a new study session`;
  const scorePart = bestQuizPct > 0 ? ` with a ${bestQuizPct}% top quiz score` : '';
  const contactPart = profile.phoneNumber.trim()
    ? ` (from ${profile.phoneNumber.trim()})`
    : '';

  const text = `Hey! ${challengerName}${contactPart} invited you to StudyLoop. ${streakPart}${scorePart} — think you can beat it? Join me and quiz yourself here: ${appUrl}`;

  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function parseGeneratedStudyPayload(raw: unknown): GeneratedStudyResponse {
  let obj: Record<string, unknown> = {};

  if (typeof raw === 'string') {
    const cleaned = raw
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    try {
      const parsed = JSON.parse(cleaned);
      if (parsed && typeof parsed === 'object') {
        obj = parsed as Record<string, unknown>;
      }
    } catch {
      return {
        reply: raw,
        flashcards: [],
        quizQuestions: [],
      };
    }
  } else if (raw && typeof raw === 'object') {
    obj = raw as Record<string, unknown>;
  }

  const reply =
    typeof obj.reply === 'string' && obj.reply.trim()
      ? obj.reply.trim()
      : 'Here is what I put together for your study session.';

  const rawCards = Array.isArray(obj.flashcards) ? obj.flashcards : [];
  const flashcards = rawCards
    .filter((c): c is Record<string, unknown> => Boolean(c) && typeof c === 'object')
    .map((c) => ({
      front: typeof c.front === 'string' ? c.front.trim() : '',
      back: typeof c.back === 'string' ? c.back.trim() : '',
      topic: typeof c.topic === 'string' && c.topic.trim() ? c.topic.trim() : 'Study Notes',
    }))
    .filter((c) => c.front.length > 0 && c.back.length > 0);

  const rawQuiz = Array.isArray(obj.quizQuestions) ? obj.quizQuestions : [];
  const quizQuestions = rawQuiz
    .filter((q): q is Record<string, unknown> => Boolean(q) && typeof q === 'object')
    .map((q) => {
      const options = Array.isArray(q.options)
        ? q.options.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
        : [];
      const rawIdx = typeof q.correctIndex === 'number' ? Math.floor(q.correctIndex) : 0;
      const correctIndex =
        options.length > 0 ? Math.min(Math.max(0, rawIdx), options.length - 1) : 0;
      return {
        question: typeof q.question === 'string' ? q.question.trim() : '',
        options,
        correctIndex,
        explanation:
          typeof q.explanation === 'string' && q.explanation.trim()
            ? q.explanation.trim()
            : 'Review your notes to reinforce this concept.',
        topic: typeof q.topic === 'string' && q.topic.trim() ? q.topic.trim() : 'Quick Quiz',
      };
    })
    .filter((q) => q.question.length > 0 && q.options.length >= 2);

  return {
    reply,
    flashcards,
    quizQuestions,
  };
}

export function calculateQuizScore(
  questions: QuizQuestion[],
  selectedAnswers: Record<string, number>,
): { correct: number; total: number; percentage: number } {
  const total = questions.length;
  if (total === 0) {
    return { correct: 0, total: 0, percentage: 0 };
  }
  let correct = 0;
  for (const q of questions) {
    if (selectedAnswers[q.id] === q.correctIndex) {
      correct += 1;
    }
  }
  const percentage = Math.round((correct / total) * 100);
  return { correct, total, percentage };
}

export function createMemoryDeck(
  round: number,
  rng: () => number = Math.random,
): MemoryCard[] {
  const pairCount = round === 1 ? 6 : round === 2 ? 8 : 10;
  const selected = STUDY_MEMORY_SYMBOLS.slice(0, pairCount);
  const deck: MemoryCard[] = [];

  for (const item of selected) {
    deck.push(
      {
        id: `${item.pairId}-a`,
        pairId: item.pairId,
        symbol: item.symbol,
        label: item.label,
        flipped: false,
        matched: false,
      },
      {
        id: `${item.pairId}-b`,
        pairId: item.pairId,
        symbol: item.symbol,
        label: item.label,
        flipped: false,
        matched: false,
      },
    );
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
}

export function extractBase64FromDataUrl(
  dataUrl: string,
): { mimeType: string; data: string } | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl.trim());
  if (!match) return null;
  return {
    mimeType: match[1],
    data: match[2],
  };
}

export interface RevisionCheatSheetData {
  title: string;
  generatedDate: string;
  studySummaries: string[];
  flashcards: Flashcard[];
}

export function buildRevisionCheatSheetData(
  messages: ChatMessage[],
  flashcards: Flashcard[],
  date: Date = new Date(),
): RevisionCheatSheetData {
  const studySummaries = messages
    .filter(
      (m) =>
        m.sender === 'ai' &&
        m.id !== 'welcome-1' &&
        !m.id.startsWith('break-end') &&
        m.text.trim().length > 0,
    )
    .slice(-5)
    .map((m) => m.text.trim());

  const latestTopic = flashcards[0]?.topic?.trim() || 'StudyLoop Revision Notes';

  return {
    title: `${latestTopic} — Revision Cheat Sheet`,
    generatedDate: date.toLocaleDateString([], {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }),
    studySummaries,
    flashcards,
  };
}

interface CompactChallengeQuestion {
  q: string;
  o: string[];
  a: number;
  e: string;
  tp: string;
}

interface CompactChallengePayload {
  v: 1;
  n: string;
  c: number;
  t: number;
  p: number;
  tp: string;
  qs: CompactChallengeQuestion[];
}

export function encodeQuizChallenge(payload: QuizChallengePayload): string {
  const compact: CompactChallengePayload = {
    v: 1,
    n: payload.challengerName.trim() || 'StudyLoop Challenger',
    c: Math.max(0, Math.floor(payload.challengerCorrect)),
    t: Math.max(1, Math.floor(payload.challengerTotal)),
    p: Math.max(0, Math.min(100, Math.round(payload.challengerPercentage))),
    tp: payload.topic.trim() || 'Quick Quiz',
    qs: payload.questions.slice(0, 10).map((q) => ({
      q: q.question.trim(),
      o: q.options.slice(0, 6).map((opt) => opt.trim()),
      a: Math.max(0, Math.floor(q.correctIndex)),
      e: q.explanation.trim(),
      tp: q.topic.trim() || 'Quick Quiz',
    })),
  };
  return LZString.compressToEncodedURIComponent(JSON.stringify(compact));
}

export function decodeQuizChallenge(encoded: string): QuizChallengePayload | null {
  try {
    if (!encoded || !encoded.trim()) return null;
    const normalized = encoded.trim().replace(/ /g, '+');
    const raw = LZString.decompressFromEncodedURIComponent(normalized);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CompactChallengePayload>;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.qs) || parsed.qs.length === 0) {
      return null;
    }

    const questions: QuizQuestion[] = parsed.qs
      .filter((item): item is CompactChallengeQuestion => Boolean(item) && typeof item === 'object')
      .map((item, idx) => {
        const options = Array.isArray(item.o)
          ? item.o.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
          : [];
        const rawCorrect = typeof item.a === 'number' ? Math.floor(item.a) : 0;
        const correctIndex =
          options.length > 0 ? Math.min(Math.max(0, rawCorrect), options.length - 1) : 0;
        return {
          id: `chal-q-${idx + 1}`,
          question: typeof item.q === 'string' ? item.q.trim() : '',
          options,
          correctIndex,
          explanation:
            typeof item.e === 'string' && item.e.trim()
              ? item.e.trim()
              : 'Review this concept in your notes.',
          topic: typeof item.tp === 'string' && item.tp.trim() ? item.tp.trim() : 'Quiz Challenge',
        };
      })
      .filter((q) => q.question.length > 0 && q.options.length >= 2);

    if (questions.length === 0) return null;

    const total = typeof parsed.t === 'number' && parsed.t > 0 ? Math.floor(parsed.t) : questions.length;
    const correct =
      typeof parsed.c === 'number'
        ? Math.min(Math.max(0, Math.floor(parsed.c)), total)
        : 0;
    const pct =
      typeof parsed.p === 'number'
        ? Math.min(100, Math.max(0, Math.round(parsed.p)))
        : Math.round((correct / total) * 100);

    return {
      challengerName:
        typeof parsed.n === 'string' && parsed.n.trim()
          ? parsed.n.trim()
          : 'StudyLoop Challenger',
      challengerCorrect: correct,
      challengerTotal: total,
      challengerPercentage: pct,
      topic:
        typeof parsed.tp === 'string' && parsed.tp.trim()
          ? parsed.tp.trim()
          : questions[0].topic,
      questions,
    };
  } catch {
    return null;
  }
}

export function buildQuizChallengeUrl(baseUrl: string, payload: QuizChallengePayload): string {
  const cleanBase = baseUrl.split('#')[0].split('?')[0];
  const token = encodeQuizChallenge(payload);
  return `${cleanBase}#challenge=${token}`;
}

export function extractChallengeTokenFromLocation(search: string, hash: string): string | null {
  for (const rawSource of [hash, search]) {
    if (!rawSource) continue;
    const stripped = rawSource.replace(/^[#?]/, '');
    for (const part of stripped.split('&')) {
      const eqIdx = part.indexOf('=');
      if (eqIdx === -1) continue;
      const key = part.slice(0, eqIdx);
      if (key === 'challenge') {
        const val = part.slice(eqIdx + 1).trim();
        if (val) {
          try {
            return decodeURIComponent(val);
          } catch {
            return val;
          }
        }
      }
    }
  }
  return null;
}

export function buildWhatsAppChallengeUrl(
  friendPhone: string,
  payload: QuizChallengePayload,
  challengeUrl: string,
): string {
  const digits = sanitizePhoneDigits(friendPhone);
  const name = payload.challengerName.trim() || 'Your study friend';
  const text = `Quiz Challenge from ${name}! I scored ${payload.challengerPercentage}% (${payload.challengerCorrect}/${payload.challengerTotal}) on ${payload.topic} in StudyLoop. Open this exact quiz and see if you can beat my score: ${challengeUrl}`;
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function evaluateChallengeComparison(
  yourCorrect: number,
  total: number,
  challengerCorrect: number,
  challengerPercentage: number,
  challengerName: string,
): { yourPercentage: number; outcome: 'win' | 'tie' | 'loss'; headline: string } {
  const safeTotal = Math.max(1, total);
  const yourPercentage = Math.round((yourCorrect / safeTotal) * 100);
  if (yourPercentage > challengerPercentage || (yourPercentage === challengerPercentage && yourCorrect > challengerCorrect)) {
    return {
      yourPercentage,
      outcome: 'win',
      headline: `You beat ${challengerName}!`,
    };
  }
  if (yourPercentage === challengerPercentage && yourCorrect === challengerCorrect) {
    return {
      yourPercentage,
      outcome: 'tie',
      headline: `All square with ${challengerName}!`,
    };
  }
  return {
    yourPercentage,
    outcome: 'loss',
    headline: `${challengerName} leads this round`,
  };
}

export function buildWhatsAppNudgeUrl(
  friendName: string,
  friendPhone: string,
  profile: UserProfile,
  streakDays: number,
  appUrl: string,
): string {
  const digits = sanitizePhoneDigits(friendPhone);
  const sender = profile.displayName.trim() || 'Your StudyLoop buddy';
  const streakNote =
    streakDays > 0 ? ` I'm at ${streakDays}d on my streak —` : '';
  const text = `Hey ${friendName}! Quick nudge from ${sender}:${streakNote} complete a 2-minute Quick Quiz on StudyLoop today so you protect your daily study streak! ${appUrl}`;
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(text)}`;
}

export function createStudyGroupMembers(
  profile: UserProfile,
  selectedFriends: StudyFriend[],
): GroupMemberScore[] {
  const youName = profile.displayName.trim() || 'You';
  const base: GroupMemberScore[] = [
    {
      id: 'member-you',
      name: youName,
      phoneNumber: profile.phoneNumber.trim() || undefined,
      isUser: true,
      points: 0,
    },
  ];
  const seenIds = new Set<string>(['member-you']);
  for (const f of selectedFriends) {
    if (!seenIds.has(f.id)) {
      seenIds.add(f.id);
      base.push({
        id: f.id,
        name: f.name,
        phoneNumber: f.phoneNumber,
        isUser: false,
        points: 0,
      });
    }
  }
  return base;
}

export function sortGroupLeaderboard(members: GroupMemberScore[]): GroupMemberScore[] {
  return [...members].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (a.isUser && !b.isUser) return -1;
    if (!a.isUser && b.isUser) return 1;
    return a.name.localeCompare(b.name);
  });
}

export function awardTriviaPoints(
  members: GroupMemberScore[],
  winnerId: string,
  pointsToAdd: number,
): GroupMemberScore[] {
  return members.map((m) =>
    m.id === winnerId ? { ...m, points: m.points + Math.max(0, pointsToAdd) } : m,
  );
}

export function parseTriviaAnswerInput(input: string, options: string[]): number | null {
  const clean = input.trim().toLowerCase();
  if (!clean || options.length === 0) return null;

  const letterMatch = /^(?:option\s*)?([a-d])(?:[.):\s]|$)/i.exec(clean);
  if (letterMatch) {
    const idx = letterMatch[1].toLowerCase().charCodeAt(0) - 97;
    if (idx >= 0 && idx < options.length) return idx;
  }

  const numMatch = /^(?:option\s*)?([1-4])(?:[.):\s]|$)/.exec(clean);
  if (numMatch) {
    const idx = Number(numMatch[1]) - 1;
    if (idx >= 0 && idx < options.length) return idx;
  }

  const exactIdx = options.findIndex((o) => o.trim().toLowerCase() === clean);
  if (exactIdx !== -1) return exactIdx;

  const partialIdx = options.findIndex(
    (o) => clean.length >= 3 && o.trim().toLowerCase().includes(clean),
  );
  if (partialIdx !== -1) return partialIdx;

  return null;
}

const OFFLINE_SUBJECT_TRIVIA: Record<
  string,
  Array<{ question: string; options: string[]; correctIndex: number; explanation: string }>
> = {
  Biology: [
    {
      question: 'Which organelle is responsible for synthesizing ATP via cellular respiration?',
      options: ['Ribosome', 'Mitochondrion', 'Golgi apparatus', 'Lysosome'],
      correctIndex: 1,
      explanation: 'Mitochondria convert chemical energy from nutrients into ATP.',
    },
    {
      question: 'Where do the light-dependent reactions of photosynthesis take place?',
      options: ['Thylakoid membranes', 'Stroma', 'Cytoplasm', 'Nuclear envelope'],
      correctIndex: 0,
      explanation: 'Chlorophyll inside thylakoid membranes captures light energy to produce ATP and NADPH.',
    },
  ],
  Physics: [
    {
      question: 'What is the SI unit of force derived from F = m × a?',
      options: ['Joule (J)', 'Watt (W)', 'Newton (N)', 'Pascal (Pa)'],
      correctIndex: 2,
      explanation: 'One Newton equals 1 kg·m/s², the force needed to accelerate 1 kg by 1 m/s².',
    },
    {
      question: 'If velocity doubles while mass stays constant, how does kinetic energy change?',
      options: ['Doubles', 'Quadruples', 'Halves', 'Stays constant'],
      correctIndex: 1,
      explanation: 'Kinetic energy is ½mv², so doubling v increases KE by a factor of 2² = 4.',
    },
  ],
  Mathematics: [
    {
      question: 'What is the derivative of f(x) = x³ with respect to x?',
      options: ['3x²', 'x²', '3x', 'x³/3'],
      correctIndex: 0,
      explanation: 'By the power rule, d/dx(xⁿ) = n·xⁿ⁻¹, giving 3x².',
    },
    {
      question: 'In a right triangle with legs 3 and 4, what is the length of the hypotenuse?',
      options: ['5', '6', '7', '12'],
      correctIndex: 0,
      explanation: 'By the Pythagorean theorem, √(3² + 4²) = √25 = 5.',
    },
  ],
  Chemistry: [
    {
      question: 'What is the pH of a neutral aqueous solution at 25°C?',
      options: ['0', '5', '7', '14'],
      correctIndex: 2,
      explanation: 'At 25°C, pure water has equal H⁺ and OH⁻ concentrations, giving pH 7.',
    },
    {
      question: 'Which subatomic particle defines the atomic number of an element?',
      options: ['Neutron', 'Proton', 'Electron', 'Photon'],
      correctIndex: 1,
      explanation: 'The number of protons in the nucleus uniquely identifies each chemical element.',
    },
  ],
};

export function buildOfflineTriviaQuestion(
  subject: string,
  quizPool: QuizQuestion[],
  flashcards: Flashcard[],
  roundNumber: number,
): ActiveTriviaQuestion {
  const cleanSubject = subject.trim() || 'General Study';
  const subjectLower = cleanSubject.toLowerCase();

  // 1. Prefer matching saved Quick Quiz questions
  const matchingQuiz = quizPool.filter(
    (q) =>
      q.topic.toLowerCase().includes(subjectLower) ||
      q.question.toLowerCase().includes(subjectLower),
  );
  const quizCandidates = matchingQuiz.length > 0 ? matchingQuiz : quizPool;

  // 2. Check built-in subject trivia bank
  const bankKey = Object.keys(OFFLINE_SUBJECT_TRIVIA).find((k) =>
    subjectLower.includes(k.toLowerCase()),
  );
  const bankItems = bankKey ? OFFLINE_SUBJECT_TRIVIA[bankKey] : [];

  if (bankItems.length > 0 && (roundNumber <= bankItems.length || matchingQuiz.length === 0)) {
    const picked = bankItems[(roundNumber - 1) % bankItems.length];
    return {
      id: `offline-trivia-${roundNumber}`,
      roundNumber,
      subject: cleanSubject,
      question: picked.question,
      options: picked.options,
      correctIndex: picked.correctIndex,
      explanation: picked.explanation,
      pointsValue: 10,
    };
  }

  if (quizCandidates.length > 0) {
    const q = quizCandidates[(roundNumber - 1) % quizCandidates.length];
    return {
      id: `offline-trivia-${roundNumber}`,
      roundNumber,
      subject: cleanSubject,
      question: q.question,
      options: q.options.slice(0, 4),
      correctIndex: q.correctIndex,
      explanation: q.explanation,
      pointsValue: 10,
    };
  }

  if (flashcards.length >= 2) {
    const card = flashcards[(roundNumber - 1) % flashcards.length];
    const distractors = flashcards
      .filter((c) => c.id !== card.id)
      .slice(0, 3)
      .map((c) => c.back);
    const options = [card.back, ...distractors].slice(0, 4);
    return {
      id: `offline-trivia-${roundNumber}`,
      roundNumber,
      subject: cleanSubject,
      question: card.front,
      options,
      correctIndex: 0,
      explanation: card.back,
      pointsValue: 10,
    };
  }

  return {
    id: `offline-trivia-${roundNumber}`,
    roundNumber,
    subject: cleanSubject,
    question: 'Which study technique strengthens long-term memory by testing yourself without looking at notes?',
    options: ['Active Recall', 'Passive Highlighting', 'Last-Minute Cramming', 'Re-reading Headings'],
    correctIndex: 0,
    explanation: 'Active recall forces retrieval from memory, strengthening neural pathways.',
    pointsValue: 10,
  };
}

