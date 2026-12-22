import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { ThemeScript } from '@/lib/theme/theme-script';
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

// Only the document: the shell is the layout of `(app)`, the account pages
// have the `AuthFrame`, and the other pages outside the shell the logo of
// `OutsideAppLayout`. The script of the theme
// changes the class of `<html>` before React hydrates it.
export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="pt-BR"
      className={`${geist.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
