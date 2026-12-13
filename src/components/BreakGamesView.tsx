import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calculator,
  CheckSquare,
  ChevronRight,
  Crosshair,
  Grid2x2,
  LayoutGrid,
  Lock,
  Timer,
  Type,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { StudyStats } from '../types/study';
import {
  BREAK_DURATION_SECONDS,
  FLASHCARD_UNLOCK_THRESHOLD,
  formatCountdown,
  QUIZ_UNLOCK_THRESHOLD,
} from '../utils/studyLogic';
import { MemoryMatchGame } from './games/MemoryMatchGame';
import { ReflexTargetGame } from './games/ReflexTargetGame';
import { SimonSequenceGame } from './games/SimonSequenceGame';
import { SpeedMathGame } from './games/SpeedMathGame';
import { WordScrambleGame } from './games/WordScrambleGame';

interface BreakGamesViewProps {
  unlocked: boolean;
  stats: StudyStats;
  breakSecondsLeft: number;
  muted: boolean;
  onToggleMute: () => void;
  onStartBreakTimerIfNeeded: () => void;
  onReturnToStudy: () => void;
  onGoToQuiz: () => void;
  onGoToFlashcards: () => void;
  onSaveMathBest: (score: number) => void;
  onSaveScrambleBest: (score: number) => void;
  onSaveMemoryBestMoves: (moves: number) => void;
  onSaveReflexBest: (score: number) => void;
  onSaveSimonBestRound: (round: number) => void;
}

type MiniGameId = 'math' | 'scramble' | 'memory' | 'reflex' | 'simon';

export function BreakGamesView({
  unlocked,
  stats,
  breakSecondsLeft,
  muted,
  onToggleMute,
  onStartBreakTimerIfNeeded,
  onReturnToStudy,
  onGoToQuiz,
  onGoToFlashcards,
  onSaveMathBest,
  onSaveScrambleBest,
  onSaveMemoryBestMoves,
  onSaveReflexBest,
  onSaveSimonBestRound,
}: BreakGamesViewProps) {
  const [activeGame, setActiveGame] = useState<MiniGameId | null>(null);

  useEffect(() => {
    if (unlocked) {
      onStartBreakTimerIfNeeded();
    } else {
      setActiveGame(null);
    }
  }, [unlocked, onStartBreakTimerIfNeeded]);

  if (!unlocked) {
    const fcPct = Math.min(
      100,
      Math.round((stats.flashcardsReviewed / FLASHCARD_UNLOCK_THRESHOLD) * 100),
    );
    const qPct = Math.min(
      100,
      Math.round((stats.quizzesCompleted / QUIZ_UNLOCK_THRESHOLD) * 100),
    );

    return (
      <section
        aria-label="Break Games Locked"
        className="h-full overflow-y-auto bg-[#eef2f6] p-4 dark:bg-[#0f172a]"
      >
        <div className="mx-auto max-w-2xl border border-[#e2e8f0] bg-white p-5 dark:border-slate-700 dark:bg-[#1e293b]">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dbeafe] text-[#1e3a8a] dark:bg-slate-800 dark:text-blue-400">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#1e293b] dark:text-slate-100">
                10-Minute Break Games Locked
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Complete 1 Quick Quiz or review 5 Flashcards to unlock a strict 10-minute session
                across all 5 break games: Speed Math Blitz, Word Scramble, Memory Card Match,
                Reflex Target Tap, and Simon Sequence.
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="border border-[#e2e8f0] bg-[#eef2f6]/60 p-3.5 dark:border-slate-700 dark:bg-[#0f172a]">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1e293b] dark:text-slate-100">
                <span>Quick Quiz Goal</span>
                <span className="font-mono-tabular">
                  {Math.min(stats.quizzesCompleted, QUIZ_UNLOCK_THRESHOLD)}/{QUIZ_UNLOCK_THRESHOLD}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden bg-[#e2e8f0] dark:bg-slate-800">
                <div className="h-full bg-[#2563eb]" style={{ width: `${qPct}%` }} />
              </div>
              <button
                type="button"
                onClick={onGoToQuiz}
                className="mt-3 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-[8px] bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
              >
                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Take Quick Quiz</span>
              </button>
            </div>

            <div className="border border-[#e2e8f0] bg-[#eef2f6]/60 p-3.5 dark:border-slate-700 dark:bg-[#0f172a]">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1e293b] dark:text-slate-100">
                <span>Flashcards Goal</span>
                <span className="font-mono-tabular">
                  {Math.min(stats.flashcardsReviewed, FLASHCARD_UNLOCK_THRESHOLD)}/
                  {FLASHCARD_UNLOCK_THRESHOLD}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden bg-[#e2e8f0] dark:bg-slate-800">
                <div className="h-full bg-[#2563eb]" style={{ width: `${fcPct}%` }} />
              </div>
              <button
                type="button"
                onClick={onGoToFlashcards}
                className="mt-3 inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Review Flashcards</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const timerRatio = Math.max(0, Math.min(1, breakSecondsLeft / BREAK_DURATION_SECONDS));

  const gameList: Array<{
    id: MiniGameId;
    title: string;
    description: string;
    highScoreText: string;
    icon: typeof Calculator;
    badgeClass: string;
  }> = [
    {
      id: 'math',
      title: 'Speed Math Blitz',
      description: 'Rapid mental math (+, −, ×, ÷) with 15s timer & streak multiplier',
      highScoreText: `Best: ${stats.mathBestScore} pts`,
      icon: Calculator,
      badgeClass: 'bg-[#1e3a8a] text-white',
    },
    {
      id: 'scramble',
      title: 'Word Scramble',
      description: 'Unscramble academic & everyday words with 1-letter hints',
      highScoreText: `Best: ${stats.scrambleBestScore} pts`,
      icon: Type,
      badgeClass: 'bg-[#2563eb] text-white',
    },
    {
      id: 'memory',
      title: 'Memory Card Match',
      description: 'Flip & match study icon pairs across 12, 16, and 20-card grids',
      highScoreText:
        stats.memoryBestMoves !== null ? `Best: ${stats.memoryBestMoves} moves` : 'Best: —',
      icon: Grid2x2,
      badgeClass: 'bg-[#0d9488] text-white',
    },
    {
      id: 'reflex',
      title: 'Reflex Target Tap',
      description: 'Tap shrinking targets fast to build combo chains',
      highScoreText: `Best: ${stats.reflexBestScore} pts`,
      icon: Crosshair,
      badgeClass: 'bg-[#d97706] text-white',
    },
    {
      id: 'simon',
      title: 'Simon Sequence',
      description: 'Watch colored tiles light up and repeat the growing pattern',
      highScoreText:
        stats.simonBestRound > 0
          ? `Best: ${stats.simonBestRound} ${stats.simonBestRound === 1 ? 'round' : 'rounds'}`
          : 'Best: 0 rounds',
      icon: LayoutGrid,
      badgeClass: 'bg-[#e11d48] text-white',
    },
  ];

  const activeGameMeta = gameList.find((g) => g.id === activeGame) ?? null;

  return (
    <section
      aria-label="Study Break Games"
      className="flex h-full min-h-0 flex-col overflow-hidden bg-[#eef2f6] dark:bg-[#0f172a]"
    >
      {/* Pinned Strict 10-Minute Break Countdown Header */}
      <header className="shrink-0 border-b border-[#e2e8f0] bg-white px-4 py-3 dark:border-slate-800 dark:bg-[#1e293b]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {activeGame ? (
              <button
                type="button"
                onClick={() => setActiveGame(null)}
                aria-label="All 5 Games"
                title="All 5 Games"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#1e3a8a] hover:bg-[#eef2f6] dark:text-blue-300 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-5 w-5" aria-hidden="true" />
              </button>
            ) : null}
            <Timer
              className="h-5 w-5 shrink-0 text-[#2563eb] dark:text-blue-400"
              aria-hidden="true"
            />
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {activeGameMeta ? activeGameMeta.title : '10-Minute Break Hub (5 Games)'}
              </p>
              <p
                aria-label={`Break time remaining: ${formatCountdown(breakSecondsLeft)}`}
                className="font-mono-tabular text-lg font-bold leading-tight text-[#1e293b] dark:text-slate-100"
              >
                {formatCountdown(breakSecondsLeft)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute game sounds' : 'Mute game sounds'}
              className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#e2e8f0] bg-white text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
            >
              {muted ? (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={onReturnToStudy}
              className="min-h-[36px] whitespace-nowrap rounded-[8px] bg-[#1e3a8a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1e40af]"
            >
              Return to Chat
            </button>
          </div>
        </div>
        <div className="mt-2.5 h-1 w-full bg-[#e2e8f0] dark:bg-slate-800">
          <div
            className="h-full origin-left bg-[#2563eb] transition-transform duration-500"
            style={{ transform: `scaleX(${timerRatio})` }}
          />
        </div>
      </header>

      {/* Scrollable Hub List or Active Game */}
      <div className="min-h-0 flex-1 overflow-y-auto">
        {activeGame === null ? (
          <div className="mx-auto w-full max-w-2xl">
            <div className="border-b border-[#e2e8f0] bg-[#eef2f6] px-4 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:border-slate-800 dark:bg-[#0f172a] dark:text-slate-400">
              Choose a Break Mini-Game — Switch Anytime Before 00:00
            </div>

            <ul
              aria-label="Break mini-games list"
              className="divide-y divide-[#e2e8f0] border-b border-[#e2e8f0] bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#1e293b]"
            >
              {gameList.map((game) => {
                const Icon = game.icon;
                return (
                  <li key={game.id}>
                    <button
                      type="button"
                      onClick={() => setActiveGame(game.id)}
                      aria-label={`Play ${game.title}`}
                      className="flex min-h-[76px] w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[#eef2f6]/75 dark:hover:bg-slate-800/70"
                    >
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${game.badgeClass}`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[15px] font-semibold text-[#1e293b] dark:text-slate-100">
                            {game.title}
                          </span>
                          <span className="font-mono-tabular text-[11px] font-semibold text-[#2563eb] dark:text-blue-400">
                            {game.highScoreText}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-slate-600 dark:text-slate-400">
                          {game.description}
                        </span>
                      </span>

                      <span className="flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[#1e3a8a] dark:text-blue-300">
                        <span>Play</span>
                        <ChevronRight className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 p-4">
            <div
              role="group"
              aria-label="Quick switch mini-game"
              className="flex flex-wrap items-center gap-1.5"
            >
              {gameList.map((g) => (
                <button
                  key={`quick-${g.id}`}
                  type="button"
                  onClick={() => setActiveGame(g.id)}
                  className={`rounded-[6px] px-2.5 py-1 text-xs font-semibold transition-colors ${
                    activeGame === g.id
                      ? 'bg-[#2563eb] text-white'
                      : 'border border-[#e2e8f0] bg-white text-slate-600 hover:border-[#2563eb] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-300'
                  }`}
                >
                  {g.title.split(' ')[0]}
                </button>
              ))}
            </div>

            {activeGame === 'math' ? (
              <SpeedMathGame
                bestScore={stats.mathBestScore}
                muted={muted}
                onSaveBestScore={onSaveMathBest}
              />
            ) : activeGame === 'scramble' ? (
              <WordScrambleGame
                bestScore={stats.scrambleBestScore}
                muted={muted}
                onSaveBestScore={onSaveScrambleBest}
              />
            ) : activeGame === 'memory' ? (
              <MemoryMatchGame
                bestMoves={stats.memoryBestMoves}
                muted={muted}
                onSaveBestMoves={onSaveMemoryBestMoves}
              />
            ) : activeGame === 'reflex' ? (
              <ReflexTargetGame
                bestScore={stats.reflexBestScore}
                muted={muted}
                onSaveBestScore={onSaveReflexBest}
              />
            ) : (
              <SimonSequenceGame
                bestRound={stats.simonBestRound}
                muted={muted}
                onSaveBestRound={onSaveSimonBestRound}
              />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
