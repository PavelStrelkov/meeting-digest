'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type RevealProps = {
  children: ReactNode;
  /** Откуда выезжает блок: слева, справа или снизу. */
  variant?: 'left' | 'right' | 'up';
  /** Задержка перед появлением, миллисекунды. */
  delayMs?: number;
  className?: string;
};

/**
 * Показывает содержимое, когда оно попадает в видимую область.
 * Повторяет анимацию лендинга multihoma.com (fadeinleft / fadeinright с задержкой);
 * при `prefers-reduced-motion` блоки видны сразу.
 */
export function Reveal({ children, variant = 'up', delayMs = 0, className }: RevealProps) {
  const nodeRef = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setShown(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setShown(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.12 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={nodeRef}
      data-variant={variant}
      style={delayMs ? { transitionDelay: `${delayMs}ms` } : undefined}
      className={`reveal${shown ? ' reveal-shown' : ''}${className ? ` ${className}` : ''}`}
    >
      {children}
    </div>
  );
}
