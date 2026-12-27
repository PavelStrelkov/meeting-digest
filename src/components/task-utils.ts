/** Цвета аватаров ответственных: подбираются по имени, чтобы один и тот же человек всегда был одного цвета. */
const AVATAR_GRADIENTS = [
  'from-indigo-500 to-violet-500',
  'from-sky-500 to-cyan-500',
  'from-emerald-500 to-teal-500',
  'from-amber-500 to-orange-500',
  'from-rose-500 to-pink-500',
  'from-fuchsia-500 to-purple-500',
];

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

/** Градиент Tailwind для аватара (строки заданы в коде, чтобы Tailwind их увидел при сборке). */
export function assigneeGradient(name: string): string {
  return AVATAR_GRADIENTS[hashString(name.trim().toLowerCase()) % AVATAR_GRADIENTS.length];
}

/** Инициалы из имени: «Анна Петрова» → «АП». */
export function assigneeInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
