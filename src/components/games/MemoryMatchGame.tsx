import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { createMemoryDeck, type MemoryCard } from '../../utils/studyLogic';
import { soundFx } from '../../utils/sound';

interface MemoryMatchGameProps {
  bestMoves: number | null;
  muted: boolean;
  onSaveBestMoves: (moves: number) => void;
}

export function MemoryMatchGame({
  bestMoves,
  muted,
  onSaveBestMoves,
}: MemoryMatchGameProps) {
  const [memoryRound, setMemoryRound] = useState(1);
  const [deck, setDeck] = useState<MemoryCard[]>(() => createMemoryDeck(1));
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [isCheckingPair, setIsCheckingPair] = useState(false);

  const allMatched = deck.length > 0 && deck.every((card) => card.matched);

  function startMemoryRound(roundNum: number) {
    setMemoryRound(roundNum);
    setDeck(createMemoryDeck(roundNum));
    setFlippedIds([]);
    setMoves(0);
    setIsCheckingPair(false);
  }

  function handleFlipMemoryCard(card: MemoryCard) {
    if (isCheckingPair || card.flipped || card.matched) return;
    soundFx.tap(muted);

    const updatedDeck = deck.map((c) => (c.id === card.id ? { ...c, flipped: true } : c));
    const nextFlipped = [...flippedIds, card.id];
    setDeck(updatedDeck);
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setMoves((m) => m + 1);
      setIsCheckingPair(true);
      const [firstId, secondId] = nextFlipped;
      const firstCard = updatedDeck.find((c) => c.id === firstId);
      const secondCard = updatedDeck.find((c) => c.id === secondId);

      if (firstCard && secondCard && firstCard.pairId === secondCard.pairId) {
        soundFx.correct(muted);
        const matchedDeck = updatedDeck.map((c) =>
          c.id === firstId || c.id === secondId ? { ...c, matched: true } : c,
        );
        setDeck(matchedDeck);
        setFlippedIds([]);
        setIsCheckingPair(false);

        if (matchedDeck.every((c) => c.matched)) {
          soundFx.victory(muted);
          const totalMoves = moves + 1;
          if (bestMoves === null || totalMoves < bestMoves) {
            onSaveBestMoves(totalMoves);
          }
        }
      } else {
        window.setTimeout(() => {
          setDeck((prev) =>
            prev.map((c) =>
              c.id === firstId || c.id === secondId ? { ...c, flipped: false } : c,
            ),
          );
          setFlippedIds([]);
          setIsCheckingPair(false);
        }, 620);
      }
    }
  }

  return (
    <div className="border border-[#e2e8f0] bg-white p-4 dark:border-slate-700 dark:bg-[#1e293b]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-[#1e293b] dark:text-slate-100">
            Memory Card Match — Round {memoryRound}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Match all study icon pairs across 12, 16, or 20-card grids.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => startMemoryRound(r)}
              className={`rounded-[6px] px-2.5 py-1 text-xs font-semibold ${
                memoryRound === r
                  ? 'bg-[#2563eb] text-white'
                  : 'border border-[#e2e8f0] text-slate-700 hover:bg-[#eef2f6] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              R{r}
            </button>
          ))}
          <button
            type="button"
            onClick={() => startMemoryRound(memoryRound)}
            aria-label="Restart memory round"
            className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#e2e8f0] text-slate-600 hover:bg-[#eef2f6] dark:border-slate-700 dark:text-slate-300"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className={`mx-auto grid gap-2 ${
          memoryRound === 3 ? 'max-w-lg grid-cols-4 sm:grid-cols-5' : 'max-w-sm grid-cols-4'
        }`}
      >
        {deck.map((card, idx) => {
          const revealed = card.flipped || card.matched;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlipMemoryCard(card)}
              disabled={revealed}
              aria-label={revealed ? `${card.label}` : `Hidden study tile ${idx + 1}`}
              className={`flex aspect-square min-h-[56px] items-center justify-center rounded-[8px] border text-2xl transition-transform duration-150 ${
                card.matched
                  ? 'border-[#2563eb] bg-[#dbeafe] dark:border-blue-500 dark:bg-[#1d4ed8]/35'
                  : card.flipped
                    ? 'border-[#2563eb] bg-white dark:bg-[#0f172a]'
                    : 'border-[#e2e8f0] bg-[#eef2f6] hover:border-[#2563eb] dark:border-slate-700 dark:bg-[#0f172a]'
              }`}
            >
              {revealed ? (
                <span aria-hidden="true">{card.symbol}</span>
              ) : (
                <span className="font-mono-tabular text-xs font-bold text-slate-400 dark:text-slate-500">
                  ?
                </span>
              )}
            </button>
          );
        })}
      </div>

      {allMatched ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#2563eb]/40 bg-[#dbeafe] p-3 dark:bg-[#1d4ed8]/25">
          <div>
            <p className="text-xs font-bold text-[#1e3a8a] dark:text-blue-200">
              Round {memoryRound} Cleared in {moves} moves!
            </p>
          </div>
          <button
            type="button"
            onClick={() => startMemoryRound(memoryRound < 3 ? memoryRound + 1 : 1)}
            className="rounded-[8px] bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            {memoryRound < 3 ? `Start Round ${memoryRound + 1}` : 'Play Round 1 Again'}
          </button>
        </div>
      ) : null}

      <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span className="font-mono-tabular">Moves: {moves}</span>
        <span className="font-mono-tabular">
          {bestMoves !== null ? `Best: ${bestMoves} moves` : 'No record yet'}
        </span>
      </div>
    </div>
  );
}
