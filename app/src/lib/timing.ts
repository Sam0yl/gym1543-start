import { recordHistoryTime } from './history';

/** Статистика времени решения задач (хранится локально, не в AppState). */

export interface TimingStats {
  totalSec: number;
  count: number;
  bySkill: Record<string, { sec: number; count: number }>;
  byTask: Record<string, { sec: number; count: number; last: number }>;
}

const KEY = 'gym1543-start:timing';

export function loadTiming(): TimingStats {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { totalSec: 0, count: 0, bySkill: {}, byTask: {} };
    const obj = JSON.parse(raw) as Partial<TimingStats>;
    return {
      totalSec: typeof obj.totalSec === 'number' ? obj.totalSec : 0,
      count: typeof obj.count === 'number' ? obj.count : 0,
      bySkill: obj.bySkill && typeof obj.bySkill === 'object' ? obj.bySkill : {},
      byTask: obj.byTask && typeof obj.byTask === 'object' ? obj.byTask : {},
    };
  } catch {
    return { totalSec: 0, count: 0, bySkill: {}, byTask: {} };
  }
}

export function recordTiming(taskId: string, skill: string, sec: number): void {
  const s = Math.max(1, Math.min(3600, Math.round(sec)));
  try {
    const st = loadTiming();
    st.totalSec += s;
    st.count += 1;
    const sk = st.bySkill[skill] ?? { sec: 0, count: 0 };
    sk.sec += s;
    sk.count += 1;
    st.bySkill[skill] = sk;
    const tk = st.byTask[taskId] ?? { sec: 0, count: 0, last: 0 };
    tk.sec += s;
    tk.count += 1;
    tk.last = s;
    st.byTask[taskId] = tk;
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch {
    // ignore
  }
  // Дублируем время в дневную историю для экрана «Динамика»
  recordHistoryTime(s);
}

export function avgSkillTime(stats: TimingStats, skill: string): number | null {
  const sk = stats.bySkill[skill];
  if (!sk || sk.count === 0) return null;
  return Math.round(sk.sec / sk.count);
}

export function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
