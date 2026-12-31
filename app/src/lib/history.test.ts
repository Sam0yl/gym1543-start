import { afterEach, describe, expect, it, vi } from 'vitest';
import { createInitialState } from './storage';
import {
  buildDynamics,
  clearHistory,
  loadHistory,
  recordHistoryTime,
  recordMockHistory,
  recordPracticeHistory,
} from './history';

function makeStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
  } as Storage;
}

describe('дневная история и экран «Динамика»', () => {
  const NOW = new Date(2027, 2, 15, 12, 0, 0).getTime();

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('копит попытки, подсказки, время и результаты пробников по дням', () => {
    const mock = makeStorage();
    vi.stubGlobal('localStorage', mock);
    recordPracticeHistory(true, 0, NOW);
    recordPracticeHistory(false, 2, NOW + 1000);
    recordPracticeHistory(true, 1, NOW + 2000);
    recordHistoryTime(90, NOW);
    recordMockHistory({
      key: 'mock-1:1',
      at: NOW,
      mockId: 'mock-1',
      title: 'Пробник № 1 · сборный',
      score: 8,
      max: 8,
      pct: 100,
      timeSec: 3600,
    });
    // повторная запись той же попытки не дублируется
    recordMockHistory({
      key: 'mock-1:1',
      at: NOW,
      mockId: 'mock-1',
      title: 'Пробник № 1 · сборный',
      score: 8,
      max: 8,
      pct: 100,
      timeSec: 3600,
    });

    const data = loadHistory();
    const day = data.days[Object.keys(data.days)[0]];
    expect(day.attempts).toBe(3);
    expect(day.correct).toBe(2);
    expect(day.clean).toBe(1);
    expect(day.hints).toBe(3);
    expect(day.timeSec).toBe(90);
    expect(data.mocks).toHaveLength(1);
    expect(data.mocks[0].pct).toBe(100);
  });

  it('buildDynamics собирает неделю, самостоятельность, тренд и слабые темы', () => {
    const mock = makeStorage();
    vi.stubGlobal('localStorage', mock);
    recordPracticeHistory(true, 0, NOW);
    recordPracticeHistory(false, 1, NOW + 1000);
    recordHistoryTime(120, NOW);
    recordMockHistory({
      key: 'm1',
      at: NOW - 2 * 24 * 3600 * 1000,
      mockId: 'mock-1',
      title: 'Пробник № 1',
      score: 4,
      max: 8,
      pct: 50,
      timeSec: 3600,
    });
    recordMockHistory({
      key: 'm2',
      at: NOW,
      mockId: 'mock-2',
      title: 'Пробник № 2',
      score: 6,
      max: 8,
      pct: 75,
      timeSec: 3600,
    });

    const state = createInitialState();
    const dyn = buildDynamics(state, NOW);
    expect(dyn.week).toHaveLength(7);
    expect(dyn.attempts7).toBe(2);
    expect(dyn.correct7).toBe(1);
    expect(dyn.clean7).toBe(1);
    expect(dyn.minutes7).toBe(2);
    expect(dyn.activeDays7).toBe(1);
    expect(dyn.cleanShare).toBe(50);
    expect(dyn.mockTrend).toHaveLength(2);
    expect(dyn.mockDelta).toBe(25);
    expect(dyn.weak.length).toBeGreaterThan(0);
    expect(dyn.weak[0].mastery).toBeLessThan(80);
    // сегодняшний день — последний столбик
    expect(dyn.week[6].attempts).toBe(2);
  });

  it('пустая история и сброс не ломают динамику', () => {
    const mock = makeStorage();
    vi.stubGlobal('localStorage', mock);
    const state = createInitialState();
    const dyn = buildDynamics(state, NOW);
    expect(dyn.attempts7).toBe(0);
    expect(dyn.minutes7).toBe(0);
    expect(dyn.cleanShare).toBe(0);
    expect(dyn.mockTrend).toHaveLength(0);
    expect(dyn.mockDelta).toBeNull();
    expect(dyn.week.every((d) => d.attempts === 0)).toBe(true);
    clearHistory();
    expect(loadHistory().days).toEqual({});
  });
});
