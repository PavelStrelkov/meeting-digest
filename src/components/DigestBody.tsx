'use client';

import type { DigestTask } from '@/lib/types';
import { CalendarIcon, CheckIcon } from './icons';
import { assigneeGradient, assigneeInitials } from './task-utils';

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">{children}</h2>;
}

function AssigneeChip({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 py-1 pl-1 pr-2.5 text-xs font-medium text-white/90">
      <span
        className={`flex h-5 w-5 items-center justify-center rounded-full bg-gradient-to-br ${assigneeGradient(name)} text-[10px] font-bold text-white`}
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
    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/15 px-2.5 py-1 text-xs font-medium text-brand ring-1 ring-brand/30">
      <CalendarIcon className="h-3.5 w-3.5" />
      {due}
    </span>
  );
}

function TaskItem({ task }: { task: DigestTask }) {
  return (
    <li className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4 transition hover:border-brand/40 hover:bg-white/[0.06]">
      <span
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-ink-800 shadow-[0_0_18px_rgba(252,203,36,0.25)]"
        aria-hidden="true"
      >
        <CheckIcon className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium leading-6 text-white">{task.title}</p>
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
    <div className="flex items-start gap-3 rounded-xl border border-dashed border-brand/40 bg-brand/[0.06] p-4">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand/15 text-brand" aria-hidden="true">
        <CheckIcon className="h-3.5 w-3.5" />
      </span>
      <div>
        <p className="font-display text-sm font-bold text-white">На встрече не обсуждали задачи</p>
        <p className="mt-1 text-sm leading-6 text-white/60">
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
        <div className="mt-3 rounded-2xl bg-brand p-5 text-ink-800 shadow-[0_20px_60px_-30px_rgba(252,203,36,0.6)]">
          <p className="text-[15px] font-medium leading-7">{summary}</p>
        </div>
      </section>

      <section className="mt-7">
        <div className="flex items-center justify-between gap-3">
          <SectionTitle>Задачи</SectionTitle>
          {tasks.length > 0 && (
            <span className="rounded-full bg-brand/15 px-2.5 py-0.5 text-xs font-bold tabular-nums text-brand">{tasks.length}</span>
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
