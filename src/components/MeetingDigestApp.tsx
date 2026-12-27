'use client';

import { useState } from 'react';
import { EXAMPLE_TRANSCRIPT } from '@/lib/example';
import { MAX_TEXT_CHARS } from '@/lib/limits';
import type { SummarizeFailure, SummarizeSuccess } from '@/lib/types';
import { LogoMark } from './icons';
import { ResultPanel } from './ResultPanel';
import type { ResultState } from './result-state';
import { TranscriptForm } from './TranscriptForm';

/** Сервер может сделать до двух запросов к модели по 45 секунд — ждём с запасом. */
const REQUEST_TIMEOUT_MS = 120_000;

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

  function handleUseExample() {
    setText(EXAMPLE_TRANSCRIPT);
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
    <main className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-gradient-to-b from-white to-transparent" />

      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:pt-14">
        <header className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
            <LogoMark className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl">Итоги встречи</h1>
            <p className="text-sm text-slate-500">Вставьте расшифровку — получите резюме и задачи</p>
          </div>
        </header>

        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          <TranscriptForm
            text={text}
            fieldError={fieldError}
            isBusy={isBusy}
            onTextChange={handleTextChange}
            onSubmit={submit}
            onUseExample={handleUseExample}
            onClear={handleClear}
          />
          <ResultPanel state={result} onRetry={submit} />
        </div>

        <footer className="mt-8 max-w-3xl text-xs leading-5 text-slate-400">
          Текст расшифровки отправляется в языковую модель (DeepSeek) и не сохраняется на сервере. Не вставляйте персональные
          данные, пароли и другую чувствительную информацию.
        </footer>
      </div>
    </main>
  );
}
