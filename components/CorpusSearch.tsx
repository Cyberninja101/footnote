'use client';

import { useEffect, useState } from 'react';
import type { PaperSearchResult } from '@/lib/types';

export default function CorpusSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PaperSearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const timeoutId = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/papers/search?q=${encodeURIComponent(trimmed)}`);
        const data = (await res.json()) as { papers?: PaperSearchResult[] };
        setResults(data.papers ?? []);
      } catch (error) {
        console.error('paper search failed', error);
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => clearTimeout(timeoutId);
  }, [query]);

  return (
    <div className="border-b border-neutral-200 px-6 py-5">
      <div className="text-[10px] uppercase tracking-[0.1em] text-neutral-500">
        Curated Research Evidence Corpus
      </div>
      <div className="mt-1 text-[12.5px] leading-[1.45] text-neutral-600">
        Search 100 curated systems, HPC, and ML papers used for Footnote&apos;s demo verification layer.
      </div>
      <input
        value={query}
        onChange={(event) => {
          const nextQuery = event.target.value;
          setQuery(nextQuery);
          if (nextQuery.trim().length < 2) {
            setResults([]);
            setLoading(false);
          }
        }}
        placeholder="Search SpMV, roofline, transformer, Merrill..."
        className="mt-3 w-full rounded-[8px] border border-neutral-200 bg-white px-3 py-2 text-[13px] text-[#1a1a2e] outline-none placeholder:text-neutral-400 focus:border-neutral-300"
      />

      {query.trim().length < 2 ? (
        <div className="mt-3 text-[12px] text-neutral-500">
          Type at least two characters to search the corpus.
        </div>
      ) : loading ? (
        <div className="mt-3 text-[12px] text-neutral-500">
          Searching corpus…
        </div>
      ) : results.length === 0 ? (
        <div className="mt-3 text-[12px] text-neutral-500">
          No corpus matches for that query.
        </div>
      ) : (
        <ul className="mt-3 space-y-2">
          {results.map((paper) => (
            <li key={paper.id} className="rounded-[8px] border border-neutral-200 bg-white px-3 py-2">
              <a
                href={paper.url}
                target="_blank"
                rel="noreferrer"
                className="text-[12.5px] font-medium leading-[1.45] text-[#1a1a2e] underline decoration-neutral-300 underline-offset-3 hover:decoration-[#1a1a2e]"
              >
                {paper.title}
              </a>
              <div className="mt-1 text-[11.5px] leading-[1.4] text-neutral-600">
                {paper.authors}
              </div>
              <div className="mt-1 text-[10px] uppercase tracking-[0.08em] text-neutral-500">
                {paper.year} · {paper.venue}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
