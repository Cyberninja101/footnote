'use client';

import { useEffect, useRef, useState } from 'react';
import type { Issue } from '@/lib/types';
import HoverCard from './HoverCard';

type Props = {
  text: string;
  issues: Issue[];
  checking: boolean;
  onTextChange: (text: string) => void;
  onFix: (id: string) => void;
  onGenerateFix: (id: string) => void;
  generatingIssueId: string | null;
};

const COLOR_SUFFIX: Record<Issue['color'], string> = {
  red: 'issue-red',
  orange: 'issue-orange',
  yellow: 'issue-yellow',
  blue: 'issue-blue',
};

function classForIssue(issue: Issue): string {
  return `issue-highlight ${COLOR_SUFFIX[issue.color]}`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderDocument(text: string, issues: Issue[]): string {
  if (issues.length === 0) return escapeHtml(text);

  const sorted = [...issues].sort((a, b) => a.start - b.start);
  const parts: string[] = [];
  let cursor = 0;
  for (const issue of sorted) {
    if (issue.start < cursor) continue;
    if (issue.start > cursor) {
      parts.push(escapeHtml(text.slice(cursor, issue.start)));
    }
    const fragment = text.slice(issue.start, issue.end);
    parts.push(
      `<span data-issue-id="${issue.id}" class="${classForIssue(issue)}">${escapeHtml(
        fragment
      )}</span>`
    );
    cursor = issue.end;
  }
  if (cursor < text.length) {
    parts.push(escapeHtml(text.slice(cursor)));
  }
  return parts.join('');
}

function readEditorText(root: HTMLElement): string {
  const lines: string[] = [];

  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      lines.push(node.textContent ?? '');
      return;
    }

    if (!(node instanceof HTMLElement)) return;

    if (node.tagName === 'BR') {
      lines.push('\n');
      return;
    }

    const isBlock = node !== root && /^(DIV|P)$/.test(node.tagName);
    if (isBlock && lines.length > 0 && !lines[lines.length - 1].endsWith('\n')) {
      lines.push('\n');
    }

    for (const child of node.childNodes) {
      walk(child);
    }

    if (isBlock && !lines[lines.length - 1]?.endsWith('\n')) {
      lines.push('\n');
    }
  };

  for (const child of root.childNodes) {
    walk(child);
  }

  return lines.join('').replace(/\n{3,}/g, '\n\n').replace(/\u00a0/g, ' ');
}

export default function Editor({
  text,
  issues,
  checking,
  onTextChange,
  onFix,
  onGenerateFix,
  generatingIssueId,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{
    issue: Issue;
    top: number;
    left: number;
  } | null>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const root = ref.current;
    const currentText = readEditorText(root);
    const html = renderDocument(text, issues);
    const isActivelyEditing = document.activeElement === root;

    if (isActivelyEditing && currentText === text) {
      return;
    }

    if (root.innerHTML !== html) {
      root.innerHTML = html;
    }
  }, [text, issues]);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;

    const handleEnter = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const span = target.closest?.('span[data-issue-id]') as HTMLElement | null;
      if (!span) return;
      const id = span.getAttribute('data-issue-id');
      const issue = issues.find((i) => i.id === id);
      if (!issue) return;

      if (hoverTimeoutRef.current) {
        clearTimeout(hoverTimeoutRef.current);
        hoverTimeoutRef.current = null;
      }

      const rect = span.getBoundingClientRect();
      const editorRect = root.getBoundingClientRect();
      setHover({
        issue,
        top: rect.bottom - editorRect.top + 8,
        left: Math.min(
          rect.left - editorRect.left,
          editorRect.width - 360
        ),
      });
    };

    const handleLeave = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const span = target.closest?.('span[data-issue-id]');
      if (!span) return;
      hoverTimeoutRef.current = setTimeout(() => setHover(null), 120);
    };

    root.addEventListener('mouseover', handleEnter);
    root.addEventListener('mouseout', handleLeave);
    return () => {
      root.removeEventListener('mouseover', handleEnter);
      root.removeEventListener('mouseout', handleLeave);
    };
  }, [issues]);

  const handleInput = () => {
    if (!ref.current) return;
    const newText = readEditorText(ref.current).replace(/\n+$/g, '');
    onTextChange(newText);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Enter') return;

    event.preventDefault();
    document.execCommand('insertLineBreak');
  };

  const activeHover =
    hover && issues.some((issue) => issue.id === hover.issue.id) ? hover : null;

  return (
    <div className="relative flex-1 flex flex-col items-center overflow-y-auto scrollable bg-white">
      <div className="w-full max-w-[780px] px-14 py-14 relative">
        <div
          ref={ref}
          contentEditable={!checking}
          suppressContentEditableWarning
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          dir="ltr"
          className="font-doc text-[20px] leading-[1.85] text-[#1a1a2e] min-h-[400px] whitespace-pre-wrap text-left [unicode-bidi:plaintext]"
        />

        {activeHover ? (
          <div
            onMouseEnter={() => {
              if (hoverTimeoutRef.current) {
                clearTimeout(hoverTimeoutRef.current);
                hoverTimeoutRef.current = null;
              }
            }}
            onMouseLeave={() => setHover(null)}
          >
            <HoverCard
              issue={activeHover.issue}
              top={activeHover.top}
              left={activeHover.left}
              onFix={(id) => {
                onFix(id);
                setHover(null);
              }}
              onGenerateFix={(id) => {
                onGenerateFix(id);
                setHover(null);
              }}
              generatingFix={generatingIssueId === activeHover.issue.id}
              onClose={() => setHover(null)}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
