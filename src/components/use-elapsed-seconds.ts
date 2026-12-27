'use client';

import { useEffect, useState } from 'react';

/** Секунды с момента старта запроса — чтобы пользователь видел, что работа идёт. */
export function useElapsedSeconds(startedAt: number): number {
  const [seconds, setSeconds] = useState(() => Math.floor((Date.now() - startedAt) / 1000));

  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 250);
    return () => clearInterval(timer);
  }, [startedAt]);

  return seconds;
}
