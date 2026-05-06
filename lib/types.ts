export type IssueType = 'hallucination' | 'attribution' | 'formatting' | 'claim';
export type IssueColor = 'red' | 'orange' | 'yellow' | 'blue';

export type RelatedPaper = {
  title: string;
  authors: string;
  year: number;
  venue: string;
  url: string;
};

export type PaperSearchResult = {
  id: string;
  title: string;
  authors: string;
  year: number;
  venue: string;
  url: string;
  abstract: string;
};

export type Issue = {
  id: string;
  type: IssueType;
  color: IssueColor;
  start: number;
  end: number;
  excerpt: string;
  explanation: string;
  suggestion?: string;
  relatedPapers?: RelatedPaper[];
};

export type CheckResponse = {
  issues: Issue[];
  score: number;
};
