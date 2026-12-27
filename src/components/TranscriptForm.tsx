'use client';

import type { ExampleTranscript } from '@/lib/example';
import { MAX_TEXT_CHARS } from '@/lib/limits';
import { ArrowRightIcon, SparkIcon, Spinner } from './icons';

type TranscriptFormProps = {
  text: string;
  fieldError: string | null;
  isBusy: boolean;
  examples: readonly ExampleTranscript[];
  onTextChange: (value: string) => void;
  onSubmit: () => void;
  onUseExample: (exampleText: string) => void;
  onClear: () => void;
};

const FIELD_ID = 'transcript';
const HINT_ID = 'transcript-hint';

export function TranscriptForm({
  text,
  fieldError,
  isBusy,
  examples,
  onTextChange,
  onSubmit,
  onUseExample,
  onClear,
}: TranscriptFormProps) {
  const length = text.trim().length;

  return (
    <form
      className="flex flex-col rounded-3xl border border-white/80 bg-white/90 p-5 shadow-[0_24px_60px_-32px_rgba(30,27,75,0.35)] backdrop-blur sm:p-7"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={FIELD_ID} className="text-sm font-semibold text-slate-900">
          Расшифровка встречи
        </label>
        <button
          type="button"
          className="rounded-full px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40"
          onClick={onClear}
          disabled={isBusy || text.length === 0}
        >
          Очистить
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400">Примеры:</span>
        {examples.map((example) => (
          <button
            key={example.label}
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-40"
            onClick={() => onUseExample(example.text)}
            disabled={isBusy}
          >
            <SparkIcon className="h-3.5 w-3.5" />
            {example.label}
          </button>
        ))}
      </div>

      <textarea
        id={FIELD_ID}
        className="mt-4 min-h-[300px] w-full flex-1 resize-y rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-[15px] leading-7 text-slate-900 placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white focus:outline-none focus:ring-4 focus:ring-indigo-500/10 disabled:bg-slate-50 disabled:text-slate-500"
        placeholder="Например: «Анна: давайте начнём. Договорились выпустить первую версию в пятницу…»"
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        disabled={isBusy}
        aria-invalid={fieldError ? true : undefined}
        aria-describedby={HINT_ID}
        spellCheck={false}
      />

      <div className="mt-3 flex items-start justify-between gap-3 text-xs">
        <p id={HINT_ID} role={fieldError ? 'alert' : undefined} className={fieldError ? 'font-medium text-rose-600' : 'text-slate-400'}>
          {fieldError ?? `Вставьте текст как есть — переписывать и чистить его не нужно. До ${MAX_TEXT_CHARS.toLocaleString('ru-RU')} знаков.`}
        </p>
        <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 tabular-nums text-slate-500">
          {length.toLocaleString('ru-RU')} / {MAX_TEXT_CHARS.toLocaleString('ru-RU')}
        </span>
      </div>

      <button
        type="submit"
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:brightness-110 focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
        disabled={isBusy}
      >
        {isBusy ? (
          <>
            <Spinner />
            Разбираю…
          </>
        ) : (
          <>
            Разобрать встречу
            <ArrowRightIcon className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}
