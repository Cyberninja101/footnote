import corpus from '@/data/hpc-papers.json';
import type { RelatedPaper } from './types';

export type CorpusPaper = {
  id: string;
  title: string;
  authors: string;
  year: number;
  venue: string;
  doi: string;
  url: string;
  abstract: string;
  topics: string[];
  aliases?: string[];
};

const papers = corpus as CorpusPaper[];

const papersById = new Map(papers.map((paper) => [paper.id, paper]));
const papersByNormalizedTitle = new Map(
  papers.map((paper) => [normalize(paper.title), paper])
);

function normalize(value: string): string {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

function includesNormalized(haystack: string, needle: string): boolean {
  return normalize(haystack).includes(needle);
}

export function getCorpusPapers(): CorpusPaper[] {
  return papers;
}

export function getCorpusPaperById(id: string): CorpusPaper | undefined {
  return papersById.get(id);
}

export function getCorpusPaperByExactTitle(title: string): CorpusPaper | undefined {
  return papersByNormalizedTitle.get(normalize(title));
}

export function toRelatedPaper(paper: CorpusPaper): RelatedPaper {
  return {
    title: paper.title,
    authors: paper.authors,
    year: paper.year,
    venue: paper.venue,
    url: paper.url,
  };
}

export function searchCorpusPapers(query: string, limit = 6): CorpusPaper[] {
  const normalizedQuery = normalize(query);
  if (!normalizedQuery) return [];

  return [...papers]
    .map((paper) => {
      let score = 0;

      if (includesNormalized(paper.title, normalizedQuery)) score += 8;
      if (includesNormalized(paper.authors, normalizedQuery)) score += 5;
      if (paper.topics.some((topic) => includesNormalized(topic, normalizedQuery))) {
        score += 4;
      }
      if (includesNormalized(paper.abstract, normalizedQuery)) score += 2;
      if (paper.venue && includesNormalized(paper.venue, normalizedQuery)) score += 2;
      if (paper.aliases?.some((alias) => includesNormalized(alias, normalizedQuery))) {
        score += 6;
      }

      return { paper, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.paper.year - a.paper.year;
    })
    .slice(0, limit)
    .map((entry) => entry.paper);
}
