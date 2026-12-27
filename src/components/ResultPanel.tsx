'use client';

import { CopyDigestButton } from './CopyDigestButton';
import { DigestBody } from './DigestBody';
import { AlertIcon, CheckIcon, RefreshIcon, SparkIcon, Spinner } from './icons';
import type { ResultState } from './result-state';
import { useElapsedSeconds } from './use-elapsed-seconds';

type ResultPanelProps = {
  state: ResultState;
  onRetry: () => void;
};

const IDLE_HINTS = [
  'Резюме встречи в 1–3 предложениях',
  'Задачи с ответственным и сроком — если их назвали',
  'Прямой ответ «на встрече не обсуждали задачи»',
];

function formatDuration(durationMs: number): string {
  if (durationMs < 1000) return `${durationMs} мс`;
  return `${(durationMs / 1000).toFixed(1).replace('.', ',')} с`;
}

function IdleState() {
  return (
    <div className="flex h-full flex-col items-center justify-center py-8 text-center">
      <div className="relative">
        <div className="absolute inset-0 -z-10 rounded-2xl bg-gradient-to-br from-indigo-300/60 to-fuchsia-300/60 blur-xl" aria-hidden="true" />
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-lg shadow-indigo-500/25">
          <SparkIcon className="h-6 w-6" />
        </div>
      </div>
      <p className="mt-5 text-base font-semibold text-slate-900">Здесь появится результат</p>
      <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
        Вставьте расшифровку встречи и нажмите «Разобрать встречу» — вернём короткое резюме и список задач.
      </p>
      <ul className="mt-6 grid w-full max-w-sm gap-2 text-left">
        {IDLE_HINTS.map((hint) => (
          <li key={hint} className="flex items-start gap-2.5 rounded-xl bg-slate-50/80 px-3 py-2">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600" aria-hidden="true">
              <CheckIcon className="h-3 w-3" />
            </span>
            <span className="text-xs leading-5 text-slate-600">{hint}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function LoadingState({ startedAt }: { startedAt: number }) {
  const seconds = useElapsedSeconds(startedAt);

  return (
    <div>
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white shadow-md shadow-indigo-500/25">
          <Spinner className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-900">Модель читает расшифровку</p>
          <p className="text-xs tabular-nums text-slate-500">обычно 3–10 секунд · прошло {seconds} с</p>
        </div>
      </div>

      <div className="mt-6 space-y-3" aria-hidden="true">
        <div className="skeleton h-3 w-28 rounded-full" />
        <div className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
          <div className="skeleton h-3.5 w-full rounded-full" />
          <div className="skeleton mt-2.5 h-3.5 w-11/12 rounded-full" />
          <div className="skeleton mt-2.5 h-3.5 w-2/3 rounded-full" />
        </div>
        <div className="skeleton mt-6 h-3 w-20 rounded-full" />
        <div className="skeleton h-16 w-full rounded-2xl" />
        <div className="skeleton h-16 w-full rounded-2xl" />
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50/80 p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
          <AlertIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-semibold text-rose-900">Не получилось разобрать встречу</p>
          <p className="mt-1.5 text-sm leading-6 text-rose-800">{message}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-rose-600/20 transition hover:bg-rose-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-500/25"
        >
          <RefreshIcon className="h-4 w-4" />
          Повторить
        </button>
        <p className="text-xs leading-5 text-rose-700/80">Введённый текст остался в поле слева — набирать его заново не нужно.</p>
      </div>
    </div>
  );
}

function DoneState({
  digest,
  meta,
}: {
  digest: Extract<ResultState, { kind: 'done' }>['digest'];
  meta: { model: string; durationMs: number };
}) {
  return (
    <div className="animate-rise">
      <DigestBody summary={digest.summary} tasks={digest.tasks} />
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-400">
        <span>
          Разобрано за {formatDuration(meta.durationMs)} · модель {meta.model}
        </span>
        <CopyDigestButton digest={digest} />
      </div>
    </div>
  );
}

export function ResultPanel({ state, onRetry }: ResultPanelProps) {
  return (
    <section
      aria-label="Результат разбора"
      aria-live="polite"
      className="h-full min-h-[420px] rounded-3xl border border-white/80 bg-white/90 p-5 shadow-[0_24px_60px_-32px_rgba(30,27,75,0.35)] backdrop-blur sm:p-7"
    >
      {state.kind === 'idle' && <IdleState />}
      {state.kind === 'loading' && <LoadingState startedAt={state.startedAt} />}
      {state.kind === 'error' && <ErrorState message={state.message} onRetry={onRetry} />}
      {state.kind === 'done' && <DoneState digest={state.digest} meta={state.meta} />}
    </section>
  );
}
