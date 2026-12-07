import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Template Nest AI',
  description: 'Web do template: Next.js chamando a API pelo servidor.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-white font-sans text-neutral-900">
        <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
          {children}
        </main>
      </body>
    </html>
  );
}
