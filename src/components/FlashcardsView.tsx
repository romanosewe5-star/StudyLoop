import { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { Flashcard } from '../types/study';
import { FLASHCARD_UNLOCK_THRESHOLD } from '../utils/studyLogic';

interface FlashcardsViewProps {
  cards: Flashcard[];
  reviewedCount: number;
  onMarkCard: (cardId: string, status: 'needs_review' | 'mastered') => void;
  onAddCard: (front: string, back: string, topic: string) => void;
  onDeleteCard: (cardId: string) => void;
  onGoToChat: () => void;
  onDownloadCheatSheet: () => void;
}

type DeckFilter = 'all' | 'needs_review' | 'mastered';

export function FlashcardsView({
  cards,
  reviewedCount,
  onMarkCard,
  onAddCard,
  onDeleteCard,
  onGoToChat,
  onDownloadCheatSheet,
}: FlashcardsViewProps) {
  const [filter, setFilter] = useState<DeckFilter>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [frontInput, setFrontInput] = useState('');
  const [backInput, setBackInput] = useState('');
  const [topicInput, setTopicInput] = useState('');

  const filteredCards = useMemo(() => {
    if (filter === 'needs_review') {
      return cards.filter((c) => c.status === 'needs_review' || c.status === 'new');
    }
    if (filter === 'mastered') {
      return cards.filter((c) => c.status === 'mastered');
    }
    return cards;
  }, [cards, filter]);

  const safeIndex = filteredCards.length > 0 ? Math.min(currentIndex, filteredCards.length - 1) : 0;
  const activeCard = filteredCards[safeIndex] ?? null;
  const masteredCount = cards.filter((c) => c.status === 'mastered').length;
  const needsReviewCount = cards.filter((c) => c.status === 'needs_review').length;

  function goToCard(nextIndex: number) {
    if (filteredCards.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((nextIndex + filteredCards.length) % filteredCards.length);
  }

  function handleGrade(status: 'needs_review' | 'mastered') {
    if (!activeCard) return;
    onMarkCard(activeCard.id, status);
    setIsFlipped(false);
    if (filteredCards.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % filteredCards.length);
    }
  }

  function handleCreateCard(e: React.FormEvent) {
    e.preventDefault();
    if (!frontInput.trim() || !backInput.trim()) return;
    onAddCard(frontInput.trim(), backInput.trim(), topicInput.trim() || 'Custom Note');
    setFrontInput('');
    setBackInput('');
    setTopicInput('');
    setShowAddForm(false);
    setFilter('all');
    setIsFlipped(false);
  }

  return (
    <section
      aria-label="Flashcards"
      className="flex w-full flex-col divide-y divide-[#e2e8f0] dark:divide-slate-800"
    >
      {/* Flat Header & Deck Stats */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white px-4 py-3 dark:bg-[#1e293b]">
        <div>
          <h2 className="text-base font-bold text-[#1e293b] dark:text-slate-100">
            Flashcard Deck
          </h2>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            <span className="tabular-nums">{cards.length} cards</span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{masteredCount} mastered</span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">{needsReviewCount} needs review</span>
            <span aria-hidden="true"> · </span>
            <span className="tabular-nums">
              Break unlock: {Math.min(reviewedCount, FLASHCARD_UNLOCK_THRESHOLD)}/{FLASHCARD_UNLOCK_THRESHOLD}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDownloadCheatSheet}
            className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5 text-[#2563eb] dark:text-blue-400" aria-hidden="true" />
            <span>Download Cheat Sheet</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex min-h-[38px] items-center gap-1 whitespace-nowrap rounded-[8px] border border-[#e2e8f0] bg-white px-3 py-1.5 text-xs font-semibold text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add Card</span>
          </button>
          <button
            type="button"
            onClick={onGoToChat}
            className="inline-flex min-h-[38px] items-center whitespace-nowrap rounded-[8px] bg-[#2563eb] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            Generate from Notes
          </button>
        </div>
      </div>

      {/* Inline Add Card Form */}
      {showAddForm ? (
        <form
          onSubmit={handleCreateCard}
          className="grid gap-3 bg-white px-4 py-3 dark:bg-[#1e293b]"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="fc-topic" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Subject / Topic
              </label>
              <input
                id="fc-topic"
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="e.g. Organic Chemistry"
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-[#eef2f6] px-3 py-2 text-sm text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="fc-front" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Front (Question / Term)
              </label>
              <input
                id="fc-front"
                type="text"
                required
                value={frontInput}
                onChange={(e) => setFrontInput(e.target.value)}
                placeholder="Enter question or key term"
                className="w-full rounded-[8px] border border-[#e2e8f0] bg-[#eef2f6] px-3 py-2 text-sm text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
              />
            </div>
          </div>
          <div>
            <label htmlFor="fc-back" className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400">
              Back (Answer / Definition)
            </label>
            <textarea
              id="fc-back"
              required
              rows={2}
              value={backInput}
              onChange={(e) => setBackInput(e.target.value)}
              placeholder="Enter clear explanation"
              className="w-full rounded-[8px] border border-[#e2e8f0] bg-[#eef2f6] px-3 py-2 text-sm text-[#1e293b] focus:border-[#2563eb] focus:outline-none dark:border-slate-700 dark:bg-[#0f172a] dark:text-slate-100"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="rounded-[8px] px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-[#eef2f6] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-[8px] bg-[#2563eb] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
            >
              Save Flashcard
            </button>
          </div>
        </form>
      ) : null}

      {/* Filter Bar & 3D Card Stage */}
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4">
        <div className="flex items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter flashcards"
            className="inline-flex border border-[#e2e8f0] bg-white p-0.5 rounded-[8px] dark:border-slate-700 dark:bg-[#1e293b]"
          >
            {(
              [
                { id: 'all', label: 'All Cards' },
                { id: 'needs_review', label: 'Needs Review' },
                { id: 'mastered', label: 'Got It' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setFilter(item.id);
                  setCurrentIndex(0);
                  setIsFlipped(false);
                }}
                className={`whitespace-nowrap rounded-[6px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                  filter === item.id
                    ? 'bg-[#2563eb] text-white'
                    : 'text-slate-600 hover:text-[#1e293b] dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {filteredCards.length > 0 ? (
            <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
              Card {safeIndex + 1} of {filteredCards.length}
            </span>
          ) : null}
        </div>

        {activeCard ? (
          <div className="flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => setIsFlipped((prev) => !prev)}
              aria-label={isFlipped ? 'Flip flashcard to question' : 'Flip flashcard to reveal answer'}
              className="perspective-1000 w-full cursor-pointer text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2563eb]"
            >
              <div
                className={`transform-style-3d relative min-h-[240px] w-full transition-transform duration-500 sm:min-h-[270px] ${
                  isFlipped ? 'rotate-y-180' : ''
                }`}
              >
                {/* Front Face */}
                <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-[8px] border border-[#e2e8f0] bg-white p-5 dark:border-slate-700 dark:bg-[#1e293b] sm:p-6">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>
                      {activeCard.topic}
                      <span aria-hidden="true"> · </span>
                      {activeCard.status === 'mastered'
                        ? 'Mastered'
                        : activeCard.status === 'needs_review'
                          ? 'Needs Review'
                          : 'New Card'}
                    </span>
                    <span>Tap to flip</span>
                  </div>

                  <div className="my-auto py-4 text-center">
                    <p className="text-lg font-semibold leading-snug text-[#1e293b] dark:text-slate-100 sm:text-xl">
                      {activeCard.front}
                    </p>
                  </div>

                  <div className="text-center text-xs font-medium text-[#2563eb] dark:text-blue-400">
                    Question · Click or tap to reveal answer
                  </div>
                </div>

                {/* Back Face */}
                <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-[8px] border border-[#2563eb] bg-[#dbeafe] p-5 dark:border-blue-500 dark:bg-[#1d4ed8] sm:p-6">
                  <div className="flex items-center justify-between text-xs text-[#1e3a8a] dark:text-blue-100">
                    <span>{activeCard.topic} · Answer</span>
                    <span>Tap to flip back</span>
                  </div>

                  <div className="my-auto py-4 text-center">
                    <p className="text-base font-medium leading-relaxed text-[#1e293b] dark:text-white sm:text-lg">
                      {activeCard.back}
                    </p>
                  </div>

                  <div className="text-center text-xs text-[#1e3a8a]/80 dark:text-blue-100">
                    Rate your recall below
                  </div>
                </div>
              </div>
            </button>

            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => goToCard(safeIndex - 1)}
                  disabled={filteredCards.length <= 1}
                  aria-label="Previous flashcard"
                  className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#e2e8f0] bg-white text-[#1e293b] hover:bg-[#eef2f6] disabled:opacity-40 dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => goToCard(safeIndex + 1)}
                  disabled={filteredCards.length <= 1}
                  aria-label="Next flashcard"
                  className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#e2e8f0] bg-white text-[#1e293b] hover:bg-[#eef2f6] disabled:opacity-40 dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteCard(activeCard.id)}
                  aria-label={`Delete flashcard ${activeCard.front}`}
                  className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#e2e8f0] bg-white text-slate-500 hover:border-rose-400 hover:text-rose-600 dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-400 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleGrade('needs_review')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[#e2e8f0] bg-white px-3.5 py-2 text-xs font-semibold text-[#1e293b] hover:bg-[#eef2f6] dark:border-slate-700 dark:bg-[#1e293b] dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Needs Review</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleGrade('mastered')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 whitespace-nowrap rounded-[8px] bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Got It</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-[8px] border border-[#e2e8f0] bg-white p-8 text-center dark:border-slate-700 dark:bg-[#1e293b]">
            <p className="text-sm font-semibold text-[#1e293b] dark:text-slate-100">
              No flashcards match this filter yet.
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Switch filters or ask StudyLoop AI in Chats to generate flashcards from your notes.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
