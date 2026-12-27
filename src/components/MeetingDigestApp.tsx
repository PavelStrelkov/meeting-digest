'use client';

import { useState } from 'react';
import { EXAMPLES } from '@/lib/example';
import { MAX_TEXT_CHARS } from '@/lib/limits';
import type { SummarizeFailure, SummarizeSuccess } from '@/lib/types';
import { GithubIcon, LockIcon, LogoMark } from './icons';
import { ResultPanel } from './ResultPanel';
import type { ResultState } from './result-state';
import { TranscriptForm } from './TranscriptForm';

/** Сервер может сделать до двух запросов к модели по 45 секунд — ждём с запасом. */
const REQUEST_TIMEOUT_MS = 120_000;

const STEPS = [
  {
    number: '01',
    title: 'Вставьте расшифровку',
    text: 'Текст как есть — с оговорками, повторами и репликами спикеров.',
  },
  {
    number: '02',
    title: 'Модель разбирает встречу',
    text: 'DeepSeek V4.1 Flash читает текст и возвращает строгий JSON, сервер проверяет его по схеме.',
  },
  {
    number: '03',
    title: 'Заберите задачи',
    text: 'Резюме и список задач. Ответственные и сроки — только из того, что прозвучало.',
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
    <main className="relative min-h-screen overflow-hidden">
      {/* Фон: цветные пятна и точечная сетка */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -top-52 left-1/2 h-[520px] w-[980px] -translate-x-1/2 rounded-full bg-gradient-to-r from-indigo-200/70 via-violet-200/60 to-sky-200/70 blur-3xl" />
        <div className="absolute -right-40 top-64 h-80 w-80 rounded-full bg-fuchsia-200/50 blur-3xl" />
        <div className="absolute -left-32 top-96 h-72 w-72 rounded-full bg-emerald-200/40 blur-3xl" />
        <div className="bg-dots absolute inset-x-0 top-0 h-[560px] opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:pt-8">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/25">
              <LogoMark className="h-6 w-6" />
            </span>
            <span>
              <span className="block text-base font-semibold tracking-tight text-slate-900">Итоги встречи</span>
              <span className="block text-xs text-slate-500">резюме и задачи из расшифровки</span>
            </span>
          </div>
          <a
            href="https://github.com/PavelStrelkov/meeting-digest"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/70 px-3.5 py-2 text-xs font-medium text-slate-600 shadow-sm backdrop-blur transition hover:border-slate-300 hover:text-slate-900"
          >
            <GithubIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Код на GitHub</span>
          </a>
        </header>

        <section className="mx-auto mt-12 max-w-3xl text-center sm:mt-16">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/70 bg-white/80 px-3.5 py-1.5 text-xs font-medium text-indigo-700 shadow-sm backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-indigo-500 to-fuchsia-500" />
            DeepSeek V4.1 · без регистрации · текст не сохраняется
          </span>
          <h1 className="mt-5 text-balance text-3xl font-semibold leading-[1.12] tracking-tight text-slate-900 sm:text-[42px]">
            Расшифровка встречи{'\u00A0'}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
              → резюме и задачи
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pretty text-[15px] leading-7 text-slate-600">
            Вставьте текст встречи — приложение вернёт короткое резюме и список задач. Ответственных и сроки укажет только
            в том случае, если их назвали.
          </p>
        </section>

        <div className="mt-10 grid gap-6 lg:grid-cols-2">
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
          <ResultPanel state={result} onRetry={submit} />
        </div>

        <section aria-label="Как это работает" className="mt-10 grid gap-4 sm:grid-cols-3">
          {STEPS.map((step) => (
            <article key={step.number} className="rounded-2xl border border-white/70 bg-white/70 p-5 shadow-sm backdrop-blur">
              <span className="bg-gradient-to-br from-indigo-500 to-fuchsia-500 bg-clip-text text-2xl font-semibold tracking-tight text-transparent">
                {step.number}
              </span>
              <h2 className="mt-2 text-sm font-semibold text-slate-900">{step.title}</h2>
              <p className="mt-1.5 text-sm leading-6 text-slate-500">{step.text}</p>
            </article>
          ))}
        </section>

        <footer className="mt-10 flex flex-col items-center gap-2 text-center text-xs leading-5 text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <LockIcon className="h-3.5 w-3.5" />
            Текст расшифровки отправляется в языковую модель DeepSeek и не сохраняется на сервере.
          </span>
          <span>Не вставляйте персональные данные, пароли и другую чувствительную информацию.</span>
        </footer>
      </div>
    </main>
  );
}
