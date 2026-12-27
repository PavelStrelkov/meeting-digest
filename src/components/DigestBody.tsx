'use client';

import type { DigestTask } from '@/lib/types';
import { CalendarIcon, CheckIcon, UserIcon } from './icons';

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">{children}</h2>;
}

function TaskChip({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
      {icon}
      {children}
    </span>
  );
}

function TaskItem({ task }: { task: DigestTask }) {
  return (
    <li className="flex gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-slate-300 text-slate-400" aria-hidden="true">
        <CheckIcon className="h-3 w-3" />
      </span>
      <div className="min-w-0">
        <p className="text-sm font-medium leading-6 text-slate-900">{task.title}</p>
        {(task.assignee || task.due) && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {task.assignee && (
              <TaskChip icon={<UserIcon className="h-3.5 w-3.5" />}>{task.assignee}</TaskChip>
            )}
            {task.due && <TaskChip icon={<CalendarIcon className="h-3.5 w-3.5" />}>{task.due}</TaskChip>}
          </div>
        )}
      </div>
    </li>
  );
}

function NoTasksNotice() {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-200 text-slate-500" aria-hidden="true">
        <CheckIcon className="h-3 w-3" />
      </span>
      <div>
        <p className="text-sm font-medium text-slate-900">На встрече не обсуждали задачи</p>
        <p className="mt-1 text-sm leading-6 text-slate-500">
          В расшифровке не нашлось поручений и обязательств. Если они там были — вставьте текст ещё раз или дополните расшифровку.
        </p>
      </div>
    </div>
  );
}

export function DigestBody({ summary, tasks }: { summary: string; tasks: DigestTask[] }) {
  return (
    <>
      <section>
        <SectionTitle>Резюме встречи</SectionTitle>
        <p className="mt-2 text-[15px] leading-7 text-slate-800">{summary}</p>
      </section>

      <section className="mt-7">
        <div className="flex items-baseline justify-between gap-3">
          <SectionTitle>Задачи</SectionTitle>
          {tasks.length > 0 && <span className="text-xs tabular-nums text-slate-400">{tasks.length}</span>}
        </div>
        {tasks.length === 0 ? (
          <div className="mt-3">
            <NoTasksNotice />
          </div>
        ) : (
          <ul className="mt-3 space-y-2">
            {tasks.map((task, index) => (
              <TaskItem key={`${index}-${task.title}`} task={task} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
