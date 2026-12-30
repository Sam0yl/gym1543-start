import { describe, expect, it } from 'vitest';
import { ANALOG_TASKS } from '../data/analogs';
import { getMock } from '../data/mocks';
import { PHYSICS_TASKS } from '../data/physics';
import type { AppState } from '../data/types';
import { computeAchievements } from './achievements';
import { pickNextTask } from './adaptive';
import { buildExamPlan, daysUntilExam } from './examPlan';
import { askAiStream, checkSimpleArithmetic } from './mentor';
import { applyPracticeResult } from './progress';
import { createInitialState } from './storage';

const NOW = 1_760_000_000_000;
const DAY = 24 * 3600 * 1000;

describe('адаптивный выбор следующей задачи', () => {
  it('сначала берёт просроченное повторение, затем слабый навык', () => {
    let s = createInitialState();
    expect(pickNextTask(s, NOW)).not.toBeNull();

    s = {
      ...s,
      review: {
        items: {
          'an-A1-1': {
            taskId: 'an-A1-1',
            intervalIndex: 0,
            dueAt: NOW - 1000,
            lastResult: 'correct',
            updatedAt: NOW - DAY,
          },
        },
      },
    };
    const pick = pickNextTask(s, NOW)!;
    expect(pick.taskId).toBe('an-A1-1');
    expect(pick.reason).toMatch(/повтор/i);

    const s2 = createInitialState();
    const pick2 = pickNextTask(s2, NOW)!;
    expect(ANALOG_TASKS.some((t) => t.id === pick2.taskId)).toBe(true);
    expect(pick2.skillTitle.length).toBeGreaterThan(2);
  });

  it('после решения всех аналогов возвращает null', () => {
    let s: AppState = createInitialState();
    for (const t of ANALOG_TASKS) s = applyPracticeResult(s, t.id, true, 0, NOW);
    // убираем повторения, чтобы проверить именно отсутствие нерешённых
    s = { ...s, review: { items: {} } };
    const pick = pickNextTask(s, NOW);
    expect(pick).toBeNull();
  });
});

describe('план до экзамена', () => {
  it('считает дни и строит недели с вехами и планом Б', () => {
    expect(daysUntilExam('2026-04-08', new Date(2026, 2, 1).getTime())).toBeGreaterThan(30);
    expect(daysUntilExam('2026-04-08', new Date(2026, 3, 9).getTime())).toBe(0);

    const s = createInitialState();
    s.profile.examDate = '2026-04-08';
    const plan = buildExamPlan(s, NOW);
    expect(plan.daysLeft).toBeGreaterThan(0);
    expect(plan.weeks.length).toBe(plan.weeksLeft);
    expect(plan.weeks.length).toBeGreaterThanOrEqual(1);
    expect(plan.weeks.length).toBeLessThanOrEqual(16);
    for (const w of plan.weeks) {
      expect(w.goal.length).toBeGreaterThan(10);
      expect(w.milestone.length).toBeGreaterThan(5);
      expect(w.focus.length).toBeGreaterThan(0);
    }
    expect(plan.planB.length).toBeGreaterThanOrEqual(2);
    expect(plan.weeklyHours).toMatch(/минут/);
  });
});

describe('достижения', () => {
  it('открываются по мере прогресса и показывают прогресс', () => {
    let s = createInitialState();
    const a0 = computeAchievements(s, NOW);
    expect(a0.length).toBeGreaterThanOrEqual(12);
    expect(a0.every((a) => !a.unlocked)).toBe(true);
    expect(a0.find((a) => a.id === 'diag')!.progress).toBe('0/1');

    s = {
      ...s,
      diagnostic: { ...s.diagnostic, completed: true, finishedAt: NOW },
      activity: { lastDate: '2026-01-01', streak: 3, bestStreak: 3, totalDays: 3 },
    };
    s = applyPracticeResult(s, 'an-A1-1', true, 0, NOW);
    const a1 = computeAchievements(s, NOW);
    expect(a1.find((a) => a.id === 'diag')!.unlocked).toBe(true);
    expect(a1.find((a) => a.id === 'first')!.unlocked).toBe(true);
    expect(a1.find((a) => a.id === 'streak3')!.unlocked).toBe(true);
    expect(a1.find((a) => a.id === 'ten')!.unlocked).toBe(false);
    expect(a1.find((a) => a.id === 'ten')!.progress).toBe('1/10');
  });

  it('пробник на 70%+ открывает достижение mock70', () => {
    const m3 = getMock('mock-phys3')!;
    const answers: Record<string, { raw: string }> = {};
    for (const id of m3.taskIds) {
      const t = PHYSICS_TASKS[id];
      if (t && t.kind === 'numeric') answers[id] = { raw: String(t.numeric!.value).replace('.', ',') };
    }
    const s: AppState = {
      ...createInitialState(),
      mocks: {
        attempts: {
          'mock-phys3': {
            mockId: 'mock-phys3',
            startedAt: NOW - 1000,
            deadlineAt: NOW + 100000,
            phase: 'done',
            currentIndex: 0,
            answers,
            selfChecks: {},
            finishedAt: NOW,
            timeSpentSec: 100,
          },
        },
      },
    };
    const ach = computeAchievements(s, NOW);
    expect(ach.find((a) => a.id === 'mock')!.unlocked).toBe(true);
    expect(ach.find((a) => a.id === 'mock70')!.unlocked).toBe(true);
  });
});

describe('AI 2.0: стриминг, арифметика, лимиты', () => {
  const cfg = { apiUrl: 'https://example.test/v1/chat/completions', apiKey: 'sk-test', model: 'm' };

  it('checkSimpleArithmetic находит неверные равенства и пропускает верные', () => {
    const good = checkSimpleArithmetic('Считаем: 2 + 3 = 5, 10 - 4 = 6, 3 · 4 = 12.');
    expect(good.checked).toBe(3);
    expect(good.wrong).toEqual([]);
    const bad = checkSimpleArithmetic('Получаем 2 + 2 = 5 и 6 : 2 = 3.');
    expect(bad.checked).toBe(2);
    expect(bad.wrong.length).toBe(1);
    expect(bad.wrong[0]).toContain('2 + 2 = 5');
  });

  it('askAiStream читает SSE-поток по частям', async () => {
    const chunks = [
      'data: {"choices":[{"delta":{"content":"Какой "}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"первый шаг?"}}]}\n\n',
      'data: [DONE]\n\n',
    ];
    const encoder = new TextEncoder();
    const body = new ReadableStream({
      start(controller) {
        for (const c of chunks) controller.enqueue(encoder.encode(c));
        controller.close();
      },
    });
    const fetchImpl = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      const bodyJson = JSON.parse(String(init?.body));
      expect(bodyJson.stream).toBe(true);
      return new Response(body, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      });
    }) as typeof fetch;
    const deltas: string[] = [];
    const text = await askAiStream(cfg, [{ role: 'user', content: 'x' }], (d) => deltas.push(d), fetchImpl);
    expect(text).toBe('Какой первый шаг?');
    expect(deltas.join('')).toBe('Какой первый шаг?');
  });

  it('askAiStream поддерживает обычный JSON-ответ и ошибки', async () => {
    const jsonFetch = (async () =>
      new Response(JSON.stringify({ choices: [{ message: { content: 'Готово' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;
    const deltas: string[] = [];
    expect(await askAiStream(cfg, [{ role: 'user', content: 'x' }], (d) => deltas.push(d), jsonFetch)).toBe('Готово');
    expect(deltas).toEqual(['Готово']);

    const badFetch = (async () =>
      new Response(JSON.stringify({ error: { message: 'limit' } }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;
    await expect(
      askAiStream(cfg, [{ role: 'user', content: 'x' }], () => {}, badFetch),
    ).rejects.toThrow(/429/);

    const invalidFetch = (async () => new Response('', { status: 200 })) as typeof fetch;
    await expect(
      askAiStream({ ...cfg, apiUrl: 'http://evil.example/v1' }, [{ role: 'user', content: 'x' }], () => {}, invalidFetch),
    ).rejects.toThrow(/Недопустимый адрес/);
  });
});
