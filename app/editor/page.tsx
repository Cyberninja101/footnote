'use client';

import Link from 'next/link';
import { useState } from 'react';
import Editor from '@/components/Editor';
import SuggestionsPanel from '@/components/SuggestionsPanel';
import { seedDocument } from '@/lib/seedDocument';
import type { Issue, CheckResponse } from '@/lib/types';

type EditorDocument = {
  id: string;
  title: string;
  text: string;
  issues: Issue[];
  score: number | null;
  hasChecked: boolean;
};

function applyIssueFix(
  document: EditorDocument,
  issueId: string,
  suggestionOverride?: string
): EditorDocument {
  const issue = document.issues.find((entry) => entry.id === issueId);
  if (!issue) return document;

  const suggestion = suggestionOverride ?? issue.suggestion;
  if (!suggestion) return document;

  const before = document.text.slice(0, issue.start);
  const after = document.text.slice(issue.end);
  const newText = before + suggestion + after;
  const delta = suggestion.length - (issue.end - issue.start);

  const remaining = document.issues
    .filter((entry) => entry.id !== issueId)
    .map((entry) => {
      if (entry.start >= issue.end) {
        return { ...entry, start: entry.start + delta, end: entry.end + delta };
      }
      return entry;
    });

  return {
    ...document,
    text: newText,
    issues: remaining,
    score: document.score === null ? null : Math.min(100, document.score + 5),
  };
}

const INITIAL_DOCUMENTS: EditorDocument[] = [
  {
    id: 'doc-1',
    title: 'Active draft excerpt',
    text: seedDocument,
    issues: [],
    score: null,
    hasChecked: false,
  },
  {
    id: 'doc-2',
    title: 'Systems notes',
    text: '',
    issues: [],
    score: null,
    hasChecked: false,
  },
];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default function EditorPage() {
  const [documents, setDocuments] = useState<EditorDocument[]>(INITIAL_DOCUMENTS);
  const [activeDocumentId, setActiveDocumentId] = useState(INITIAL_DOCUMENTS[0].id);
  const [checking, setChecking] = useState(false);
  const [generatingIssueId, setGeneratingIssueId] = useState<string | null>(null);

  const activeDocument =
    documents.find((document) => document.id === activeDocumentId) ?? documents[0];

  const updateDocument = (
    documentId: string,
    updater: (document: EditorDocument) => EditorDocument
  ) => {
    setDocuments((currentDocuments) =>
      currentDocuments.map((document) =>
        document.id === documentId ? updater(document) : document
      )
    );
  };

  const updateActiveDocument = (updater: (document: EditorDocument) => EditorDocument) => {
    updateDocument(activeDocumentId, updater);
  };

  const handleCheck = async () => {
    if (!activeDocument) return;

    setChecking(true);
    try {
      const res = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: activeDocument.text }),
      });
      const data = (await res.json()) as CheckResponse;
      updateActiveDocument((document) => ({
        ...document,
        issues: data.issues ?? [],
        score: data.score ?? 100,
        hasChecked: true,
      }));
    } catch (err) {
      console.error('check failed', err);
    } finally {
      setChecking(false);
    }
  };

  const handleFix = (id: string, documentId = activeDocumentId) => {
    updateDocument(documentId, (document) => applyIssueFix(document, id));
  };

  const handleDismiss = (id: string) => {
    updateActiveDocument((document) => ({
      ...document,
      issues: document.issues.filter((issue) => issue.id !== id),
    }));
  };

  const handleGenerateFix = async (id: string, documentId = activeDocumentId) => {
    const document = documents.find((entry) => entry.id === documentId);
    if (!document) return;

    const issue = document.issues.find((entry) => entry.id === id);
    if (!issue) return;

    setGeneratingIssueId(id);
    try {
      const res = await fetch('/api/fix-issue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: document.text,
          issue,
        }),
      });
      const data = (await res.json()) as { suggestion?: string | null };
      const suggestion = data.suggestion?.trim();
      if (!suggestion) return;

      updateDocument(documentId, (currentDocument) =>
        applyIssueFix(currentDocument, id, suggestion)
      );
    } catch (error) {
      console.error('generate fix failed', error);
    } finally {
      setGeneratingIssueId(null);
    }
  };

  const handleReset = () => {
    updateActiveDocument((document) => ({
      ...document,
      text: document.id === INITIAL_DOCUMENTS[0].id ? seedDocument : '',
      issues: [],
      score: null,
      hasChecked: false,
    }));
  };

  const handleCreateDocument = () => {
    const nextDocument: EditorDocument = {
      id: `doc-${Date.now()}`,
      title: `Untitled draft ${documents.length + 1}`,
      text: '',
      issues: [],
      score: null,
      hasChecked: false,
    };

    setDocuments((currentDocuments) => [...currentDocuments, nextDocument]);
    setActiveDocumentId(nextDocument.id);
  };

  const handleRenameDocument = (id: string, title: string) => {
    setDocuments((currentDocuments) =>
      currentDocuments.map((document) =>
        document.id === id
          ? {
              ...document,
              title: title || 'Untitled draft',
            }
          : document
      )
    );
  };

  const handleExportPdf = () => {
    if (!activeDocument) return;

    const exportWindow = window.open('', '_blank', 'noopener,noreferrer,width=900,height=700');
    if (!exportWindow) return;

    const safeTitle = escapeHtml(activeDocument.title);
    const safeBody = escapeHtml(activeDocument.text).replace(/\n/g, '<br />');

    exportWindow.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>${safeTitle}</title>
          <meta charset="utf-8" />
          <style>
            body {
              margin: 56px auto;
              max-width: 760px;
              color: #1a1a2e;
              font-family: "Iowan Old Style", "Palatino Linotype", "Book Antiqua", "Times New Roman", serif;
              line-height: 1.75;
              font-size: 18px;
              padding: 0 32px;
            }
            h1 {
              font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif;
              font-size: 20px;
              font-weight: 600;
              margin: 0 0 24px;
            }
          </style>
        </head>
        <body>
          <h1>${safeTitle}</h1>
          <div>${safeBody || '<em>Empty document</em>'}</div>
        </body>
      </html>
    `);
    exportWindow.document.close();
    exportWindow.focus();
    exportWindow.print();
  };

  const scoreColor =
    activeDocument?.score === null
      ? 'bg-neutral-100 text-neutral-500'
      : activeDocument.score >= 85
        ? 'bg-neutral-100 text-[#1a1a2e]'
        : activeDocument.score >= 70
          ? 'bg-[#fff7eb] text-[#8f4f08]'
          : 'bg-[#fff1f1] text-[#9d2f34]';

  return (
    <div className="flex h-screen w-screen bg-white overflow-hidden">
      <aside className="w-[240px] border-r border-neutral-200 bg-white flex flex-col p-5">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="text-[17px] font-semibold tracking-tight text-[#1a1a2e]">
            Footnote
          </div>
          <button
            onClick={handleCreateDocument}
            className="inline-flex items-center justify-center rounded-[8px] border border-neutral-200 px-2.5 py-1.5 text-[12px] font-medium text-neutral-600 hover:text-[#1a1a2e] hover:border-neutral-300 transition-colors duration-150"
          >
            New
          </button>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-[0.1em] text-neutral-500 mb-2">
            Documents
          </div>
          <div className="space-y-1.5">
            {documents.map((document) => {
              const isActive = document.id === activeDocumentId;

              return (
                <button
                  key={document.id}
                  onClick={() => setActiveDocumentId(document.id)}
                  className={`w-full rounded-[10px] border px-3 py-2.5 text-left transition-colors duration-150 ${
                    isActive
                      ? 'border-neutral-300 bg-neutral-50'
                      : 'border-transparent hover:border-neutral-200 hover:bg-neutral-50'
                  }`}
                >
                  <div className="text-[13px] font-medium text-[#1a1a2e] truncate">
                    {document.title}
                  </div>
                  <div className="mt-1 text-[11px] text-neutral-500">
                    {document.text.trim()
                      ? `${document.text.split(/\s+/).filter(Boolean).length} words`
                      : 'Empty draft'}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
        <div className="mt-5">
          <div className="text-[10px] uppercase tracking-[0.1em] text-neutral-500 mb-1">
            Active document
          </div>
          <input
            value={activeDocument?.title ?? ''}
            onChange={(event) =>
              activeDocument && handleRenameDocument(activeDocument.id, event.target.value)
            }
            className="w-full rounded-[8px] border border-neutral-200 bg-white px-3 py-2 text-[13px] text-[#1a1a2e] outline-none placeholder:text-neutral-400 focus:border-neutral-300"
            placeholder="Untitled draft"
          />
          <div className="mt-2 text-[11.5px] leading-[1.4] text-neutral-500">
            Switch drafts on the left and keep verification state per document.
          </div>
        </div>
        <div className="flex-1" />
        <div className="mt-4">
          <button
            onClick={handleExportPdf}
            className="w-full rounded-[8px] border border-neutral-200 px-3 py-2 text-[12px] font-medium text-neutral-600 hover:text-[#1a1a2e] hover:border-neutral-300 transition-colors duration-150"
          >
            Save as PDF
          </button>
        </div>
        <div className="text-[17px] font-semibold tracking-tight text-[#1a1a2e] mb-8 sr-only">
          Footnote
        </div>
        <Link
          href="/"
          className="mt-4 text-[13px] text-neutral-500 hover:text-[#1a1a2e] transition-colors duration-150"
        >
          ← Back
        </Link>
      </aside>

      <section className="flex-1 flex flex-col min-w-0">
        <div className="h-14 flex items-center justify-between px-8 border-b border-neutral-200 bg-white">
          <div className="flex items-center gap-3">
            <button
              onClick={handleCheck}
              disabled={checking}
              className="inline-flex items-center gap-1.5 bg-[#1a1a2e] text-white text-[13px] font-medium px-4 py-2 rounded-[8px] hover:bg-[#2a2a44] transition-colors duration-150 disabled:opacity-60"
            >
              {checking ? (
                <>
                  <span className="inline-block h-3 w-3 border-[1.5px] border-white/40 border-t-white rounded-full animate-spin" />
                  Checking…
                </>
              ) : (
                <>
                  <span>✓</span>
                  Check paper
                </>
              )}
            </button>

            <div
              className={`text-[12px] font-medium px-3 py-1.5 rounded-full transition-colors duration-200 ${scoreColor}`}
            >
              Verification score: {activeDocument?.score === null ? '—' : `${activeDocument.score}/100`}
            </div>

            <button
              onClick={handleReset}
              className="text-[12px] font-medium text-neutral-500 hover:text-[#1a1a2e] transition-colors duration-150"
            >
              Reset demo
            </button>

            <button
              onClick={handleExportPdf}
              className="text-[12px] font-medium text-neutral-500 hover:text-[#1a1a2e] transition-colors duration-150"
            >
              Save as PDF
            </button>
          </div>

          <div className="text-[12px] text-neutral-400">
            {activeDocument?.text.split(/\s+/).filter(Boolean).length ?? 0} words
          </div>
        </div>

        <div className="border-b border-neutral-200 bg-white px-8 py-2.5 text-[12px] text-neutral-500">
          {activeDocument?.title ?? 'Untitled draft'} · inline verification against the curated HPC evidence corpus
        </div>

        <Editor
          text={activeDocument?.text ?? ''}
          issues={activeDocument?.issues ?? []}
          checking={checking}
          onTextChange={(nextText) =>
            updateDocument(activeDocumentId, (document) => ({
              ...document,
              text: nextText,
            }))
          }
          onFix={(id) => handleFix(id, activeDocumentId)}
          onGenerateFix={(id) => handleGenerateFix(id, activeDocumentId)}
          generatingIssueId={generatingIssueId}
        />
      </section>

      <SuggestionsPanel
        issues={activeDocument?.issues ?? []}
        onAccept={(id) => handleFix(id, activeDocumentId)}
        onGenerateFix={(id) => handleGenerateFix(id, activeDocumentId)}
        generatingIssueId={generatingIssueId}
        onDismiss={handleDismiss}
        hasChecked={activeDocument?.hasChecked ?? false}
      />
    </div>
  );
}
