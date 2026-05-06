import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import {
  knownHallucinations,
  knownFormattingErrors,
} from '@/lib/seedPapers';
import type { Issue, RelatedPaper } from '@/lib/types';
import {
  getCorpusPaperByExactTitle,
  getCorpusPaperById,
  getCorpusPapers,
  toRelatedPaper,
} from '@/lib/paperCorpus';

export const runtime = 'nodejs';

type LLMIssue = {
  type: 'claim' | 'attribution';
  excerpt: string;
  explanation: string;
  relatedPaperTitles?: string[];
};

const deterministicClaims = [
  {
    excerpt:
      'Sparse matrix-vector multiplication (SpMV) is a fundamental kernel in high-performance computing',
    relatedPaperIds: ['p1', 'p7'],
  },
  {
    excerpt: 'Our benchmarking methodology follows the roofline model',
    relatedPaperIds: ['p9'],
  },
];

const verdictText: Record<Issue['type'], string> = {
  hallucination: 'This citation was not found in the indexed corpus.',
  attribution: 'The cited paper does not support this claim.',
  formatting: 'Author/year metadata does not match the referenced paper.',
  claim: 'This sentence makes a technical claim without support.',
};

function deterministicPass(text: string): Issue[] {
  const issues: Issue[] = [];
  let counter = 0;

  for (const h of knownHallucinations) {
    const idx = text.indexOf(h.pattern);
    if (idx !== -1) {
      const paper = getCorpusPaperById(h.suggestedPaperId);
      issues.push({
        id: `det-${counter++}`,
        type: 'hallucination',
        color: 'red',
        start: idx,
        end: idx + h.pattern.length,
        excerpt: h.pattern,
        explanation: verdictText.hallucination,
        suggestion: h.suggestion,
        relatedPapers: paper ? [toRelatedPaper(paper)] : undefined,
      });
    }
  }

  for (const f of knownFormattingErrors) {
    const idx = text.indexOf(f.pattern);
    if (idx !== -1) {
      issues.push({
        id: `det-${counter++}`,
        type: 'formatting',
        color: 'yellow',
        start: idx,
        end: idx + f.pattern.length,
        excerpt: f.pattern,
        explanation: verdictText.formatting,
        suggestion: f.suggestion,
      });
    }
  }

  for (const claim of deterministicClaims) {
    const idx = text.indexOf(claim.excerpt);
    if (idx === -1) continue;

    const related = claim.relatedPaperIds
      .map((id) => getCorpusPaperById(id))
      .filter((paper): paper is NonNullable<typeof paper> => Boolean(paper))
      .map((paper) => toRelatedPaper(paper));

    issues.push({
      id: `det-${counter++}`,
      type: 'claim',
      color: 'blue',
      start: idx,
      end: idx + claim.excerpt.length,
      excerpt: claim.excerpt,
      explanation: verdictText.claim,
      relatedPapers: related.length > 0 ? related : undefined,
    });
  }

  return issues;
}

async function llmPass(text: string): Promise<Issue[]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.trim().length === 0) {
    return [];
  }

  const paperList = getCorpusPapers()
    .map(
      (p) =>
        `- "${p.title}" by ${p.authors} (${p.year}, ${p.venue}) doi:${p.doi}`
    )
    .join('\n');

  const systemPrompt = `You are a research paper citation checker. You will be given a paragraph from an HPC/systems research paper. Your job:

1. Identify up to 3 claims that are stated as fact but lack citations and would benefit from one. Use the provided paper database to suggest supporting papers.
2. Identify any claims that cite a paper but the claim doesn't match what the paper is actually about (attribution error).

Our paper database:
${paperList}

Output ONLY valid JSON matching this exact schema, no prose:
{
  "issues": [
    {
      "type": "claim" | "attribution",
      "excerpt": "the exact substring from the input text",
      "explanation": "one sentence explaining the issue",
      "relatedPaperTitles": ["exact title from database"]
    }
  ]
}

If no issues, return {"issues": []}. Be conservative — only flag clear issues.`;

  try {
    const client = new OpenAI({ apiKey });
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: text },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const raw = completion.choices[0]?.message?.content ?? '{}';
    const parsed = JSON.parse(raw) as { issues?: LLMIssue[] };
    const llmIssues = parsed.issues ?? [];

    const result: Issue[] = [];
    let counter = 0;
    for (const item of llmIssues) {
      if (!item.excerpt) continue;
      const idx = text.indexOf(item.excerpt);
      if (idx === -1) continue;

      const related: RelatedPaper[] = (item.relatedPaperTitles ?? [])
        .map((t) => getCorpusPaperByExactTitle(t))
        .filter((p): p is NonNullable<typeof p> => Boolean(p))
        .map((p) => toRelatedPaper(p));

      result.push({
        id: `llm-${counter++}`,
        type: item.type,
        color: item.type === 'claim' ? 'blue' : 'orange',
        start: idx,
        end: idx + item.excerpt.length,
        excerpt: item.excerpt,
        explanation: verdictText[item.type],
        relatedPapers: related.length > 0 ? related : undefined,
      });
    }
    return result;
  } catch (err) {
    console.error('LLM pass failed:', err);
    return [];
  }
}

function dedupeOverlapping(issues: Issue[]): Issue[] {
  const sorted = [...issues].sort((a, b) => a.start - b.start);
  const result: Issue[] = [];
  for (const issue of sorted) {
    const overlaps = result.some(
      (r) => issue.start < r.end && issue.end > r.start
    );
    if (!overlaps) result.push(issue);
  }
  return result;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { text?: string };
    const text = body.text ?? '';

    if (!text.trim()) {
      return NextResponse.json({ issues: [], score: 100 });
    }

    const [detIssues, llmIssues] = await Promise.all([
      Promise.resolve(deterministicPass(text)),
      llmPass(text),
    ]);

    const merged = dedupeOverlapping([...detIssues, ...llmIssues]);
    const score = Math.max(40, 100 - merged.length * 5);

    return NextResponse.json({ issues: merged, score });
  } catch (err) {
    console.error('check route error:', err);
    return NextResponse.json(
      { issues: [], score: 100, error: 'check failed' },
      { status: 500 }
    );
  }
}
