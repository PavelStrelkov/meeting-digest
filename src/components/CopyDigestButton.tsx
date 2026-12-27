'use client';

import { useEffect, useRef, useState } from 'react';
import type { MeetingDigest } from '@/lib/types';
import { CheckIcon, CopyIcon } from './icons';

/** Собирает результат в обычный текст — для вставки в мессенджер или почту. */
export function digestToText(digest: MeetingDigest): string {
  const lines: string[] = ['Резюме встречи', digest.summary, '', 'Задачи'];
  if (digest.tasks.length === 0) {
    lines.push('На встрече не обсуждали задачи.');
  } else {
    digest.tasks.forEach((task, index) => {
      const details = [task.assignee, task.due].filter(Boolean).join(', ');
      lines.push(`${index + 1}. ${task.title}${details ? ` — ${details}` : ''}`);
    });
  }
  return lines.join('\n');
}

const COPIED_FEEDBACK_MS = 2000;

export function CopyDigestButton({ digest }: { digest: MeetingDigest }) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );

  async function copy() {
    try {
      await navigator.clipboard.writeText(digestToText(digest));
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    } catch {
      // Буфер обмена недоступен (например, страница открыта не по https) — оставляем кнопку как была.
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70 transition hover:border-brand/50 hover:text-brand"
    >
      {copied ? <CheckIcon className="h-3.5 w-3.5 text-brand" /> : <CopyIcon className="h-3.5 w-3.5" />}
      {copied ? 'Скопировано' : 'Скопировать'}
    </button>
  );
}
