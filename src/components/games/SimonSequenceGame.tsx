import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import {
  evaluateSimonInput,
  nextSimonSequence,
  SIMON_TILES,
  type SimonColorId,
} from '../../utils/breakGamesLogic';
import { playTone, soundFx } from '../../utils/sound';

interface SimonSequenceGameProps {
  bestRound: number;
  muted: boolean;
  onSaveBestRound: (round: number) => void;
}

type SimonPhase = 'idle' | 'showing' | 'input' | 'gameover';

export function SimonSequenceGame({
  bestRound,
  muted,
  onSaveBestRound,
}: SimonSequenceGameProps) {
  const [phase, setPhase] = useState<SimonPhase>('idle');
  const [sequence, setSequence] = useState<SimonColorId[]>([]);
  const [inputIndex, setInputIndex] = useState(0);
  const [litTile, setLitTile] = useState<SimonColorId | null>(null);
  const [clearedRound, setClearedRound] = useState(0);
  const timeoutsRef = useRef<number[]>([]);

  const clearPendingTimers = useCallback(() => {
    for (const id of timeoutsRef.current) {
      window.clearTimeout(id);
    }
    timeoutsRef.current = [];
  }, []);

  useEffect(() => {
    return () => clearPendingTimers();
  }, [clearPendingTimers]);

  const playSequence = useCallback(
    (seq: SimonColorId[]) => {
      clearPendingTimers();
      setPhase('showing');
      setInputIndex(0);
      setLitTile(null);

      const stepGapMs = 540;
      const flashDurationMs = 320;

      seq.forEach((tileId, idx) => {
        const startDelay = 300 + idx * stepGapMs;
        const tOn = window.setTimeout(() => {
          setLitTile(tileId);
          const meta = SIMON_TILES[tileId];
          playTone(meta.freq, 220, 'sine', 0.06, muted);
        }, startDelay);

        const tOff = window.setTimeout(() => {
          setLitTile(null);
        }, startDelay + flashDurationMs);

        timeoutsRef.current.push(tOn, tOff);
      });

      const doneDelay = 320 + seq.length * stepGapMs;
      const tDone = window.setTimeout(() => {
        setLitTile(null);
        setPhase('input');
      }, doneDelay);
      timeoutsRef.current.push(tDone);
    },
    [clearPendingTimers, muted],
  );

  const startSimonGame = useCallback(() => {
    const firstSeq = nextSimonSequence([]);
    setSequence(firstSeq);
    setClearedRound(0);
    playSequence(firstSeq);
  }, [playSequence]);

  const handleTilePress = useCallback(
    (tileId: SimonColorId) => {
      if (phase !== 'input') return;

      const meta = SIMON_TILES[tileId];
      setLitTile(tileId);
      playTone(meta.freq, 180, 'sine', 0.06, muted);
      const flashOff = window.setTimeout(() => {
        setLitTile((curr) => (curr === tileId ? null : curr));
      }, 180);
      timeoutsRef.current.push(flashOff);

      const outcome = evaluateSimonInput(sequence, inputIndex, tileId);

      if (outcome === 'mismatch') {
        soundFx.wrong(muted);
        clearPendingTimers();
        setLitTile(null);
        setPhase('gameover');
        return;
      }

      if (outcome === 'match') {
        setInputIndex((i) => i + 1);
        return;
      }

      // Round complete
      const roundCleared = sequence.length;
      setClearedRound(roundCleared);
      if (roundCleared > bestRound) {
        onSaveBestRound(roundCleared);
      }
      soundFx.correct(muted);

      const nextSeq = nextSimonSequence(sequence);
      setSequence(nextSeq);
      const pauseTimer = window.setTimeout(() => {
        playSequence(nextSeq);
      }, 420);
      timeoutsRef.current.push(pauseTimer);
    },
    [
      phase,
      muted,
      sequence,
      inputIndex,
      clearPendingTimers,
      bestRound,
      onSaveBestRound,
      playSequence,
    ],
  );

  useEffect(() => {
    if (phase !== 'input') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleTilePress((Number(e.key) - 1) as SimonColorId);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleTilePress]);

  const currentRound = sequence.length || 1;
  const statusLabel =
    phase === 'idle'
      ? 'Press Start to watch Round 1'
      : phase === 'showing'
        ? `Watch pattern (${sequence.length} steps)...`
        : phase === 'input'
          ? `Your turn — step ${inputIndex + 1} of ${sequence.length}`
          : `Pattern missed on Round ${currentRound}`;

  return (
    <div className="border border-[#e2e8f0] bg-white p-4 dark:border-slate-700 dark:bg-[#1e293b]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#1e293b] dark:text-slate-100">
            Simon Sequence
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Watch the lit tiles and repeat the growing pattern from memory.
          </p>
        </div>

        <div className="flex items-center gap-3 font-mono-tabular text-xs">
          <span>
            Round <strong className="text-[#1e293b] dark:text-slate-100">{phase === 'idle' ? 0 : currentRound}</strong>
          </span>
          <span>
            Best <strong className="text-[#2563eb] dark:text-blue-400">{bestRound}</strong>
          </span>
        </div>
      </div>

      <div className="mb-3 border border-[#e2e8f0] bg-[#eef2f6]/70 px-3 py-2 text-center text-xs font-semibold text-[#1e3a8a] dark:border-slate-700 dark:bg-[#0f172a] dark:text-blue-300">
        {statusLabel}
      </div>

      <div className="mx-auto grid max-w-xs grid-cols-2 gap-3">
        {SIMON_TILES.map((tile) => {
          const isLit = litTile === tile.id;
          return (
            <button
              key={`simon-${tile.id}`}
              type="button"
              disabled={phase !== 'input'}
              onClick={() => handleTilePress(tile.id)}
              aria-label={`Simon ${tile.label} tile (${tile.keyHint})`}
              aria-pressed={isLit}
              className={`flex aspect-square min-h-[96px] flex-col items-center justify-center rounded-[8px] border-2 transition-transform duration-100 active:scale-95 ${
                isLit ? `${tile.activeClass} scale-[1.03]` : tile.idleClass
              } ${phase !== 'input' && !isLit ? 'opacity-80' : 'opacity-100'}`}
            >
              <span className="text-sm font-bold">{tile.label}</span>
              <span className="mt-1 font-mono-tabular text-[11px] opacity-85">
                Key {tile.keyHint}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono-tabular text-xs text-slate-600 dark:text-slate-400">
          {phase === 'gameover'
            ? `Cleared ${clearedRound} ${clearedRound === 1 ? 'round' : 'rounds'}`
            : `Best Streak: ${bestRound} ${bestRound === 1 ? 'round' : 'rounds'}`}
        </p>

        <button
          type="button"
          onClick={startSimonGame}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
        >
          {phase === 'gameover' ? (
            <>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Play Again</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{phase === 'idle' ? 'Start Pattern' : 'Restart'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
