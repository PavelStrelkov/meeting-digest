import type { Metadata } from 'next';
import { Noto_Sans, PT_Sans } from 'next/font/google';
import './globals.css';

// Шрифты лендинга multihoma.com: Noto Sans — заголовки, PT Sans — текст.
// next/font скачивает их при сборке и раздаёт со своего домена, без запросов к Google.
const noto = Noto_Sans({ subsets: ['latin', 'cyrillic'], variable: '--font-noto', display: 'swap' });
const pt = PT_Sans({ subsets: ['latin', 'cyrillic'], weight: ['400', '700'], variable: '--font-pt', display: 'swap' });

export const metadata: Metadata = {
  title: 'Итоги встречи — резюме и задачи из расшифровки',
  description: 'Вставьте расшифровку встречи и получите краткое резюме и список задач с ответственными и сроками.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${noto.variable} ${pt.variable}`}>
      <body className="min-h-screen bg-ink-800 font-sans text-white antialiased">{children}</body>
    </html>
  );
}
