import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Итоги встречи — резюме и задачи из расшифровки',
  description: 'Вставьте расшифровку встречи и получите краткое резюме и список задач с ответственными и сроками.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased">{children}</body>
    </html>
  );
}
