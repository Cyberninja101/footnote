'use client';

import type { Issue } from '@/lib/types';

type Props = {
  issue: Issue;
  top: number;
  left: number;
  onFix: (id: string) => void;
  onGenerateFix: (id: string) => void;
  generatingFix: boolean;
  onClose: () => void;
};

const TYPE_LABEL: Record<Issue['type'], string> = {
  hallucination: 'Verification verdict',
  attribution: 'Verification verdict',
  formatting: 'Verification verdict',
  claim: 'Verification verdict',
};

const COLOR_DOT: Record<Issue['color'], string> = {
  red: 'bg-[#e5484d]',
  orange: 'bg-[#f76b15]',
  yellow: 'bg-[#ffb224]',
  blue: 'bg-[#1a1a2e]',
};

export default function HoverCard({
  issue,
  top,
  left,
  onFix,
  onGenerateFix,
  generatingFix,
  onClose,
}: Props) {
  const [primaryPaper, ...otherPapers] = issue.relatedPapers ?? [];
  const primaryAuthor = primaryPaper?.authors.split(',')[0] ?? 'the cited work';

  const evidenceSuggestion =
    issue.type === 'claim' && primaryPaper
      ? primaryPaper.title.toLowerCase().includes('roofline')
        ? `Add a citation after this sentence and attribute the performance-model framing to ${primaryAuthor} (${primaryPaper.year}) instead of stating it without support.`
        : primaryPaper.title.toLowerCase().includes('sparse matrix-vector multiplication')
          ? `Use ${primaryAuthor} (${primaryPaper.year}) to support this statement directly, then rewrite the sentence so the claim is attributed to that paper rather than presented as uncited fact.`
          : `Add ${primaryAuthor} (${primaryPaper.year}) as a citation and rewrite the sentence so the evidence comes from that paper's reported result or discussion.`
      : null;

  return (
    <div
      onMouseLeave={onClose}
      className="absolute z-30 w-[340px] bg-white border border-neutral-200 rounded-[12px] shadow-[0_8px_24px_rgba(26,26,46,0.08)] p-4"
      style={{ top, left }}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className={`h-2 w-2 rounded-full ${COLOR_DOT[issue.color]}`} />
        <span className="text-[10px] tracking-[0.08em] uppercase text-neutral-500 font-medium">
          {TYPE_LABEL[issue.type]}
        </span>
      </div>

      <p className="text-[15px] leading-[1.45] text-[#1a1a2e] mb-2 font-medium">
        {issue.explanation}
      </p>

      <p className="text-[12.5px] leading-[1.5] text-neutral-600 mb-3">
        Review the marked excerpt before submission. Footnote surfaces this as
        a verification risk against the curated research evidence corpus.
      </p>

      {issue.suggestion ? (
        <div className="mb-3 bg-neutral-50 border border-neutral-200 rounded-[8px] px-3 py-2">
          <div className="text-[10px] tracking-[0.08em] uppercase text-neutral-500 mb-1">
            Suggested
          </div>
          <div className="text-[13px] text-[#1a1a2e] font-doc">
            {issue.suggestion}
          </div>
        </div>
      ) : null}

      {primaryPaper ? (
        <div className="mb-3">
          <div className="text-[10px] tracking-[0.08em] uppercase text-neutral-500 mb-1.5">
            Best supporting paper
          </div>
          <div className="rounded-[10px] border border-neutral-200 bg-neutral-50 px-3 py-3">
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
        </div>
      ) : null}

      {otherPapers.length > 0 ? (
        <div className="mb-3">
          <div className="text-[10px] tracking-[0.08em] uppercase text-neutral-500 mb-1.5">
            Additional support
          </div>
          <ul className="space-y-1.5">
            {otherPapers.map((paper, index) => (
              <li key={index} className="text-[11.5px] leading-[1.45] text-neutral-600">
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

      {evidenceSuggestion ? (
        <div className="mb-3 rounded-[10px] border border-neutral-200 bg-[#fcfcfc] px-3 py-2.5">
          <div className="text-[10px] tracking-[0.08em] uppercase text-neutral-500 mb-1">
            How to use this paper
          </div>
          <p className="text-[12px] leading-[1.5] text-neutral-700">
            {evidenceSuggestion}
          </p>
        </div>
      ) : null}

      {issue.suggestion ? (
        <button
          onClick={() => onFix(issue.id)}
          className="w-full bg-[#1a1a2e] text-white text-[13px] font-medium py-2 rounded-[8px] hover:bg-[#2a2a44] transition-colors duration-150"
        >
          Fix it
        </button>
      ) : issue.type === 'claim' || issue.type === 'attribution' ? (
        <button
          onClick={() => onGenerateFix(issue.id)}
          disabled={generatingFix}
          className="w-full bg-[#1a1a2e] text-white text-[13px] font-medium py-2 rounded-[8px] hover:bg-[#2a2a44] transition-colors duration-150 disabled:opacity-60"
        >
          {generatingFix ? 'Generating fix…' : 'Fix it'}
        </button>
      ) : (
        <div className="text-[12px] text-neutral-500 italic">
          Consider adding a citation.
        </div>
      )}
    </div>
  );
}
