import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Lightbulb, Play, RotateCcw, SkipForward } from 'lucide-react';
import {
  calculateScramblePoints,
  getShuffledScrambleDeck,
  isScrambleGuessCorrect,
  revealNextHintIndex,
  scrambleWord,
  type ScrambleWordItem,
} from '../../utils/breakGamesLogic';
import { soundFx } from '../../utils/sound';

interface WordScrambleGameProps {
  bestScore: number;
  muted: boolean;
  onSaveBestScore: (score: number) => void;
}

const ROUND_DURATION_SECONDS = 60;

export function WordScrambleGame({ bestScore, muted, onSaveBestScore }: WordScrambleGameProps) {
  const [phase, setPhase] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [deck, setDeck] = useState<ScrambleWordItem[]>(() => getShuffledScrambleDeck());
  const [wordIndex, setWordIndex] = useState(0);
  const [scrambled, setScrambled] = useState(() => scrambleWord(deck[0].word));
  const [revealedIndices, setRevealedIndices] = useState<number[]>([]);
  const [guess, setGuess] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [solvedCount, setSolvedCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_DURATION_SECONDS);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const currentItem = deck[wordIndex % deck.length];

  const loadWordAtIndex = useCallback((nextIdx: number, activeDeck: ScrambleWordItem[]) => {
    const item = activeDeck[nextIdx % activeDeck.length];
    setWordIndex(nextIdx);
    setScrambled(scrambleWord(item.word));
    setRevealedIndices([]);
    setGuess('');
  }, []);

  const startGame = useCallback(() => {
    const freshDeck = getShuffledScrambleDeck();
    setDeck(freshDeck);
    setScore(0);
    setStreak(0);
    setSolvedCount(0);
    setTimeLeft(ROUND_DURATION_SECONDS);
    setFeedback(null);
    loadWordAtIndex(0, freshDeck);
    setPhase('playing');
    soundFx.tap(muted);
  }, [loadWordAtIndex, muted]);

  useEffect(() => {
    if (phase !== 'playing') return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('gameover');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (score > bestScore) {
      onSaveBestScore(score);
    }
  }, [score, bestScore, onSaveBestScore]);

  function handleRevealHint() {
    if (phase !== 'playing') return;
    const nextIdx = revealNextHintIndex(currentItem.word, revealedIndices);
    if (nextIdx === null) return;
    soundFx.tap(muted);
    const updatedRevealed = [...revealedIndices, nextIdx];
    setRevealedIndices(updatedRevealed);

    // Pre-fill revealed prefix when player hasn't typed a conflicting word yet
    const prefix = currentItem.word
      .split('')
      .map((ch, idx) => (updatedRevealed.includes(idx) ? ch : ''))
      .join('');
    if (!guess.trim() || currentItem.word.startsWith(guess.trim().toUpperCase())) {
      setGuess(prefix);
    }
  }

  function handleSkipWord() {
    if (phase !== 'playing') return;
    soundFx.wrong(muted);
    setStreak(0);
    setFeedback({ text: `Skipped — word was ${currentItem.word}`, ok: false });
    loadWordAtIndex(wordIndex + 1, deck);
  }

  function handleSubmitGuess(e: FormEvent) {
    e.preventDefault();
    if (phase !== 'playing' || !guess.trim()) return;

    if (isScrambleGuessCorrect(guess, currentItem.word)) {
      const gained = calculateScramblePoints(
        currentItem.word.length,
        revealedIndices.length,
        streak,
      );
      const nextScore = score + gained;
      setScore(nextScore);
      setStreak((s) => s + 1);
      setSolvedCount((c) => c + 1);
      setTimeLeft((t) => Math.min(ROUND_DURATION_SECONDS, t + 5));
      setFeedback({ text: `Correct! +${gained} pts (+5s bonus)`, ok: true });
      soundFx.correct(muted);
      if (nextScore > bestScore) {
        onSaveBestScore(nextScore);
      }
      loadWordAtIndex(wordIndex + 1, deck);
    } else {
      setStreak(0);
      setFeedback({ text: 'Not quite — check the clue or use a 1-letter hint.', ok: false });
      soundFx.wrong(muted);
    }
  }

  return (
    <div className="border border-[#e2e8f0] bg-white p-4 dark:border-slate-700 dark:bg-[#1e293b]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#1e293b] dark:text-slate-100">
            Word Scramble
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Unscramble academic vocabulary against the clock.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono-tabular text-xs">
          <span>
            Score <strong className="text-[#1e293b] dark:text-slate-100">{score}</strong>
          </span>
          <span>
            Solved <strong className="text-[#2563eb] dark:text-blue-400">{solvedCount}</strong>
          </span>
          <span>
            Time <strong className="text-[#1e3a8a] dark:text-blue-300">{timeLeft}s</strong>
          </span>
        </div>
      </div>

      {phase === 'idle' ? (
        <div className="border border-[#e2e8f0] bg-[#eef2f6]/60 px-4 py-7 text-center dark:border-slate-700 dark:bg-[#0f172a]">
          <p className="font-mono-tabular text-xl font-bold tracking-[0.25em] text-[#1e3a8a] dark:text-blue-300">
            S T U D Y
          </p>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
            60-second run · +5s bonus per solved word · 1-letter hints available
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Start Word Scramble</span>
          </button>
        </div>
      ) : phase === 'gameover' ? (
        <div className="border border-[#e2e8f0] bg-[#eef2f6]/60 px-4 py-6 text-center dark:border-slate-700 dark:bg-[#0f172a]">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Time&apos;s Up
          </p>
          <p className="mt-1 font-mono-tabular text-2xl font-bold text-[#1e293b] dark:text-slate-100">
            {score} pts
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Words solved: {solvedCount} · Best: {Math.max(bestScore, score)} pts
          </p>
          <button
            type="button"
            onClick={startGame}
            className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Play Again</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="border border-[#e2e8f0] bg-[#eef2f6]/60 p-4 dark:border-slate-700 dark:bg-[#0f172a]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="font-semibold uppercase tracking-wide text-[#2563eb] dark:text-blue-400">
                {currentItem.category}
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {currentItem.word.length} letters · Streak {streak}
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-700 dark:text-slate-300">
              Clue: {currentItem.clue}
            </p>

            {/* Scrambled letter tiles */}
            <div
              aria-label={`Scrambled letters: ${scrambled}`}
              className="mt-3 flex flex-wrap justify-center gap-1.5"
            >
              {scrambled.split('').map((letter, idx) => (
                <button
                  key={`tile-${wordIndex}-${idx}-${letter}`}
                  type="button"
                  onClick={() => setGuess((prev) => `${prev}${letter}`)}
                  aria-label={`Add letter ${letter}`}
                  className="flex h-10 w-9 items-center justify-center rounded-[6px] border border-[#e2e8f0] bg-white font-mono-tabular text-base font-bold text-[#1e3a8a] hover:border-[#2563eb] dark:border-slate-700 dark:bg-[#1e293b] dark:text-blue-300"
                >
                  {letter}
                </button>
              ))}
            </div>

            {/* Revealed hint slots */}
            <div className="mt-3 flex flex-wrap justify-center gap-1">
              {currentItem.word.split('').map((letter, idx) => {
                const isRevealed = revealedIndices.includes(idx);
                return (
                  <span
                    key={`hint-slot-${idx}`}
                    className={`flex h-7 w-6 items-center justify-center border-b-2 font-mono-tabular text-xs font-bold ${
                      isRevealed
                        ? 'border-[#2563eb] text-[#1e3a8a] dark:border-blue-400 dark:text-blue-300'
                        : 'border-slate-300 text-slate-400 dark:border-slate-600'
                    }`}
                  >
                    {isRevealed ? letter : '_'}
                  </span>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmitGuess} className="flex items-center gap-2">
            <input
              type="text"
              value={guess}
              onChange={(e) => setGuess(e.target.value.toUpperCase())}
              placeholder="Type unscrambled word"
              aria-label="Enter unscrambled word"
              autoComplete="off"
              className="min-h-[42px] flex-1 rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-2 font-mono-tabular text-sm font-semibold uppercase tracking-wider text-[#1e293b] placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
            >
              Check
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRevealHint}
                disabled={revealedIndices.length >= currentItem.word.length}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b] hover:bg-[#eef2f6] disabled:opacity-50 dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-200"
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                <span>1-Letter Hint</span>
              </button>

              <button
                type="button"
                onClick={handleSkipWord}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-300"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Skip</span>
              </button>
            </div>

            {feedback ? (
              <p
                className={`text-xs font-medium ${
                  feedback.ok
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {feedback.text}
              </p>
            ) : null}
          </div>
        </div>
      )}

      <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Vocab Deck: {deck.length} words</span>
        <span className="font-mono-tabular">Best: {bestScore} pts</span>
      </div>
    </div>
  );
}
