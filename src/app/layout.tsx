import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Dyslexic AI — Cognitive Partner',
  description: 'Voice-first AI cognitive partner for dyslexic and neurodivergent thinkers.',
  keywords: ['dyslexia', 'ADHD', 'neurodivergent', 'AI', 'cognitive partner'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased min-h-screen bg-[#0a0a0a] text-[#e5e5e5]">
        {children}
      </body>
    </html>
  );
}
