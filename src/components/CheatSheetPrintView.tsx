import type { ChatMessage, Flashcard } from '../types/study';
import { buildRevisionCheatSheetData } from '../utils/studyLogic';

interface CheatSheetPrintViewProps {
  messages: ChatMessage[];
  flashcards: Flashcard[];
}

export function CheatSheetPrintView({ messages, flashcards }: CheatSheetPrintViewProps) {
  const sheet = buildRevisionCheatSheetData(messages, flashcards);

  return (
    <div
      id="studyloop-cheat-sheet"
      className="hidden bg-white p-8 text-slate-900 print:block"
    >
      <div className="border-b-2 border-slate-900 pb-4">
        <div className="flex items-baseline justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {sheet.title}
          </h1>
          <span className="text-xs font-medium text-slate-600">
            StudyLoop · {sheet.generatedDate}
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-600">
          Offline Revision Summary &amp; Flashcard Reference
        </p>
      </div>

      {sheet.studySummaries.length > 0 ? (
        <section className="mt-6">
          <h2 className="border-b border-slate-300 pb-1 text-sm font-bold uppercase tracking-wide text-slate-800">
            Key Summaries &amp; Explanations
          </h2>
          <div className="mt-3 space-y-3">
            {sheet.studySummaries.map((summary, idx) => (
              <div
                key={`print-sum-${idx}`}
                className="rounded-lg border border-slate-200 p-3 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap"
              >
                {summary}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-6">
        <h2 className="border-b border-slate-300 pb-1 text-sm font-bold uppercase tracking-wide text-slate-800">
          Flashcards ({sheet.flashcards.length})
        </h2>

        {sheet.flashcards.length === 0 ? (
          <p className="mt-3 text-xs text-slate-600">
            No flashcards saved yet. Generate flashcards in Study Chat to include them here.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-2.5">
            {sheet.flashcards.map((card, idx) => (
              <div
                key={`print-card-${card.id}`}
                className="break-inside-avoid rounded-lg border border-slate-300 p-3"
              >
                <div className="flex items-baseline justify-between gap-2 text-[11px] font-semibold text-slate-600">
                  <span>
                    #{idx + 1} · {card.topic}
                  </span>
                  <span>
                    {card.status === 'mastered'
                      ? 'Mastered'
                      : card.status === 'needs_review'
                        ? 'Needs Review'
                        : 'New'}
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold text-slate-900">{card.front}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">{card.back}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
