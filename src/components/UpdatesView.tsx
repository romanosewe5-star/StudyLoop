import { BellRing, UserPlus } from 'lucide-react';
import type {
  Flashcard,
  QuizChallengePayload,
  QuizQuestion,
  StudyFriend,
  UpdatesSubTab,
  UserProfile,
} from '../types/study';
import { buildWhatsAppNudgeUrl } from '../utils/studyLogic';
import { FlashcardsView } from './FlashcardsView';
import { QuickQuizView } from './QuickQuizView';

interface UpdatesViewProps {
  subTab: UpdatesSubTab;
  onSelectSubTab: (subTab: UpdatesSubTab) => void;
  cards: Flashcard[];
  reviewedCount: number;
  questions: QuizQuestion[];
  bestScorePct: number;
  muted: boolean;
  profile: UserProfile;
  friends: StudyFriend[];
  streakDays: number;
  incomingChallenge: QuizChallengePayload | null;
  onDismissChallenge: () => void;
  onMarkCard: (cardId: string, status: 'needs_review' | 'mastered') => void;
  onAddCard: (front: string, back: string, topic: string) => void;
  onDeleteCard: (cardId: string) => void;
  onCompleteQuiz: (correct: number, total: number, percentage: number) => void;
  onGoToChat: () => void;
  onGoToGames: () => void;
  onGoToContacts: () => void;
  onDownloadCheatSheet: () => void;
}

export function UpdatesView({
  subTab,
  onSelectSubTab,
  cards,
  reviewedCount,
  questions,
  bestScorePct,
  muted,
  profile,
  friends,
  streakDays,
  incomingChallenge,
  onDismissChallenge,
  onMarkCard,
  onAddCard,
  onDeleteCard,
  onCompleteQuiz,
  onGoToChat,
  onGoToGames,
  onGoToContacts,
  onDownloadCheatSheet,
}: UpdatesViewProps) {
  const appUrl =
    typeof window !== 'undefined' ? window.location.origin : 'https://studyloop.app';

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#eef2f6] dark:bg-[#0f172a]">
      {/* Sub-navigation bar inside Updates for Flashcards vs Quick Quiz */}
      <div className="grid h-11 shrink-0 grid-cols-2 border-b border-[#e2e8f0] bg-white dark:border-slate-800 dark:bg-[#1e293b]">
        <button
          type="button"
          onClick={() => onSelectSubTab('flashcards')}
          className={`flex h-full items-center justify-center border-b-[3px] text-xs font-semibold transition-colors ${
            subTab === 'flashcards'
              ? 'border-[#2563eb] text-[#2563eb] dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-slate-600 hover:text-[#1e293b] dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Flashcards ({cards.length})
        </button>
        <button
          type="button"
          onClick={() => onSelectSubTab('quiz')}
          className={`flex h-full items-center justify-center border-b-[3px] text-xs font-semibold transition-colors ${
            subTab === 'quiz'
              ? 'border-[#2563eb] text-[#2563eb] dark:border-blue-400 dark:text-blue-400'
              : 'border-transparent text-slate-600 hover:text-[#1e293b] dark:text-slate-400 dark:hover:text-slate-100'
          }`}
        >
          Quick Quiz ({questions.length})
        </button>
      </div>

      {/* WhatsApp Updates-Style Daily Streak Nudge Strip */}
      <div className="shrink-0 border-b border-[#e2e8f0] bg-white px-4 py-2 dark:border-slate-800 dark:bg-[#1e293b]/70">
        {friends.length === 0 ? (
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-slate-600 dark:text-slate-400">
              Daily Streak Nudges · Add study friends to remind them to take a quick quiz today.
            </span>
            <button
              type="button"
              onClick={onGoToContacts}
              className="inline-flex shrink-0 items-center gap-1 rounded-[6px] border border-[#e2e8f0] bg-[#eef2f6] px-2.5 py-1 text-[11px] font-semibold text-[#1e3a8a] hover:bg-[#dbeafe] dark:border-slate-700 dark:bg-[#0f172a] dark:text-blue-300"
            >
              <UserPlus className="h-3 w-3" aria-hidden="true" />
              <span>Add Friend</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto py-0.5">
            <span className="shrink-0 text-[11px] font-bold uppercase tracking-wide text-[#1e3a8a] dark:text-blue-400">
              Streak Nudge:
            </span>
            {friends.map((friend) => {
              const nudgeUrl = buildWhatsAppNudgeUrl(
                friend.name,
                friend.phoneNumber,
                profile,
                streakDays,
                appUrl,
              );
              const initials =
                friend.name
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase() ?? '')
                  .join('') || 'SF';

              return (
                <div
                  key={`update-nudge-${friend.id}`}
                  className="inline-flex shrink-0 items-center gap-2 rounded-[8px] border border-[#e2e8f0] bg-[#eef2f6]/70 px-2 py-1 dark:border-slate-700 dark:bg-[#0f172a]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#1e3a8a] text-[10px] font-bold text-white">
                    {initials}
                  </span>
                  <span className="max-w-[110px] truncate text-xs font-medium text-[#1e293b] dark:text-slate-100">
                    {friend.name}
                  </span>
                  <a
                    href={nudgeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Nudge ${friend.name} via WhatsApp`}
                    className="inline-flex items-center gap-1 rounded-[6px] bg-[#2563eb] px-2 py-1 text-[11px] font-semibold text-white hover:bg-[#1d4ed8]"
                  >
                    <BellRing className="h-3 w-3" aria-hidden="true" />
                    <span>Nudge</span>
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {subTab === 'flashcards' ? (
          <FlashcardsView
            cards={cards}
            reviewedCount={reviewedCount}
            onMarkCard={onMarkCard}
            onAddCard={onAddCard}
            onDeleteCard={onDeleteCard}
            onGoToChat={onGoToChat}
            onDownloadCheatSheet={onDownloadCheatSheet}
          />
        ) : (
          <QuickQuizView
            questions={questions}
            bestScorePct={bestScorePct}
            muted={muted}
            profile={profile}
            friends={friends}
            incomingChallenge={incomingChallenge}
            onDismissChallenge={onDismissChallenge}
            onCompleteQuiz={onCompleteQuiz}
            onGoToChat={onGoToChat}
            onGoToGames={onGoToGames}
          />
        )}
      </div>
    </div>
  );
}
