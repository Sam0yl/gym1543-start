import type { ReviewItem } from '../data/types';

export const DAY_MS = 24 * 60 * 60 * 1000;

/** Интервалы повторения в днях: 1 → 3 → 7 → 14 → 30, затем «усвоено» */
export const REVIEW_INTERVALS_DAYS = [1, 3, 7, 14, 30] as const;

/**
 * Обновляет карточку повторения по результату попытки.
 * Первый верный ответ — повтор через 1 день; каждый следующий верный шаг
 * переводит на следующий интервал; ошибка или просмотр решения сбрасывают на 1 день.
 */
export function scheduleReview(
  prev: ReviewItem | undefined,
  taskId: string,
  correct: boolean,
  now: number,
): ReviewItem {
  if (!correct) {
    return {
      taskId,
      intervalIndex: 0,
      dueAt: now + REVIEW_INTERVALS_DAYS[0] * DAY_MS,
      lastResult: 'wrong',
      updatedAt: now,
      mastered: false,
    };
  }
  if (!prev) {
    return {
      taskId,
      intervalIndex: 0,
      dueAt: now + REVIEW_INTERVALS_DAYS[0] * DAY_MS,
      lastResult: 'correct',
      updatedAt: now,
      mastered: false,
    };
  }
  const lastIndex = REVIEW_INTERVALS_DAYS.length - 1;
  if (prev.mastered) {
    return {
      ...prev,
      dueAt: now + REVIEW_INTERVALS_DAYS[lastIndex] * DAY_MS,
      lastResult: 'correct',
      updatedAt: now,
    };
  }
  const mastered = prev.intervalIndex >= lastIndex;
  const nextIndex = Math.min(prev.intervalIndex + 1, lastIndex);
  return {
    taskId,
    intervalIndex: nextIndex,
    dueAt: now + REVIEW_INTERVALS_DAYS[nextIndex] * DAY_MS,
    lastResult: 'correct',
    updatedAt: now,
    mastered,
  };
}

export function isReviewDue(item: ReviewItem, now: number): boolean {
  return !item.mastered && item.dueAt <= now;
}

export function dueReviewItems(
  items: Record<string, ReviewItem>,
  now: number,
): ReviewItem[] {
  return Object.values(items)
    .filter((i) => isReviewDue(i, now))
    .sort((a, b) => a.dueAt - b.dueAt);
}

export function upcomingReviewItems(
  items: Record<string, ReviewItem>,
  now: number,
): ReviewItem[] {
  return Object.values(items)
    .filter((i) => !i.mastered && i.dueAt > now)
    .sort((a, b) => a.dueAt - b.dueAt);
}

export function masteredReviewItems(
  items: Record<string, ReviewItem>,
): ReviewItem[] {
  return Object.values(items).filter((i) => i.mastered);
}

export function reviewStageLabel(item: ReviewItem): string {
  const total = REVIEW_INTERVALS_DAYS.length;
  const n = Math.min(item.intervalIndex + 1, total);
  return `интервал ${n} из ${total} · ${REVIEW_INTERVALS_DAYS[item.intervalIndex]} дн.`;
}

export function formatReviewDue(dueAt: number, now: number): string {
  const diff = dueAt - now;
  if (diff <= 0) {
    const overdueDays = Math.floor(-diff / DAY_MS);
    if (overdueDays < 1) return 'пора повторить';
    return `просрочено на ${overdueDays} ${plural(overdueDays, 'день', 'дня', 'дней')}`;
  }
  const days = Math.ceil(diff / DAY_MS);
  if (days <= 1) return 'завтра';
  return `через ${days} ${plural(days, 'день', 'дня', 'дней')}`;
}

export function formatReviewDate(ts: number): string {
  try {
    return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
