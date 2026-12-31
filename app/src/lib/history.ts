import type { AppState } from '../data/types';
import { DAY_MS, dayKey } from './activity';
import { computeMastery } from './mastery';

/**
 * Локальная история активности для экрана «Динамика».
 * Хранится отдельно от AppState (как русский/теория/время), входит в backup extras.
 */

export interface HistoryDay {
  /** YYYY-MM-DD (локальная дата) */
  date: string;
  /** Попытки в тренажёре за день */
  attempts: number;
  /** Верные попытки */
  correct: number;
  /** Верные попытки без подсказок */
  clean: number;
  /** Сумма открытых подсказок */
  hints: number;
  /** Время решения задач, сек */
  timeSec: number;
}

export interface MockHistoryEntry {
  /** Уникальный ключ попытки: mockId + время завершения */
  key: string;
  /** Время завершения, timestamp */
  at: number;
  mockId: string;
  title: string;
  score: number;
  max: number;
  pct: number;
  timeSec: number;
}

export interface HistoryData {
  version: 1;
  days: Record<string, HistoryDay>;
  mocks: MockHistoryEntry[];
}

export interface DayBar {
  date: string;
  label: string;
  attempts: number;
  minutes: number;
  correct: number;
  clean: number;
}

export interface MockTrendPoint {
  at: number;
  mockId: string;
  title: string;
  score: number;
  max: number;
  pct: number;
}

export interface WeakTopic {
  skillId: string;
  title: string;
  mastery: number;
}

export interface DynamicsSummary {
  week: DayBar[];
  attempts7: number;
  correct7: number;
  clean7: number;
  minutes7: number;
  activeDays7: number;
  cleanShare: number;
  mockTrend: MockTrendPoint[];
  mockDelta: number | null;
  weak: WeakTopic[];
}

const KEY = 'gym1543-start:history';
const MAX_DAYS = 120;

function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function emptyData(): HistoryData {
  return { version: 1, days: {}, mocks: [] };
}

function freshDay(date: string): HistoryDay {
  return { date, attempts: 0, correct: 0, clean: 0, hints: 0, timeSec: 0 };
}

function normalizeDay(raw: unknown, date: string): HistoryDay | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
  return {
    date,
    attempts: Math.round(num(o.attempts)),
    correct: Math.round(num(o.correct)),
    clean: Math.round(num(o.clean)),
    hints: Math.round(num(o.hints)),
    timeSec: Math.round(num(o.timeSec)),
  };
}

export function loadHistory(): HistoryData {
  const ls = storage();
  if (!ls) return emptyData();
  try {
    const raw = ls.getItem(KEY);
    if (!raw) return emptyData();
    const obj = JSON.parse(raw) as Partial<HistoryData>;
    const days: Record<string, HistoryDay> = {};
    if (obj.days && typeof obj.days === 'object') {
      for (const [date, value] of Object.entries(obj.days)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
        const d = normalizeDay(value, date);
        if (d) days[date] = d;
      }
    }
    const mocks: MockHistoryEntry[] = [];
    if (Array.isArray(obj.mocks)) {
      for (const m of obj.mocks) {
        if (!m || typeof m !== 'object') continue;
        const x = m as Partial<MockHistoryEntry>;
        if (
          typeof x.key !== 'string' ||
          typeof x.at !== 'number' ||
          typeof x.mockId !== 'string' ||
          typeof x.title !== 'string' ||
          typeof x.score !== 'number' ||
          typeof x.max !== 'number'
        ) {
          continue;
        }
        const max = x.max > 0 ? x.max : 0;
        const score = Math.max(0, Math.min(max, x.score));
        mocks.push({
          key: x.key,
          at: x.at,
          mockId: x.mockId,
          title: x.title,
          score,
          max,
          pct: max > 0 ? Math.round((score / max) * 100) : 0,
          timeSec: typeof x.timeSec === 'number' && x.timeSec >= 0 ? Math.round(x.timeSec) : 0,
        });
      }
    }
    mocks.sort((a, b) => a.at - b.at);
    return { version: 1, days, mocks: mocks.slice(-60) };
  } catch {
    return emptyData();
  }
}

export function saveHistory(data: HistoryData): void {
  const ls = storage();
  if (!ls) return;
  try {
    // Оставляем только последние MAX_DAYS дней
    const dates = Object.keys(data.days).sort();
    const days: Record<string, HistoryDay> = {};
    for (const d of dates.slice(-MAX_DAYS)) days[d] = data.days[d];
    ls.setItem(KEY, JSON.stringify({ version: 1, days, mocks: data.mocks.slice(-60) }));
  } catch {
    // ignore
  }
}

function updateDay(now: number, patch: (d: HistoryDay) => void): HistoryData {
  const data = loadHistory();
  const date = dayKey(now);
  const day = data.days[date] ?? freshDay(date);
  patch(day);
  data.days[date] = day;
  saveHistory(data);
  return data;
}

/** Учитывает попытку в тренажёре (верно/неверно и число подсказок). */
export function recordPracticeHistory(
  correct: boolean,
  hintsUsed: number,
  now: number = Date.now(),
): HistoryData {
  const hints = Math.max(0, Math.round(hintsUsed));
  return updateDay(now, (d) => {
    d.attempts += 1;
    if (correct) {
      d.correct += 1;
      if (hints === 0) d.clean += 1;
    }
    d.hints += hints;
  });
}

/** Добавляет время, потраченное на задачу, в сегодняшний день. */
export function recordHistoryTime(sec: number, now: number = Date.now()): HistoryData {
  const s = Math.max(0, Math.min(7200, Math.round(sec)));
  return updateDay(now, (d) => {
    d.timeSec += s;
  });
}

/** Сохраняет результат завершённого пробника (повторные попытки тоже учитываются). */
export function recordMockHistory(entry: MockHistoryEntry): HistoryData {
  const data = loadHistory();
  if (data.mocks.some((m) => m.key === entry.key)) return data;
  data.mocks.push(entry);
  data.mocks.sort((a, b) => a.at - b.at);
  saveHistory(data);
  return data;
}

export function clearHistory(): void {
  const ls = storage();
  if (!ls) return;
  try {
    ls.removeItem(KEY);
  } catch {
    // ignore
  }
}

function localWeekDay(now: number, offsetDays: number): number {
  const d = new Date(now);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - offsetDays);
  return d.getTime();
}

/** Сводка за 7 дней + тренд пробников + слабые темы для экрана «Динамика». */
export function buildDynamics(state: AppState, now: number = Date.now()): DynamicsSummary {
  const history = loadHistory();
  const week: DayBar[] = [];
  let attempts7 = 0;
  let correct7 = 0;
  let clean7 = 0;
  let timeSec7 = 0;
  let activeDays7 = 0;

  for (let i = 6; i >= 0; i -= 1) {
    const ts = localWeekDay(now, i);
    const date = dayKey(ts);
    const d = history.days[date];
    const attempts = d?.attempts ?? 0;
    const minutes = d ? Math.round(d.timeSec / 60) : 0;
    const label = new Date(ts).toLocaleDateString('ru-RU', { weekday: 'short' });
    week.push({
      date,
      label,
      attempts,
      minutes,
      correct: d?.correct ?? 0,
      clean: d?.clean ?? 0,
    });
    attempts7 += attempts;
    correct7 += d?.correct ?? 0;
    clean7 += d?.clean ?? 0;
    timeSec7 += d?.timeSec ?? 0;
    if (attempts > 0 || (d?.timeSec ?? 0) > 0) activeDays7 += 1;
  }

  const mockTrend: MockTrendPoint[] = history.mocks.slice(-5).map((m) => ({
    at: m.at,
    mockId: m.mockId,
    title: m.title,
    score: m.score,
    max: m.max,
    pct: m.pct,
  }));
  const mockDelta =
    mockTrend.length >= 2
      ? mockTrend[mockTrend.length - 1].pct - mockTrend[0].pct
      : null;

  const mastery = computeMastery(state, now);
  const weak: WeakTopic[] = [...mastery.skills]
    .filter((s) => s.mastery < 80)
    .sort((a, b) => a.mastery - b.mastery)
    .slice(0, 3)
    .map((s) => ({ skillId: s.skillId, title: s.title, mastery: s.mastery }));

  return {
    week,
    attempts7,
    correct7,
    clean7,
    minutes7: Math.round(timeSec7 / 60),
    activeDays7,
    cleanShare: attempts7 > 0 ? Math.round((clean7 / attempts7) * 100) : 0,
    mockTrend,
    mockDelta,
    weak,
  };
}

export { DAY_MS };
