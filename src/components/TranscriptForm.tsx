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
      className="flex h-full flex-col rounded-2xl border border-white/10 bg-ink-700/80 p-5 shadow-2xl shadow-black/40 backdrop-blur sm:p-7"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={FIELD_ID} className="font-display text-sm font-bold text-white">
          Расшифровка встречи
        </label>
        <button
          type="button"
          className="rounded-full px-2.5 py-1 text-xs font-medium text-white/45 transition hover:bg-white/10 hover:text-brand disabled:opacity-40"
          onClick={onClear}
          disabled={isBusy || text.length === 0}
        >
          Очистить
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="text-xs text-white/40">Примеры:</span>
        {examples.map((example) => (
          <button
            key={example.label}
            type="button"
            className="inline-flex items-center gap-1.5 rounded-full border border-brand/40 px-3 py-1.5 text-xs font-medium text-brand transition hover:border-brand hover:bg-brand hover:text-ink-800 disabled:opacity-40"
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
        className="mt-4 min-h-[300px] w-full flex-1 resize-y rounded-xl border border-white/10 bg-ink-900/70 p-4 text-[15px] leading-7 text-white placeholder:text-white/30 focus:border-brand/60 focus:outline-none focus:ring-4 focus:ring-brand/15 disabled:bg-ink-900/40 disabled:text-white/40"
        placeholder="Например: «Анна: давайте начнём. Договорились выпустить первую версию в пятницу…»"
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        disabled={isBusy}
        aria-invalid={fieldError ? true : undefined}
        aria-describedby={HINT_ID}
        spellCheck={false}
      />

      <div className="mt-3 flex items-start justify-between gap-3 text-xs">
        <p id={HINT_ID} role={fieldError ? 'alert' : undefined} className={fieldError ? 'font-medium text-rose-300' : 'text-white/40'}>
          {fieldError ?? `Вставьте текст как есть — переписывать и чистить его не нужно. До ${MAX_TEXT_CHARS.toLocaleString('ru-RU')} знаков.`}
        </p>
        <span className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 tabular-nums text-white/60">
          {length.toLocaleString('ru-RU')} / {MAX_TEXT_CHARS.toLocaleString('ru-RU')}
        </span>
      </div>

      <button
        type="submit"
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-4 font-display text-sm font-bold text-ink-800 shadow-[0_0_44px_rgba(252,203,36,0.22)] transition hover:bg-[#ffd84a] focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/30 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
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
