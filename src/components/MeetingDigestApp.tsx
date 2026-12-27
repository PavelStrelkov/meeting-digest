'use client';

import { useState } from 'react';
import { EXAMPLES } from '@/lib/example';
import { MAX_TEXT_CHARS } from '@/lib/limits';
import type { SummarizeFailure, SummarizeSuccess } from '@/lib/types';
import { GithubIcon, LockIcon, LogoMark } from './icons';
import { ResultPanel } from './ResultPanel';
import { Reveal } from './Reveal';
import type { ResultState } from './result-state';
import { TranscriptForm } from './TranscriptForm';

/** Сервер может сделать до двух запросов к модели по 45 секунд — ждём с запасом. */
const REQUEST_TIMEOUT_MS = 120_000;

const STEPS = [
  {
    number: '1',
    label: 'Приём текста',
    title: 'Вставьте расшифровку',
    text: 'Текст как есть — с оговорками, повторами и репликами спикеров.',
    variant: 'left' as const,
  },
  {
    number: '2',
    label: 'Разбор модели',
    title: 'Модель читает встречу',
    text: 'DeepSeek V4.1 Flash возвращает строгий JSON, сервер проверяет его по схеме.',
    variant: 'up' as const,
  },
  {
    number: '3',
    label: 'Результат',
    title: 'Заберите задачи',
    text: 'Резюме и список задач. Ответственные и сроки — только из того, что прозвучало.',
    variant: 'right' as const,
  },
];

function isFailure(payload: SummarizeSuccess | SummarizeFailure): payload is SummarizeFailure {
  return 'error' in payload;
}

export function MeetingDigestApp() {
  const [text, setText] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [result, setResult] = useState<ResultState>({ kind: 'idle' });

  const isBusy = result.kind === 'loading';

  function handleTextChange(value: string) {
    setText(value);
    if (fieldError) setFieldError(null);
  }

  function handleUseExample(exampleText: string) {
    setText(exampleText);
    setFieldError(null);
  }

  function handleClear() {
    setText('');
    setFieldError(null);
  }

  async function submit() {
    if (isBusy) return;

    const trimmed = text.trim();
    // Пустой текст отсекаем здесь: запрос на сервер не уходит.
    if (!trimmed) {
      setFieldError('Введите текст встречи — хотя бы одно предложение.');
      return;
    }
    if (trimmed.length > MAX_TEXT_CHARS) {
      setFieldError(`Текст длиннее ${MAX_TEXT_CHARS.toLocaleString('ru-RU')} знаков — сократите или разбейте встречу на части.`);
      return;
    }

    setFieldError(null);
    setResult({ kind: 'loading', startedAt: Date.now() });

    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      const payload = (await response.json().catch(() => null)) as SummarizeSuccess | SummarizeFailure | null;

      if (!payload || !response.ok || isFailure(payload)) {
        const message = payload && isFailure(payload) ? payload.error.message : 'Сервер ответил ошибкой. Нажмите «Повторить».';
        setResult({ kind: 'error', message });
        return;
      }

      setResult({
        kind: 'done',
        digest: { summary: payload.summary, tasks: payload.tasks },
        meta: payload.meta,
      });
    } catch {
      setResult({ kind: 'error', message: 'Не получилось связаться с сервером. Проверьте соединение и нажмите «Повторить».' });
    }
  }

  return (
    <main className="relative min-h-screen overflow-hidden bg-ink-800">
      {/* Фон: тёплое жёлтое свечение на тёмном — как на лендинге */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="glow-pulse absolute -top-64 left-1/2 h-[620px] w-[1080px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(252,203,36,0.20),rgba(252,203,36,0))]" />
        <div className="absolute -left-40 top-1/3 h-[420px] w-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(252,203,36,0.10),transparent)]" />
        <div className="absolute -right-32 top-2/3 h-[440px] w-[440px] rounded-full bg-[radial-gradient(closest-side,rgba(255,255,255,0.06),transparent)]" />
      </div>

      {/* Шапка — жёлтая полоса с тёмным текстом, как меню лендинга */}
      <header className="sticky top-0 z-20 border-b border-black/10 bg-brand text-ink-800">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-800 text-brand shadow-sm">
              <LogoMark className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-display text-base font-bold leading-tight tracking-tight">Итоги встречи</span>
              <span className="block text-xs text-ink-800/70">резюме и задачи из расшифровки</span>
            </span>
          </div>
          <a
            href="https://github.com/PavelStrelkov/meeting-digest"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-ink-800/20 px-3.5 py-2 text-xs font-bold uppercase tracking-wide text-ink-800 transition hover:bg-ink-800 hover:text-brand"
          >
            <GithubIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Код на GitHub</span>
          </a>
        </div>
      </header>

      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-14 sm:px-6 lg:pt-20">
        <Reveal variant="up">
          <section className="mx-auto max-w-3xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
              DeepSeek V4.1 · без регистрации · текст не сохраняется
            </span>
            <h1 className="mt-5 text-balance font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-[56px]">
              Расшифровка встречи{' '}
              <span className="text-brand">→</span>{' '}
              <br className="hidden sm:block" />
              <span className="text-brand">резюме и задачи</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-pretty text-base leading-7 text-white/65">
              Вставьте текст встречи — приложение вернёт короткое резюме и список задач. Ответственных и сроки укажет только в
              том случае, если их назвали.
            </p>
          </section>
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <Reveal variant="left" className="h-full">
            <TranscriptForm
              text={text}
              fieldError={fieldError}
              isBusy={isBusy}
              examples={EXAMPLES}
              onTextChange={handleTextChange}
              onSubmit={submit}
              onUseExample={handleUseExample}
              onClear={handleClear}
            />
          </Reveal>
          <Reveal variant="right" delayMs={140} className="h-full">
            <ResultPanel state={result} onRetry={submit} />
          </Reveal>
        </div>

        <section aria-label="Как это работает" className="mt-20">
          <Reveal variant="up">
            <h2 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">Как это работает</h2>
          </Reveal>
          <div className="mt-10 grid gap-12 sm:grid-cols-3 sm:gap-8">
            {STEPS.map((step, index) => (
              <Reveal key={step.number} variant={step.variant} delayMs={index * 120}>
                <article>
                  <span
                    className="block font-display text-6xl font-bold leading-none text-white/15 sm:text-7xl"
                    aria-hidden="true"
                  >
                    {step.number}
                  </span>
                  <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-brand">{step.label}</p>
                  <h3 className="mt-2 font-display text-lg font-bold text-white">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-white/60">{step.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <Reveal variant="up">
          <footer className="mt-20 flex flex-col items-center gap-2 border-t border-white/10 pt-8 text-center text-xs leading-5 text-white/40">
            <span className="inline-flex items-center gap-1.5">
              <LockIcon className="h-3.5 w-3.5" />
              Текст расшифровки отправляется в языковую модель DeepSeek и не сохраняется на сервере.
            </span>
            <span>Не вставляйте персональные данные, пароли и другую чувствительную информацию.</span>
          </footer>
        </Reveal>
      </div>
    </main>
  );
}
