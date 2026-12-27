'use client';

import { MAX_TEXT_CHARS } from '@/lib/limits';
import { ArrowRightIcon, Spinner } from './icons';

type TranscriptFormProps = {
  text: string;
  fieldError: string | null;
  isBusy: boolean;
  onTextChange: (value: string) => void;
  onSubmit: () => void;
  onUseExample: () => void;
  onClear: () => void;
};

const FIELD_ID = 'transcript';
const HINT_ID = 'transcript-hint';

export function TranscriptForm({ text, fieldError, isBusy, onTextChange, onSubmit, onUseExample, onClear }: TranscriptFormProps) {
  const length = text.trim().length;

  return (
    <form
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label htmlFor={FIELD_ID} className="text-sm font-semibold text-slate-900">
          Расшифровка встречи
        </label>
        <div className="flex items-center gap-4 text-xs font-medium">
          <button type="button" className="text-slate-500 underline decoration-slate-300 underline-offset-4 transition hover:text-slate-900 disabled:opacity-40" onClick={onUseExample} disabled={isBusy}>
            Вставить пример
          </button>
          <button type="button" className="text-slate-500 underline decoration-slate-300 underline-offset-4 transition hover:text-slate-900 disabled:opacity-40" onClick={onClear} disabled={isBusy || text.length === 0}>
            Очистить
          </button>
        </div>
      </div>

      <textarea
        id={FIELD_ID}
        className="mt-3 min-h-[320px] w-full resize-y rounded-xl border border-slate-300 bg-white p-4 text-[15px] leading-7 text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10 disabled:bg-slate-50 disabled:text-slate-500"
        placeholder="Например: «Анна: давайте начнём. Договорились выпустить первую версию в пятницу…»"
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        disabled={isBusy}
        aria-invalid={fieldError ? true : undefined}
        aria-describedby={HINT_ID}
        spellCheck={false}
      />

      <div className="mt-2 flex items-start justify-between gap-3 text-xs">
        <p id={HINT_ID} role={fieldError ? 'alert' : undefined} className={fieldError ? 'font-medium text-red-600' : 'text-slate-400'}>
          {fieldError ?? `Вставьте текст как есть — переписывать и чистить его не нужно. До ${MAX_TEXT_CHARS.toLocaleString('ru-RU')} знаков.`}
        </p>
        <span className="shrink-0 tabular-nums text-slate-400">
          {length.toLocaleString('ru-RU')} / {MAX_TEXT_CHARS.toLocaleString('ru-RU')}
        </span>
      </div>

      <button
        type="submit"
        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/30 disabled:cursor-not-allowed disabled:bg-slate-400"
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
