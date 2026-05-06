'use client';

import type { Issue } from '@/lib/types';
import CorpusSearch from './CorpusSearch';
import SuggestionCard from './SuggestionCard';

type Props = {
  issues: Issue[];
  onAccept: (id: string) => void;
  onGenerateFix: (id: string) => void;
  generatingIssueId: string | null;
  onDismiss: (id: string) => void;
  hasChecked: boolean;
};

const TABS = [
  { id: 'hallucination', label: 'Hallucinations' },
  { id: 'attribution', label: 'Attribution' },
  { id: 'formatting', label: 'Formatting' },
  { id: 'claim', label: 'Claims' },
];

export default function SuggestionsPanel({
  issues,
  onAccept,
  onGenerateFix,
  generatingIssueId,
  onDismiss,
  hasChecked,
}: Props) {
  return (
    <aside className="w-[360px] border-l border-neutral-200 bg-[#fafafa] h-full flex flex-col">
      <CorpusSearch />

      <div className="px-6 pt-6 pb-4 border-b border-neutral-200">
        <div className="flex items-center gap-2.5 mb-4">
          <h2 className="text-[15px] font-semibold text-[#1a1a2e]">
            Suggestions
          </h2>
          <span className="text-[11px] font-medium bg-[#1a1a2e] text-white px-2 py-0.5 rounded-full min-w-[20px] text-center">
            {issues.length}
          </span>
        </div>

        <div className="flex items-center gap-1 flex-wrap text-[11.5px]">
          {TABS.map((t, i) => (
            <div key={t.id} className="flex items-center gap-1">
              <span className="text-[#1a1a2e] font-medium hover:underline cursor-pointer">
                {t.label}
              </span>
              {i < TABS.length - 1 ? (
                <span className="text-neutral-300">·</span>
              ) : null}
            </div>
          ))}
          <span className="text-neutral-300">·</span>
          <div className="flex items-center gap-1">
            <span className="text-neutral-400">Style</span>
            <span className="text-[9px] uppercase tracking-wider text-neutral-400 bg-neutral-200 px-1.5 py-[1px] rounded">
              soon
            </span>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto scrollable px-5 py-5 space-y-3">
        {!hasChecked ? (
          <div className="text-[13px] text-neutral-500 text-center pt-10 leading-[1.5] px-2">
            Click <span className="font-medium text-[#1a1a2e]">Check paper</span> to
            run the citation verifier.
          </div>
        ) : issues.length === 0 ? (
          <div className="text-[13px] text-neutral-500 text-center pt-10 leading-[1.5]">
            No verification issues remain in this paragraph.
          </div>
        ) : (
          issues.map((issue) => (
            <SuggestionCard
              key={issue.id}
              issue={issue}
              onAccept={onAccept}
              onGenerateFix={onGenerateFix}
              generatingFix={generatingIssueId === issue.id}
              onDismiss={onDismiss}
            />
          ))
        )}
      </div>
    </aside>
  );
}
