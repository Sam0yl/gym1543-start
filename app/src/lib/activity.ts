import type { ActivityState } from '../data/types';

export const DAY_MS = 24 * 60 * 60 * 1000;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** Локальная дата в формате YYYY-MM-DD */
export function dayKey(ts: number = Date.now()): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Разница в календарных днях между двумя ключами дат (b − a) */
export function daysBetweenKeys(a: string, b: string): number {
  const da = new Date(`${a}T00:00:00`).getTime();
  const db = new Date(`${b}T00:00:00`).getTime();
  if (!Number.isFinite(da) || !Number.isFinite(db)) return 0;
  return Math.round((db - da) / DAY_MS);
}

/**
 * Отмечает учебную активность за сегодня и обновляет серию дней.
 * Серия растёт, если предыдущий активный день был вчера; иначе начинается заново.
 */
export function touchActivity(
  prev: ActivityState,
  now: number = Date.now(),
): ActivityState {
  const today = dayKey(now);
  if (prev.lastDate === today) return prev;
  let streak = 1;
  if (prev.lastDate) {
    const diff = daysBetweenKeys(prev.lastDate, today);
    if (diff === 1) streak = Math.max(1, prev.streak + 1);
  }
  return {
    lastDate: today,
    streak,
    bestStreak: Math.max(prev.bestStreak, streak),
    totalDays: prev.totalDays + 1,
  };
}

/** Актуальная серия: если последняя активность была не сегодня и не вчера — серия прервана */
export function currentStreak(
  activity: ActivityState,
  now: number = Date.now(),
): number {
  if (!activity.lastDate) return 0;
  const diff = daysBetweenKeys(activity.lastDate, dayKey(now));
  return diff <= 1 ? activity.streak : 0;
}
