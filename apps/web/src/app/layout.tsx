import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

export const metadata: Metadata = {
  title: 'Template Nest AI',
  description: 'Web do template: Next.js chamando a API pelo servidor.',
};

// The fonts of the Figma, self-hosted: `--font-sans` and `--font-mono` of
// globals.css point to these variables.
const geist = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

// Only the document: the shell is the layout of `(app)`, and the pages
// outside it have the logo of `OutsideAppLayout`.
export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="pt-BR"
      className={`${geist.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
