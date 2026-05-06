import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Footnote — Grammarly for research papers',
  description:
    'An inline verification layer for research papers. Catches hallucinated citations, wrong attributions, and unsupported claims — as you write.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-white text-[#1a1a2e]">{children}</body>
    </html>
  );
}
