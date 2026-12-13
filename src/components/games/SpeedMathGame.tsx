import { useCallback, useEffect, useState } from 'react';
import { Heart, Play, RotateCcw } from 'lucide-react';
import {
  calculateMathPoints,
  generateMathQuestion,
  getMathStreakMultiplier,
  MATH_QUESTION_SECONDS,
  type MathQuestion,
} from '../../utils/breakGamesLogic';
import { soundFx } from '../../utils/sound';

interface SpeedMathGameProps {
  bestScore: number;
  muted: boolean;
  onSaveBestScore: (score: number) => void;
}

type MathPhase = 'idle' | 'playing' | 'gameover';

export function SpeedMathGame({ bestScore, muted, onSaveBestScore }: SpeedMathGameProps) {
  const [phase, setPhase] = useState<MathPhase>('idle');
  const [question, setQuestion] = useState<MathQuestion>(() => generateMathQuestion(0));
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [lives, setLives] = useState(3);
  const [timeLeft, setTimeLeft] = useState(MATH_QUESTION_SECONDS);
  const [feedback, setFeedback] = useState<string | null>(null);

  const startBlitz = useCallback(() => {
    setScore(0);
    setStreak(0);
    setSolvedCount(0);
    setLives(3);
    setTimeLeft(MATH_QUESTION_SECONDS);
    setQuestion(generateMathQuestion(0));
    setFeedback(null);
    setPhase('playing');
    soundFx.tap(muted);
  }, [muted]);

  const handleMissOrTimeout = useCallback(
    (reasonText: string) => {
      soundFx.wrong(muted);
      setStreak(0);
      setLives((prevLives) => {
        const nextLives = prevLives - 1;
        if (nextLives <= 0) {
          setPhase('gameover');
          setFeedback(`${reasonText} Final score: ${score}.`);
          return 0;
        }
        setFeedback(`${reasonText} Streak reset.`);
        setQuestion(generateMathQuestion(0));
        setTimeLeft(MATH_QUESTION_SECONDS);
        return nextLives;
      });
    },
    [muted, score],
  );

  useEffect(() => {
    if (phase !== 'playing') return;

    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      handleMissOrTimeout(`Time up! Answer was ${question.answer}.`);
    }
  }, [phase, timeLeft, question.answer, handleMissOrTimeout]);

  useEffect(() => {
    if (score > bestScore) {
      onSaveBestScore(score);
    }
  }, [score, bestScore, onSaveBestScore]);

  const handleSelectChoice = useCallback(
    (choice: number) => {
      if (phase !== 'playing') return;

      if (choice === question.answer) {
        const gained = calculateMathPoints(streak, timeLeft);
        const nextStreak = streak + 1;
        const nextScore = score + gained;
        setScore(nextScore);
        setStreak(nextStreak);
        setSolvedCount((c) => c + 1);
        setFeedback(`+${gained} pts (${getMathStreakMultiplier(nextStreak)}x multiplier)`);
        setQuestion(generateMathQuestion(nextStreak));
        setTimeLeft(MATH_QUESTION_SECONDS);
        soundFx.combo(nextStreak, muted);
        if (nextScore > bestScore) {
          onSaveBestScore(nextScore);
        }
      } else {
        handleMissOrTimeout(`Wrong (${choice}). Answer was ${question.answer}.`);
      }
    },
    [
      phase,
      question.answer,
      streak,
      timeLeft,
      score,
      muted,
      bestScore,
      onSaveBestScore,
      handleMissOrTimeout,
    ],
  );

  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const choice = question.choices[idx];
        if (choice !== undefined) {
          e.preventDefault();
          handleSelectChoice(choice);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, question.choices, handleSelectChoice]);

  const multiplier = getMathStreakMultiplier(streak);
  const questionTimerRatio = Math.max(0, Math.min(1, timeLeft / MATH_QUESTION_SECONDS));

  return (
    <div className="border border-[#e2e8f0] bg-white p-4 dark:border-slate-700 dark:bg-[#1e293b]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#1e293b] dark:text-slate-100">
            Speed Math Blitz
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Solve rapid-fire equations within 15s to build your streak multiplier.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono-tabular text-xs">
          <span>
            Score <strong className="text-[#1e293b] dark:text-slate-100">{score}</strong>
          </span>
          <span>
            Mult <strong className="text-[#2563eb] dark:text-blue-400">x{multiplier}</strong>
          </span>
          <span className="inline-flex items-center gap-0.5" aria-label={`${lives} lives left`}>
            {[0, 1, 2].map((idx) => (
              <Heart
                key={`life-${idx}`}
                className={`h-3.5 w-3.5 ${
                  idx < lives
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-slate-300 dark:text-slate-600'
                }`}
                aria-hidden="true"
              />
            ))}
          </span>
        </div>
      </div>

      {phase === 'idle' ? (
        <div className="border border-[#e2e8f0] bg-[#eef2f6]/60 px-4 py-7 text-center dark:border-slate-700 dark:bg-[#0f172a]">
          <p className="font-mono-tabular text-2xl font-bold text-[#1e3a8a] dark:text-blue-300">
            + &minus; &times; &divide;
          </p>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            15 seconds per equation · 3 lives · Personal Best: {bestScore} pts
          </p>
          <button
            type="button"
            onClick={startBlitz}
            className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start Math Blitz</span>
          </button>
        </div>
      ) : phase === 'gameover' ? (
        <div className="border border-[#e2e8f0] bg-[#eef2f6]/60 px-4 py-6 text-center dark:border-slate-700 dark:bg-[#0f172a]">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Blitz Complete
          </p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-[#1e293b] dark:text-slate-100">
            {score} pts
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Solved {solvedCount} equations · Best: {Math.max(bestScore, score)} pts
          </p>
          {feedback ? (
            <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{feedback}</p>
          ) : null}
          <button
            type="button"
            onClick={startBlitz}
            className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Play Again</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="border border-[#e2e8f0] bg-[#eef2f6]/70 p-4 text-center dark:border-slate-700 dark:bg-[#0f172a]">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
              <span>Streak: {streak}</span>
              <span className="font-mono-tabular font-bold text-[#1e3a8a] dark:text-blue-300">
                {timeLeft}s left
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden bg-[#e2e8f0] dark:bg-slate-800">
              <div
                className={`h-full origin-left transition-transform duration-300 ${
                  timeLeft <= 4 ? 'bg-rose-500' : 'bg-[#2563eb]'
                }`}
                style={{ transform: `scaleX(${questionTimerRatio})` }}
              />
            </div>

            <p
              aria-label={`Equation: ${question.prompt}`}
              className="mt-4 font-mono-tabular text-3xl font-bold tracking-tight text-[#1e293b] dark:text-slate-100"
            >
              {question.prompt} = ?
            </p>
            <p className="mt-1 min-h-[16px] text-xs font-medium text-[#2563eb] dark:text-blue-400">
              {feedback ?? 'Tap the matching answer (or press 1–4)'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {question.choices.map((choice, idx) => (
              <button
                key={`math-choice-${idx}-${choice}`}
                type="button"
                onClick={() => handleSelectChoice(choice)}
                aria-label={`Answer ${choice}`}
                className="flex min-h-[52px] items-center justify-between rounded-[8px] border border-[#e2e8f0] bg-white px-4 py-2 font-mono-tabular text-lg font-bold text-[#1e293b] transition-colors hover:border-[#2563eb] hover:bg-[#dbeafe]/40 active:bg-[#dbeafe] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100 dark:hover:border-blue-400"
              >
                <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                  {idx + 1}
                </span>
                <span>{choice}</span>
                <span className="w-3" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Solved: {solvedCount}</span>
        <span className="font-mono-tabular">Best: {bestScore} pts</span>
      </div>
    </div>
  );
}
