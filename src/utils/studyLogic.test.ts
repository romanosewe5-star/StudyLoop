import test from 'node:test';
import assert from 'node:assert/strict';
import {
  awardTriviaPoints,
  BREAK_DURATION_SECONDS,
  buildOfflineTriviaQuestion,
  buildQuizChallengeUrl,
  buildRevisionCheatSheetData,
  buildWhatsAppChallengeUrl,
  buildWhatsAppInviteUrl,
  buildWhatsAppNudgeUrl,
  calculateQuizScore,
  canUnlockBreakGames,
  createMemoryDeck,
  createStudyGroupMembers,
  decodeQuizChallenge,
  encodeQuizChallenge,
  evaluateChallengeComparison,
  extractBase64FromDataUrl,
  extractChallengeTokenFromLocation,
  formatCountdown,
  getBreakSecondsRemaining,
  isBreakExpired,
  isValidPhoneNumber,
  parseGeneratedStudyPayload,
  parseTriviaAnswerInput,
  sortGroupLeaderboard,
  updateStudyStreak,
} from './studyLogic';
import type {
  BreakState,
  ChatMessage,
  Flashcard,
  QuizChallengePayload,
  QuizQuestion,
  StudyStats,
} from '../types/study';

const baseStats: StudyStats = {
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

test('updateStudyStreak starts at 1, increments on consecutive day, and resets after gap', () => {
  const day1 = updateStudyStreak(baseStats, '2026-12-10');
  assert.equal(day1.streakDays, 1);
  assert.equal(day1.lastStudyDate, '2026-12-10');

  const sameDay = updateStudyStreak(day1, '2026-12-10');
  assert.equal(sameDay.streakDays, 1);

  const day2 = updateStudyStreak(sameDay, '2026-12-11');
  assert.equal(day2.streakDays, 2);

  const afterGap = updateStudyStreak(day2, '2026-12-13');
  assert.equal(afterGap.streakDays, 1);
  assert.equal(afterGap.lastStudyDate, '2026-12-13');
});

test('canUnlockBreakGames requires 1 quiz OR 5 reviewed flashcards', () => {
  assert.equal(canUnlockBreakGames({ quizzesCompleted: 0, flashcardsReviewed: 4 }), false);
  assert.equal(canUnlockBreakGames({ quizzesCompleted: 0, flashcardsReviewed: 5 }), true);
  assert.equal(canUnlockBreakGames({ quizzesCompleted: 1, flashcardsReviewed: 0 }), true);
});

test('10-minute break countdown tracks remaining seconds and expires at 600s', () => {
  const startMs = 1_700_000_000_000;
  const breakState: BreakState = {
    unlocked: true,
    startedAtMs: startMs,
    expiredNotified: false,
  };

  assert.equal(getBreakSecondsRemaining(breakState, startMs), BREAK_DURATION_SECONDS);
  assert.equal(formatCountdown(getBreakSecondsRemaining(breakState, startMs)), '10:00');
  assert.equal(isBreakExpired(breakState, startMs + 599_000), false);
  assert.equal(getBreakSecondsRemaining(breakState, startMs + 599_000), 1);
  assert.equal(formatCountdown(1), '00:01');
  assert.equal(isBreakExpired(breakState, startMs + 600_000), true);
  assert.equal(getBreakSecondsRemaining(breakState, startMs + 650_000), 0);
  assert.equal(formatCountdown(0), '00:00');
});

test('phone validation and WhatsApp invite URL generation format correctly', () => {
  assert.equal(isValidPhoneNumber('+1 (555) 234-5678'), true);
  assert.equal(isValidPhoneNumber('12345'), false);

  const url = buildWhatsAppInviteUrl(
    '+1 (555) 234-5678',
    { displayName: 'Maya', phoneNumber: '+1 555 000 1111' },
    4,
    90,
    'https://studyloop.example.com',
  );
  assert.ok(url.startsWith('https://wa.me/15552345678?text='));
  const decoded = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(decoded.includes('Maya'));
  assert.ok(decoded.includes('4-day study streak'));
  assert.ok(decoded.includes('90% top quiz score'));
  assert.ok(decoded.includes('https://studyloop.example.com'));
});

test('parseGeneratedStudyPayload handles structured JSON and fenced code blocks', () => {
  const raw = `\`\`\`json
  {
    "reply": "Saved 1 flashcard and 1 quiz question!",
    "flashcards": [{ "front": "ATP", "back": "Cellular energy currency", "topic": "Biology" }],
    "quizQuestions": [{
      "question": "What does ATP stand for?",
      "options": ["Adenosine triphosphate", "Amino transfer protein", "Acidic transport pore", "Active tissue polymer"],
      "correctIndex": 0,
      "explanation": "ATP is adenosine triphosphate.",
      "topic": "Biology"
    }]
  }
  \`\`\``;

  const parsed = parseGeneratedStudyPayload(raw);
  assert.equal(parsed.flashcards.length, 1);
  assert.equal(parsed.flashcards[0].front, 'ATP');
  assert.equal(parsed.quizQuestions.length, 1);
  assert.equal(parsed.quizQuestions[0].correctIndex, 0);
});

test('calculateQuizScore computes accurate totals and percentages', () => {
  const questions: QuizQuestion[] = [
    { id: 'q1', question: 'Q1', options: ['A', 'B'], correctIndex: 0, explanation: 'E1', topic: 'T' },
    { id: 'q2', question: 'Q2', options: ['A', 'B'], correctIndex: 1, explanation: 'E2', topic: 'T' },
    { id: 'q3', question: 'Q3', options: ['A', 'B'], correctIndex: 1, explanation: 'E3', topic: 'T' },
    { id: 'q4', question: 'Q4', options: ['A', 'B'], correctIndex: 0, explanation: 'E4', topic: 'T' },
  ];
  const score = calculateQuizScore(questions, { q1: 0, q2: 1, q3: 0, q4: 0 });
  assert.deepEqual(score, { correct: 3, total: 4, percentage: 75 });
});

test('createMemoryDeck builds expected pair counts per round', () => {
  const r1 = createMemoryDeck(1, () => 0.5);
  assert.equal(r1.length, 12);
  const r2 = createMemoryDeck(2, () => 0.5);
  assert.equal(r2.length, 16);
  const r3 = createMemoryDeck(3, () => 0.5);
  assert.equal(r3.length, 20);
});

test('extractBase64FromDataUrl parses valid image data URLs and rejects invalid ones', () => {
  const parsed = extractBase64FromDataUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg==');
  assert.deepEqual(parsed, {
    mimeType: 'image/jpeg',
    data: '/9j/4AAQSkZJRg==',
  });
  assert.equal(extractBase64FromDataUrl('not-a-data-url'), null);
});

test('buildRevisionCheatSheetData excludes welcome/break notices and uses latest flashcard topic', () => {
  const msgs: ChatMessage[] = [
    { id: 'welcome-1', sender: 'ai', text: 'Welcome!', timestamp: '10:00 AM' },
    { id: 'u-1', sender: 'user', text: 'Explain mitosis', timestamp: '10:01 AM' },
    { id: 'ai-1', sender: 'ai', text: 'Mitosis produces two identical cells.', timestamp: '10:01 AM' },
    { id: 'break-end-1', sender: 'ai', text: 'Break over!', timestamp: '10:15 AM' },
  ];
  const cards: Flashcard[] = [
    {
      id: 'fc-1',
      front: 'Prophase',
      back: 'Chromosomes condense',
      topic: 'Cell Division',
      status: 'new',
      createdAt: '2026-12-13T00:00:00.000Z',
    },
  ];
  const sheet = buildRevisionCheatSheetData(msgs, cards, new Date('2026-12-13T12:00:00'));
  assert.equal(sheet.title, 'Cell Division — Revision Cheat Sheet');
  assert.deepEqual(sheet.studySummaries, ['Mitosis produces two identical cells.']);
  assert.equal(sheet.flashcards.length, 1);
});

test('quiz challenge URL compresses, round-trips, and evaluates scoreboard comparisons', () => {
  const payload: QuizChallengePayload = {
    challengerName: 'Alex Rivera',
    challengerCorrect: 2,
    challengerTotal: 3,
    challengerPercentage: 67,
    topic: 'Cell Biology',
    questions: [
      {
        id: 'q1',
        question: 'What powers the cell?',
        options: ['ATP', 'RNA', 'NaCl', 'CO2'],
        correctIndex: 0,
        explanation: 'ATP is the primary cellular energy carrier.',
        topic: 'Cell Biology',
      },
    ],
  };

  const token = encodeQuizChallenge(payload);
  assert.ok(token.length > 10);
  const decoded = decodeQuizChallenge(token);
  assert.ok(decoded);
  assert.equal(decoded.challengerName, 'Alex Rivera');
  assert.equal(decoded.challengerPercentage, 67);
  assert.equal(decoded.questions[0].question, 'What powers the cell?');
  assert.equal(decodeQuizChallenge('not-valid-token'), null);

  const shareUrl = buildQuizChallengeUrl('https://studyloop.example.com/', payload);
  assert.ok(shareUrl.startsWith('https://studyloop.example.com/#challenge='));
  const extracted = extractChallengeTokenFromLocation('', `#${shareUrl.split('#')[1]}`);
  assert.equal(extracted, token);

  const waChallenge = buildWhatsAppChallengeUrl('+1 555 234 5678', payload, shareUrl);
  assert.ok(waChallenge.startsWith('https://wa.me/15552345678?text='));
  assert.ok(decodeURIComponent(waChallenge).includes('67%'));

  assert.equal(
    evaluateChallengeComparison(3, 3, 2, 67, 'Alex').outcome,
    'win',
  );
  assert.equal(
    evaluateChallengeComparison(2, 3, 2, 67, 'Alex').outcome,
    'tie',
  );
  assert.equal(
    evaluateChallengeComparison(1, 3, 2, 67, 'Alex').outcome,
    'loss',
  );
});

test('WhatsApp nudge URL formats streak reminder message accurately', () => {
  const url = buildWhatsAppNudgeUrl(
    'Jordan',
    '+1 (555) 987-6543',
    { displayName: 'Maya', phoneNumber: '+1 555 111 2222' },
    5,
    'https://studyloop.example.com',
  );
  assert.ok(url.startsWith('https://wa.me/15559876543?text='));
  const text = decodeURIComponent(url.split('?text=')[1]);
  assert.ok(text.includes('Jordan'));
  assert.ok(text.includes('Quick Quiz'));
  assert.ok(text.includes('protect your daily study streak'));
});

test('study group leaderboard, points awarding, answer parsing, and offline trivia fallback work', () => {
  const members = createStudyGroupMembers(
    { displayName: 'Maya', phoneNumber: '' },
    [{ id: 'f1', name: 'Jordan', phoneNumber: '+15550001111', addedAt: '2026-12-13' }],
  );
  assert.equal(members.length, 2);

  const awarded = awardTriviaPoints(members, 'f1', 15);
  const sorted = sortGroupLeaderboard(awarded);
  assert.equal(sorted[0].name, 'Jordan');
  assert.equal(sorted[0].points, 15);

  const opts = ['Mitochondria', 'Chloroplast', 'Ribosome', 'Nucleus'];
  assert.equal(parseTriviaAnswerInput('B', opts), 1);
  assert.equal(parseTriviaAnswerInput('2', opts), 1);
  assert.equal(parseTriviaAnswerInput('ribosome', opts), 2);
  assert.equal(parseTriviaAnswerInput('hello there', opts), null);

  const offlineQ = buildOfflineTriviaQuestion('Biology', [], [], 1);
  assert.equal(offlineQ.subject, 'Biology');
  assert.equal(offlineQ.options.length, 4);
});


