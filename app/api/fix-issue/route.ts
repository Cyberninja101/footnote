import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import type { Issue } from '@/lib/types';

export const runtime = 'nodejs';

type FixIssueRequest = {
  text?: string;
  issue?: Issue;
};

function buildFallbackSuggestion(issue: Issue): string | null {
  const primaryPaper = issue.relatedPapers?.[0];
  const primaryAuthor = primaryPaper?.authors.split(',')[0] ?? 'the cited work';

  if (issue.type === 'claim' && primaryPaper) {
    return `${issue.excerpt} (${primaryAuthor}, ${primaryPaper.year}).`;
  }

  if (issue.type === 'attribution' && primaryPaper) {
    return `${issue.excerpt} This claim should instead be attributed to ${primaryAuthor} (${primaryPaper.year}).`;
  }

  return issue.suggestion ?? null;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as FixIssueRequest;
    const text = body.text ?? '';
    const issue = body.issue;

    if (!issue) {
      return NextResponse.json({ error: 'issue required' }, { status: 400 });
    }

    if (issue.type !== 'claim' && issue.type !== 'attribution') {
      return NextResponse.json({
        suggestion: buildFallbackSuggestion(issue),
      });
    }

    const primaryPaper = issue.relatedPapers?.[0];
    if (!primaryPaper) {
      return NextResponse.json({
        suggestion: buildFallbackSuggestion(issue),
      });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey.trim().length === 0) {
      return NextResponse.json({
        suggestion: buildFallbackSuggestion(issue),
      });
    }

    const systemPrompt = `You rewrite a single sentence from an HPC/systems research draft to ground it in cited evidence.

Rules:
- Return ONLY valid JSON.
- Rewrite only the marked excerpt, not the entire paragraph.
- Keep the tone academic and concise.
- Make the claim properly supported or correctly attributed to the paper metadata provided.
- Do not invent facts beyond what the cited paper metadata reasonably supports.
- Prefer formulations like "Prior work by X (YEAR)..." or "...as shown by X (YEAR)" when appropriate.
- If the evidence is too weak, make the sentence narrower and more cautious.

Output schema:
{
  "suggestion": "rewritten excerpt only"
}`;

    const userPrompt = JSON.stringify(
      {
        fullParagraph: text,
        issueType: issue.type,
        explanation: issue.explanation,
        excerpt: issue.excerpt,
        supportingPaper: primaryPaper,
        additionalPapers: issue.relatedPapers?.slice(1) ?? [],
      },
      null,
      2
    );

    const client = new OpenAI({ apiKey });
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.2,
    });

    const raw = completion.choices[0]?.message?.content ?? '{}';
    const parsed = JSON.parse(raw) as { suggestion?: string };
    const suggestion = parsed.suggestion?.trim() || buildFallbackSuggestion(issue);

    return NextResponse.json({ suggestion });
  } catch (error) {
    console.error('fix-issue route failed', error);
    return NextResponse.json({ suggestion: null }, { status: 500 });
  }
}
