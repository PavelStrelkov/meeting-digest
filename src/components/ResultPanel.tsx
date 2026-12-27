'use client';

import { CopyDigestButton } from './CopyDigestButton';
import { DigestBody } from './DigestBody';
import { AlertIcon, RefreshIcon, SparkIcon, Spinner } from './icons';
import type { ResultState } from './result-state';
import { useElapsedSeconds } from './use-elapsed-seconds';

type ResultPanelProps = {
  state: ResultState;
  onRetry: () => void;
};

function formatDuration(durationMs: number): string {
  if (durationMs < 1000) return `${durationMs} мс`;
  return `${(durationMs / 1000).toFixed(1).replace('.', ',')} с`;
}

function IdleState() {
  return (
    <div className="flex h-full flex-col items-start justify-center py-6">
      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
        <SparkIcon className="h-5 w-5" />
      </div>
      <p className="mt-4 text-base font-semibold text-slate-900">Здесь появится результат</p>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        Вставьте расшифровку встречи и нажмите «Разобрать встречу». Приложение вернёт краткое резюме и список задач —
        с ответственными и сроками, если их назвали на встрече.
      </p>
    </div>
  );
}

function LoadingState({ startedAt }: { startedAt: number }) {
  const seconds = useElapsedSeconds(startedAt);

  return (
    <div>
      <p className="flex items-center gap-2 text-sm font-medium text-slate-700">
        <Spinner />
        Модель читает расшифровку
        <span className="tabular-nums text-slate-400">· {seconds} с</span>
      </p>
      <div className="mt-6 animate-pulse space-y-3" aria-hidden="true">
        <div className="h-3 w-28 rounded bg-slate-100" />
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-4 w-11/12 rounded bg-slate-100" />
        <div className="h-4 w-2/3 rounded bg-slate-100" />
        <div className="pt-4">
          <div className="h-3 w-20 rounded bg-slate-100" />
        </div>
        <div className="h-14 w-full rounded-xl bg-slate-100" />
        <div className="h-14 w-full rounded-xl bg-slate-100" />
      </div>
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4">
      <p className="flex items-center gap-2 text-sm font-semibold text-red-800">
        <AlertIcon className="h-4 w-4" />
        Не получилось разобрать встречу
      </p>
      <p className="mt-2 text-sm leading-6 text-red-700">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-600/30"
      >
        <RefreshIcon className="h-4 w-4" />
        Повторить
      </button>
      <p className="mt-3 text-xs leading-5 text-red-600/80">Введённый текст остался в поле слева — набирать его заново не нужно.</p>
    </div>
  );
}

function DoneState({ digest, meta }: { digest: Extract<ResultState, { kind: 'done' }>['digest']; meta: { model: string; durationMs: number } }) {
  return (
    <div className="animate-rise">
      <DigestBody summary={digest.summary} tasks={digest.tasks} />
      <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-400">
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
      className="h-full min-h-[380px] rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      {state.kind === 'idle' && <IdleState />}
      {state.kind === 'loading' && <LoadingState startedAt={state.startedAt} />}
      {state.kind === 'error' && <ErrorState message={state.message} onRetry={onRetry} />}
      {state.kind === 'done' && <DoneState digest={state.digest} meta={state.meta} />}
    </section>
  );
}
