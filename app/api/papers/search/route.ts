import { NextRequest, NextResponse } from 'next/server';
import { searchCorpusPapers } from '@/lib/paperCorpus';
import type { PaperSearchResult } from '@/lib/types';

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get('q')?.trim() ?? '';

  if (!query) {
    return NextResponse.json({ papers: [] satisfies PaperSearchResult[] });
  }

  const papers: PaperSearchResult[] = searchCorpusPapers(query, 8).map((paper) => ({
    id: paper.id,
    title: paper.title,
    authors: paper.authors,
    year: paper.year,
    venue: paper.venue,
    url: paper.url,
    abstract: paper.abstract,
  }));

  return NextResponse.json({ papers });
}
