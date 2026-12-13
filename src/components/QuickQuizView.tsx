import { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Gamepad2,
  MessageCircle,
  RotateCcw,
  Share2,
  Sparkles,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import type {
  QuizChallengePayload,
  QuizQuestion,
  StudyFriend,
  UserProfile,
} from '../types/study';
import {
  buildQuizChallengeUrl,
  buildWhatsAppChallengeUrl,
  calculateQuizScore,
  evaluateChallengeComparison,
} from '../utils/studyLogic';
import { soundFx } from '../utils/sound';

interface QuickQuizViewProps {
  questions: QuizQuestion[];
  bestScorePct: number;
  muted: boolean;
  profile: UserProfile;
  friends: StudyFriend[];
  incomingChallenge: QuizChallengePayload | null;
  onDismissChallenge: () => void;
  onCompleteQuiz: (correctCount: number, totalCount: number, percentage: number) => void;
  onGoToChat: () => void;
  onGoToGames: () => void;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function QuickQuizView({
  questions,
  bestScorePct,
  muted,
  profile,
  friends,
  incomingChallenge,
  onDismissChallenge,
  onCompleteQuiz,
  onGoToChat,
  onGoToGames,
}: QuickQuizViewProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [challengerNameInput, setChallengerNameInput] = useState(
    profile.displayName.trim() || 'StudyLoop Challenger',
  );
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  const challengeKey = incomingChallenge
    ? `${incomingChallenge.challengerName}-${incomingChallenge.topic}-${incomingChallenge.questions.length}`
    : '';

  useEffect(() => {
    setSelectedAnswers({});
    setCurrentIndex(0);
    setIsFinished(false);
    setChallengeOpen(false);
    setCopiedChallenge(false);
  }, [challengeKey]);

  useEffect(() => {
    if (profile.displayName.trim()) {
      setChallengerNameInput(profile.displayName.trim());
    }
  }, [profile.displayName]);

  const safeIndex = questions.length > 0 ? Math.min(currentIndex, questions.length - 1) : 0;
  const activeQuestion = questions[safeIndex] ?? null;
  const selectedOption = activeQuestion ? selectedAnswers[activeQuestion.id] : undefined;
  const hasAnswered = selectedOption !== undefined;

  const scoreSummary = calculateQuizScore(questions, selectedAnswers);

  function handleSelectOption(optionIdx: number) {
    if (!activeQuestion || hasAnswered) return;
    setSelectedAnswers((prev) => ({ ...prev, [activeQuestion.id]: optionIdx }));
    if (optionIdx === activeQuestion.correctIndex) {
      soundFx.correct(muted);
    } else {
      soundFx.wrong(muted);
    }
  }

  function handleNext() {
    if (safeIndex + 1 < questions.length) {
      setCurrentIndex(safeIndex + 1);
      return;
    }
    const finalSummary = calculateQuizScore(questions, selectedAnswers);
    setIsFinished(true);
    soundFx.victory(muted);
    onCompleteQuiz(finalSummary.correct, finalSummary.total, finalSummary.percentage);
  }

  function handleRestart() {
    setSelectedAnswers({});
    setCurrentIndex(0);
    setIsFinished(false);
    setChallengeOpen(false);
    setCopiedChallenge(false);
  }

  const baseAppUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://studyloop.app/';

  const outgoingChallengePayload: QuizChallengePayload = {
    challengerName: challengerNameInput.trim() || 'StudyLoop Challenger',
    challengerCorrect: scoreSummary.correct,
    challengerTotal: scoreSummary.total,
    challengerPercentage: scoreSummary.percentage,
    topic: questions[0]?.topic || 'Quick Quiz',
    questions,
  };

  const shareableChallengeUrl =
    questions.length > 0 ? buildQuizChallengeUrl(baseAppUrl, outgoingChallengePayload) : '';
  const genericWhatsAppChallengeUrl = shareableChallengeUrl
    ? buildWhatsAppChallengeUrl('', outgoingChallengePayload, shareableChallengeUrl)
    : '';

  async function handleCopyChallengeUrl() {
    if (!shareableChallengeUrl) return;
    try {
      await navigator.clipboard.writeText(shareableChallengeUrl);
      setCopiedChallenge(true);
      window.setTimeout(() => setCopiedChallenge(false), 2200);
    } catch {
      // Clipboard API may be restricted in headless contexts
    }
  }

  if (questions.length === 0) {
    return (
      <section aria-label="Quick Quiz" className="px-4 py-6">
        <div className="mx-auto max-w-2xl rounded-[8px] border border-[#e2e8f0] bg-white p-8 text-center dark:border-slate-700 dark:bg-[#1e293b]">
          <h2 className="text-base font-bold text-[#1e293b] dark:text-slate-100">
            No Quiz Questions Yet
          </h2>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
            Paste your notes in StudyLoop AI and choose Quiz Me to build a custom test.
          </p>
          <button
            type="button"
            onClick={onGoToChat}
            className="mt-4 inline-flex min-h-[40px] items-center rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            Go to Study Chat
          </button>
        </div>
      </section>
    );
  }

  if (isFinished) {
    const comparison = incomingChallenge
      ? evaluateChallengeComparison(
          scoreSummary.correct,
          scoreSummary.total,
          incomingChallenge.challengerCorrect,
          incomingChallenge.challengerPercentage,
          incomingChallenge.challengerName,
        )
      : null;

    const scoreboardRows = incomingChallenge
      ? [
          {
            id: 'you',
            label: profile.displayName.trim() || 'You',
            correct: scoreSummary.correct,
            total: scoreSummary.total,
            pct: scoreSummary.percentage,
            isYou: true,
          },
          {
            id: 'challenger',
            label: incomingChallenge.challengerName,
            correct: incomingChallenge.challengerCorrect,
            total: incomingChallenge.challengerTotal,
            pct: incomingChallenge.challengerPercentage,
            isYou: false,
          },
        ].sort((a, b) => (b.pct !== a.pct ? b.pct - a.pct : b.correct - a.correct))
      : [];

    return (
      <section aria-label="Quiz Results" className="mx-auto w-full max-w-2xl px-4 py-4">
        <div className="rounded-[8px] border border-[#e2e8f0] bg-white p-4 dark:border-slate-700 dark:bg-[#1e293b] sm:p-5">
          {/* Incoming WhatsApp-Style Challenge Scoreboard */}
          {incomingChallenge && comparison ? (
            <div
              aria-label="Challenge Scoreboard"
              className="mb-4 rounded-[8px] border border-[#2563eb]/35 bg-[#eef2f6] p-3.5 dark:border-blue-500/40 dark:bg-[#0f172a]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#e2e8f0] pb-2.5 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1e3a8a] text-white">
                    <Trophy className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2563eb] dark:text-blue-400">
                      Quiz Challenge Scoreboard · {incomingChallenge.topic}
                    </p>
                    <h3 className="text-sm font-bold text-[#1e293b] dark:text-slate-100">
                      {comparison.headline}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onDismissChallenge}
                  aria-label="Dismiss challenge scoreboard"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-white dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <ul className="mt-2.5 divide-y divide-[#e2e8f0] rounded-[6px] border border-[#e2e8f0] bg-white dark:divide-slate-800 dark:border-slate-700 dark:bg-[#1e293b]">
                {scoreboardRows.map((row, idx) => (
                  <li
                    key={row.id}
                    className={`flex items-center justify-between gap-3 px-3 py-2.5 ${
                      row.isYou ? 'bg-[#dbeafe]/45 dark:bg-[#1d4ed8]/20' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`font-mono-tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          idx === 0
                            ? 'bg-[#2563eb] text-white'
                            : 'bg-[#eef2f6] text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#1e293b] dark:text-slate-100">
                          {row.label} {row.isYou ? '(You)' : '(Challenger)'}
                        </p>
                        <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                          {row.correct}/{row.total} correct
                        </p>
                      </div>
                    </div>
                    <span className="font-mono-tabular text-base font-bold text-[#1e3a8a] dark:text-blue-300">
                      {row.pct}%
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="flex items-start justify-between gap-4 border-b border-[#e2e8f0] pb-4 dark:border-slate-700">
            <div>
              <p className="text-xs font-semibold text-[#2563eb] dark:text-blue-400">
                Quiz Complete · Streak Updated
              </p>
              <h2 className="mt-1 text-2xl font-bold text-[#1e293b] dark:text-slate-100">
                <span className="font-mono-tabular">{scoreSummary.percentage}%</span> Accuracy
              </h2>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                {scoreSummary.correct} of {scoreSummary.total} correct · Personal best{' '}
                <span className="font-mono-tabular font-semibold">
                  {Math.max(bestScorePct, scoreSummary.percentage)}%
                </span>
              </p>
            </div>
            <Sparkles className="h-6 w-6 shrink-0 text-[#2563eb] dark:text-blue-400" aria-hidden="true" />
          </div>

          <div className="divide-y divide-[#e2e8f0] dark:divide-slate-700">
            {questions.map((q, idx) => {
              const userChoice = selectedAnswers[q.id];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <div key={q.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-medium text-[#1e293b] dark:text-slate-100">
                      <span className="mr-1.5 font-mono-tabular text-slate-500 dark:text-slate-400">
                        {idx + 1}.
                      </span>
                      {q.question}
                    </p>
                    <span
                      className={`shrink-0 text-xs font-semibold ${
                        isCorrect
                          ? 'text-[#2563eb] dark:text-blue-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    Answer: {q.options[q.correctIndex]}
                  </p>
                </div>
              );
            })}
          </div>

          {/* 1-Tap Quiz Challenge Builder */}
          {challengeOpen ? (
            <div className="mt-4 rounded-[8px] border border-[#2563eb]/40 bg-[#eef2f6] p-3.5 dark:border-blue-500/40 dark:bg-[#0f172a]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-[#1e3a8a] dark:text-blue-300">
                    1-Tap Quiz Challenge Link
                  </h3>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    Packs these {questions.length} questions and your {scoreSummary.percentage}% score into a shareable URL.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setChallengeOpen(false)}
                  aria-label="Close challenge share panel"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-white dark:text-slate-400 dark:hover:bg-slate-800"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-[180px_1fr]">
                <div>
                  <label
                    htmlFor="challenge-sender-name"
                    className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    Your Name
                  </label>
                  <input
                    id="challenge-sender-name"
                    type="text"
                    value={challengerNameInput}
                    onChange={(e) => setChallengerNameInput(e.target.value)}
                    placeholder="Your name"
                    className="min-h-[38px] w-full rounded-[6px] border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-xs text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100"
                  />
                </div>
                <div>
                  <label
                    htmlFor="challenge-share-url"
                    className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400"
                  >
                    Compressed Challenge URL
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      id="challenge-share-url"
                      type="text"
                      readOnly
                      value={shareableChallengeUrl}
                      className="font-mono-tabular min-h-[38px] min-w-0 flex-1 rounded-[6px] border border-[#e2e8f0] bg-white px-2.5 py-1.5 text-[11px] text-slate-600 focus:outline-none dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-300"
                    />
                    <button
                      type="button"
                      onClick={handleCopyChallengeUrl}
                      className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-[6px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b] hover:bg-[#dbeafe] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100"
                    >
                      {copiedChallenge ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#2563eb]" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <a
                  href={genericWhatsAppChallengeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#2563eb] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Send via WhatsApp</span>
                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                </a>

                {friends.map((friend) => (
                  <a
                    key={`chal-friend-${friend.id}`}
                    href={buildWhatsAppChallengeUrl(
                      friend.phoneNumber,
                      outgoingChallengePayload,
                      shareableChallengeUrl,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-[8px] border border-[#e2e8f0] bg-white px-2.5 py-1 text-xs font-medium text-[#1e293b] hover:border-[#2563eb] hover:text-[#2563eb] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-200"
                  >
                    <span>Challenge {friend.name}</span>
                  </a>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e2e8f0] pt-4 dark:border-slate-700">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-2 text-xs font-semibold text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retake Quiz</span>
              </button>

              <button
                type="button"
                onClick={() => setChallengeOpen((prev) => !prev)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] border border-[#2563eb] bg-[#dbeafe] px-3.5 py-2 text-xs font-semibold text-[#1e3a8a] hover:bg-blue-200 dark:border-blue-400 dark:bg-[#1d4ed8]/30 dark:text-blue-200"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Challenge a Friend</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onGoToGames}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
            >
              <Gamepad2 className="h-4 w-4" aria-hidden="true" />
              <span>Play 10-Min Break Games</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Quick Quiz"
      className="flex w-full flex-col divide-y divide-[#e2e8f0] dark:divide-slate-800"
    >
      {incomingChallenge ? (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#dbeafe] px-4 py-2 text-xs text-[#1e3a8a] dark:bg-[#1d4ed8]/25 dark:text-blue-200">
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>{incomingChallenge.challengerName}</strong> challenged you on{' '}
              <strong>{incomingChallenge.topic}</strong> — beat{' '}
              <strong className="font-mono-tabular">{incomingChallenge.challengerPercentage}%</strong> (
              {incomingChallenge.challengerCorrect}/{incomingChallenge.challengerTotal})
            </span>
          </div>
          <button
            type="button"
            onClick={onDismissChallenge}
            className="text-[11px] font-semibold underline"
          >
            Exit Challenge
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 dark:bg-[#1e293b]">
        <div>
          <h2 className="text-base font-bold text-[#1e293b] dark:text-slate-100">
            Quick Quiz
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            <span>{activeQuestion.topic}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono-tabular">
              Question {safeIndex + 1} of {questions.length}
            </span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono-tabular">Best {bestScorePct}%</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToChat}
          className="whitespace-nowrap rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
        >
          New Quiz from Notes
        </button>
      </div>

      {/* Slim 4px Royal Blue Progress Track */}
      <div className="h-1 w-full bg-[#e2e8f0] dark:bg-slate-800">
        <div
          className="h-full origin-left bg-[#2563eb] transition-transform duration-300"
          style={{
            transform: `scaleX(${(safeIndex + (hasAnswered ? 1 : 0)) / questions.length})`,
          }}
        />
      </div>

      <div className="mx-auto w-full max-w-2xl px-4 py-4">
        <div className="rounded-[8px] border border-[#e2e8f0] bg-white p-4 dark:border-slate-700 dark:bg-[#1e293b] sm:p-5">
          <h3 className="text-base font-semibold leading-snug text-[#1e293b] dark:text-slate-100">
            {activeQuestion.question}
          </h3>

          <div className="mt-4 grid gap-2">
            {activeQuestion.options.map((option, idx) => {
              const isSelected = selectedOption === idx;
              const isCorrectOption = idx === activeQuestion.correctIndex;

              let stateClasses =
                'border-[#e2e8f0] bg-[#eef2f6]/60 text-[#1e293b] hover:border-[#2563eb] hover:bg-[#dbeafe]/60 dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100 dark:hover:border-blue-500';

              if (hasAnswered) {
                if (isCorrectOption) {
                  stateClasses =
                    'border-[#2563eb] bg-[#dbeafe] text-[#1e3a8a] dark:border-blue-400 dark:bg-[#1d4ed8] dark:text-white';
                } else if (isSelected && !isCorrectOption) {
                  stateClasses =
                    'border-rose-500 bg-rose-50 text-rose-950 dark:border-rose-500 dark:bg-rose-950/60 dark:text-rose-100';
                } else {
                  stateClasses =
                    'border-[#e2e8f0] bg-white/50 text-slate-400 dark:border-slate-800 dark:bg-[#0f172a]/50 dark:text-slate-500';
                }
              }

              return (
                <button
                  key={`${activeQuestion.id}-opt-${idx}`}
                  type="button"
                  disabled={hasAnswered}
                  onClick={() => handleSelectOption(idx)}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-[8px] border px-3 py-2.5 text-left text-sm font-medium transition-colors ${stateClasses}`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono-tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-[4px] border border-current/25 text-xs font-bold">
                      {OPTION_LETTERS[idx] ?? idx + 1}
                    </span>
                    <span>{option}</span>
                  </div>

                  {hasAnswered && isCorrectOption ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Correct</span>
                    </span>
                  ) : null}

                  {hasAnswered && isSelected && !isCorrectOption ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                      <XCircle className="h-4 w-4" aria-hidden="true" />
                      <span>Incorrect</span>
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {hasAnswered ? (
            <div className="mt-4 flex flex-col gap-3 border-t border-[#e2e8f0] pt-3 dark:border-slate-700 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-[#1e293b] dark:text-slate-100">
                  {selectedOption === activeQuestion.correctIndex ? 'Correct! ' : 'Explanation: '}
                </span>
                {activeQuestion.explanation}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
              >
                {safeIndex + 1 < questions.length ? 'Next Question' : 'See Score Summary'}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
