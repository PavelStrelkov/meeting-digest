'use client';

import type { DigestTask } from '@/lib/types';
import { CalendarIcon, CheckIcon } from './icons';
import { assigneeGradient, assigneeInitials } from './task-utils';

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{children}</h2>;
}

function AssigneeChip({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 py-1 pl-1 pr-2.5 text-xs font-medium text-slate-700">
      <span
        className={`flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br ${assigneeGradient(name)} text-[10px] font-semibold text-white`}
        aria-hidden="true"
      >
        {assigneeInitials(name)}
      </span>
      {name}
    </span>
  );
}

function DueChip({ due }: { due: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-amber-200/80">
      <CalendarIcon className="h-3.5 w-3.5" />
      {due}
    </span>
  );
}

function TaskItem({ task }: { task: DigestTask }) {
  return (
    <li className="flex gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      <span
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-sm shadow-indigo-500/30"
        aria-hidden="true"
      >
        <CheckIcon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium leading-6 text-slate-900">{task.title}</p>
        {(task.assignee || task.due) && (
          <div className="mt-2 flex flex-wrap gap-2">
            {task.assignee && <AssigneeChip name={task.assignee} />}
            {task.due && <DueChip due={task.due} />}
          </div>
        )}
      </div>
    </li>
  );
}

function NoTasksNotice() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-dashed border-violet-200 bg-violet-50/60 p-4">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-violet-500 shadow-sm" aria-hidden="true">
        <CheckIcon className="h-3.5 w-3.5" />
      </span>
      <div>
        <p className="text-sm font-semibold text-slate-900">На встрече не обсуждали задачи</p>
        <p className="mt-1 text-sm leading-6 text-slate-600">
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
        <div className="mt-3 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/90 via-white to-violet-50/70 p-4 sm:p-5">
          <p className="text-[15px] leading-7 text-slate-800">{summary}</p>
        </div>
      </section>

      <section className="mt-7">
        <div className="flex items-center justify-between gap-3">
          <SectionTitle>Задачи</SectionTitle>
          {tasks.length > 0 && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-indigo-700">
              {tasks.length}
            </span>
          )}
        </div>
        {tasks.length === 0 ? (
          <div className="mt-3">
            <NoTasksNotice />
          </div>
        ) : (
          <ul className="mt-3 space-y-2.5">
            {tasks.map((task, index) => (
              <TaskItem key={`${index}-${task.title}`} task={task} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
