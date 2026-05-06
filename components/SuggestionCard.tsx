'use client';

import type { Issue } from '@/lib/types';

const TYPE_LABEL: Record<Issue['type'], string> = {
  hallucination: 'Verification verdict',
  attribution: 'Verification verdict',
  formatting: 'Verification verdict',
  claim: 'Verification verdict',
};

const BORDER_COLOR: Record<Issue['color'], string> = {
  red: 'border-l-[#e5484d]',
  orange: 'border-l-[#f76b15]',
  yellow: 'border-l-[#ffb224]',
  blue: 'border-l-[#1a1a2e]',
};

type Props = {
  issue: Issue;
  onAccept: (id: string) => void;
  onGenerateFix: (id: string) => void;
  generatingFix: boolean;
  onDismiss: (id: string) => void;
};

export default function SuggestionCard({
  issue,
  onAccept,
  onGenerateFix,
  generatingFix,
  onDismiss,
}: Props) {
  const [primaryPaper, ...otherPapers] = issue.relatedPapers ?? [];

  return (
    <div
      className={`bg-white border border-neutral-200 ${BORDER_COLOR[issue.color]} border-l-[2px] rounded-[10px] p-4 transition-shadow duration-150 hover:shadow-[0_1px_6px_rgba(26,26,46,0.05)]`}
    >
      <div className="text-[10px] tracking-[0.1em] uppercase text-neutral-500 font-medium mb-1.5">
        {TYPE_LABEL[issue.type]}
      </div>

      <p className="text-[14px] leading-[1.4] text-[#1a1a2e] font-medium mb-2">
        {issue.explanation}
      </p>

      <div className="text-[13px] font-doc italic text-neutral-700 leading-[1.4] mb-2 line-clamp-2">
        &ldquo;{issue.excerpt}&rdquo;
      </div>

      {primaryPaper ? (
        <div className="mb-3 bg-neutral-50 rounded-[8px] border border-neutral-200 px-3 py-3">
          <div className="text-[9px] tracking-[0.1em] uppercase text-neutral-500 mb-1">
            Footnote evidence corpus
          </div>
          <a
            href={primaryPaper.url}
            target="_blank"
            rel="noreferrer"
            className="text-[12.5px] leading-[1.45] font-medium text-[#1a1a2e] underline decoration-neutral-300 underline-offset-3 hover:decoration-[#1a1a2e]"
          >
            {primaryPaper.title}
          </a>
          <div className="mt-1 text-[11.5px] leading-[1.45] text-neutral-600">
            {primaryPaper.authors}
          </div>
          <div className="mt-1 text-[11px] uppercase tracking-[0.08em] text-neutral-500">
            {primaryPaper.year} · {primaryPaper.venue}
          </div>
        </div>
      ) : null}

      {otherPapers.length > 0 ? (
        <div className="mb-3">
          <div className="text-[9px] tracking-[0.1em] uppercase text-neutral-500 mb-1">
            Additional support
          </div>
          <ul className="space-y-1">
            {otherPapers.map((paper, index) => (
              <li key={index} className="text-[11px] leading-[1.35] text-neutral-600">
                <a
                  href={paper.url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-[#1a1a2e] underline decoration-neutral-300 underline-offset-2 hover:decoration-[#1a1a2e]"
                >
                  {paper.title}
                </a>
                <span> · {paper.authors} · {paper.year}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex items-center justify-between pt-1">
        {issue.suggestion ? (
          <button
            onClick={() => onAccept(issue.id)}
            className="bg-[#1a1a2e] text-white text-[12px] font-medium px-3.5 py-1.5 rounded-[6px] hover:bg-[#2a2a44] transition-colors duration-150"
          >
            Apply fix
          </button>
        ) : issue.type === 'claim' || issue.type === 'attribution' ? (
          <button
            onClick={() => onGenerateFix(issue.id)}
            disabled={generatingFix}
            className="bg-[#1a1a2e] text-white text-[12px] font-medium px-3.5 py-1.5 rounded-[6px] hover:bg-[#2a2a44] transition-colors duration-150 disabled:opacity-60"
          >
            {generatingFix ? 'Generating…' : 'Fix it'}
          </button>
        ) : (
          <span className="text-[12px] text-neutral-400 italic">Review only</span>
        )}
        <button
          onClick={() => onDismiss(issue.id)}
          className="text-[12px] text-neutral-500 hover:text-[#1a1a2e] transition-colors duration-150"
        >
          Hide
        </button>
      </div>
    </div>
  );
}
