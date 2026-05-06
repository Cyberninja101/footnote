import Link from 'next/link';

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-white relative">
      <div className="absolute top-8 left-10 text-[18px] font-semibold tracking-tight text-[#1a1a2e]">
        Footnote
      </div>

      <div className="min-h-screen flex items-center justify-center px-6">
        <div className="max-w-[720px] w-full flex flex-col items-center text-center">
          <h1 className="font-doc text-[62px] leading-[0.98] tracking-[-0.04em] text-[#1a1a2e] font-medium">
            Write research you can trust.
          </h1>

          <p className="mt-7 text-[17px] leading-[1.6] tracking-[-0.005em] text-neutral-600 max-w-[560px] font-normal">
            Inline verification for research papers. Footnote flags
            hallucinated citations, bad attributions, and unsupported technical
            claims while you write, before they turn into desk rejections or
            plagiarism risk.
          </p>

          <Link
            href="/editor"
            className="mt-10 inline-flex items-center gap-2 bg-[#1a1a2e] text-white px-8 py-4 rounded-xl text-[15px] font-medium hover:bg-[#2a2a44] transition-colors duration-150"
          >
            Try the demo
            <span className="text-white/80">→</span>
          </Link>

          <p className="mt-6 text-[13px] text-neutral-500 tracking-[-0.002em] italic">
            Grammarly for research papers, not literature search. Built for
            researchers facing SC26-level scrutiny.
          </p>
        </div>
      </div>
    </main>
  );
}
