import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Play } from 'lucide-react';
import {
  getReflexComboMultiplier,
  getReflexTargetDurationMs,
} from '../../utils/breakGamesLogic';
import { soundFx } from '../../utils/sound';

interface ReflexTargetGameProps {
  bestScore: number;
  muted: boolean;
  onSaveBestScore: (score: number) => void;
}

export function ReflexTargetGame({
  bestScore,
  muted,
  onSaveBestScore,
}: ReflexTargetGameProps) {
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(30);
  const [activePadIndex, setActivePadIndex] = useState<number | null>(null);
  const [spawnToken, setSpawnToken] = useState(0);
  const [hits, setHits] = useState(0);
  const [misses, setMisses] = useState(0);

  const bestRef = useRef(bestScore);
  bestRef.current = bestScore;

  const spawnNextTarget = useCallback((avoidIdx: number | null) => {
    let nextIdx = Math.floor(Math.random() * 16);
    if (avoidIdx !== null && nextIdx === avoidIdx) {
      nextIdx = (avoidIdx + 5) % 16;
    }
    setActivePadIndex(nextIdx);
    setSpawnToken((t) => t + 1);
  }, []);

  useEffect(() => {
    if (!running) return;

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setActivePadIndex(null);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running]);

  const targetWindowMs = getReflexTargetDurationMs(combo);

  // Target shrinks away if not tapped within its active window
  useEffect(() => {
    if (!running || activePadIndex === null) return;

    const expireTimer = window.setTimeout(() => {
      setCombo(0);
      setMisses((m) => m + 1);
      spawnNextTarget(activePadIndex);
    }, targetWindowMs);

    return () => window.clearTimeout(expireTimer);
  }, [running, activePadIndex, spawnToken, targetWindowMs, spawnNextTarget]);

  useEffect(() => {
    if (!running && score > bestRef.current) {
      onSaveBestScore(score);
    }
  }, [running, score, onSaveBestScore]);

  function startReflexGame() {
    setScore(0);
    setCombo(0);
    setHits(0);
    setMisses(0);
    setTimeLeft(30);
    setRunning(true);
    spawnNextTarget(null);
    soundFx.tap(muted);
  }

  function handleTapPad(index: number) {
    if (!running) return;
    if (index === activePadIndex) {
      const nextCombo = combo + 1;
      const multiplier = getReflexComboMultiplier(nextCombo);
      const nextScore = score + 10 * multiplier;
      setCombo(nextCombo);
      setScore(nextScore);
      setHits((h) => h + 1);
      soundFx.combo(nextCombo, muted);

      if (nextScore > bestRef.current) {
        onSaveBestScore(nextScore);
      }
      spawnNextTarget(index);
    } else {
      setCombo(0);
      setMisses((m) => m + 1);
      soundFx.wrong(muted);
    }
  }

  const multiplier = getReflexComboMultiplier(combo);

  return (
    <div className="border border-[#e2e8f0] bg-white p-4 dark:border-slate-700 dark:bg-[#1e293b]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#1e293b] dark:text-slate-100">
            Reflex Target Tap
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Tap targets before they shrink away to build combo multipliers.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono-tabular text-xs">
          <span>
            Score <strong className="text-[#1e293b] dark:text-slate-100">{score}</strong>
          </span>
          <span>
            Combo <strong className="text-[#2563eb] dark:text-blue-400">x{multiplier}</strong>
          </span>
          <span>
            Time <strong className="text-[#1e3a8a] dark:text-blue-300">{timeLeft}s</strong>
          </span>
        </div>
      </div>

      <div className="mx-auto grid max-w-sm grid-cols-4 gap-2">
        {Array.from({ length: 16 }, (_, idx) => {
          const isTarget = running && activePadIndex === idx;
          return (
            <button
              key={`pad-${idx}`}
              type="button"
              disabled={!running}
              onClick={() => handleTapPad(idx)}
              aria-label={isTarget ? `Active target pad ${idx + 1}` : `Reflex pad ${idx + 1}`}
              className={`relative flex aspect-square min-h-[56px] items-center justify-center overflow-hidden rounded-[8px] border transition-colors ${
                isTarget
                  ? 'border-[#1d4ed8] bg-[#dbeafe] dark:border-blue-500 dark:bg-slate-800'
                  : 'border-[#e2e8f0] bg-[#eef2f6] text-slate-400 dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-600'
              }`}
            >
              {isTarget ? (
                <span
                  key={`shrink-${spawnToken}`}
                  style={{ animationDuration: `${targetWindowMs}ms` }}
                  className="reflex-shrink-target flex h-11 w-11 items-center justify-center rounded-full bg-[#2563eb] text-white"
                >
                  <Crosshair className="h-5 w-5" aria-hidden="true" />
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono-tabular text-xs text-slate-600 dark:text-slate-400">
          Hits: {hits} · Missed: {misses} · Best: {bestScore}
        </p>
        <button
          type="button"
          onClick={startReflexGame}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{running ? 'Restart 30s Run' : timeLeft === 0 ? 'Play Again' : 'Start 30s Run'}</span>
        </button>
      </div>
    </div>
  );
}
