import { describe, expect, it } from 'vitest';
import { ANALOG_TASKS } from '../data/analogs';
import { MOCKS, getMock } from '../data/mocks';
import { SKILLS } from '../data/skills';
import type { Answer, AppState, MockAttempt, SelfScore } from '../data/types';
import { generateTask, GENERATED_SKILLS, GENERATED_SKILL_LABELS } from './generator';
import {
  analyzeProof,
  askAi,
  buildSystemPrompt,
  isAiConfigured,
  mentorOpening,
  solutionStepText,
  stepQuestion,
} from './mentor';
import { getMockTasks, scoreMock } from './mock';
import { checkNumeric } from './numeric';
import { applyPracticeResult } from './progress';
import { buildReportHtml, buildWeeklyReport } from './report';
import { createInitialState } from './storage';
import {
  GIST_FILENAME,
  pullFromCloud,
  pushToCloud,
  verifyToken,
} from './sync';
import type { SyncConfig } from './sync';

describe('генератор аналогов', () => {
  it('генерирует корректную задачу по каждому из 23 навыков и трём уровням сложности', () => {
    const skillIds = Object.keys(SKILLS);
    expect(GENERATED_SKILLS.length).toBe(skillIds.length);
    for (const skill of GENERATED_SKILLS) {
      expect(skillIds, skill).toContain(skill);
      for (const level of [1, 2, 3] as const) {
        const t = generateTask(skill, () => 0.37, level);
        expect(t, `${skill}/${level}`).not.toBeNull();
        expect(t!.skill, skill).toBe(skill);
        expect(t!.difficulty, `${skill}/${level}`).toBe(level);
        expect(t!.hints?.length, skill).toBe(3);
        expect(t!.solution.length, skill).toBeGreaterThanOrEqual(2);
        expect(t!.takeaway.length, skill).toBeGreaterThan(10);
        if (t!.kind === 'numeric') {
          expect(t!.numeric, skill).toBeDefined();
          expect(Number.isFinite(t!.numeric!.value), skill).toBe(true);
          expect(
            checkNumeric(String(t!.numeric!.value).replace('.', ','), t!.numeric!.value, t!.numeric!.tolerance),
            skill,
          ).toBe(true);
        } else {
          expect(t!.kind, skill).toBe('choice');
          expect(t!.options && t!.options.length, skill).toBeGreaterThanOrEqual(2);
          expect(t!.correctIndex, skill).toBeGreaterThanOrEqual(0);
          expect(t!.correctIndex!, skill).toBeLessThan(t!.options!.length);
        }
        expect(GENERATED_SKILL_LABELS[skill], skill).toBeTruthy();
      }
    }
  });

  it('новые задачи отличаются по id и по числам', () => {
    const a = generateTask('B1', () => 0.1)!;
    const b = generateTask('B1', () => 0.9)!;
    expect(a.id).not.toBe(b.id);
    expect(a.prompt).not.toBe(b.prompt);
  });

  it('неизвестный навык возвращает null', () => {
    expect(generateTask('Z9')).toBeNull();
  });
});

describe('наставник: локальный режим и AI', () => {
  const task = ANALOG_TASKS[0];

  it('открытие и шаги опираются на условие, подсказки и эталон', () => {
    const open = mentorOpening(task);
    expect(open).toContain(task.prompt);
    expect(open).toContain(task.hints![0]);
    expect(solutionStepText(task, 0)).toContain('Шаг 1');
    expect(solutionStepText(task, 0)).toContain('Почему');
    expect(stepQuestion(task, 0)).toContain('Шаг 1');
    expect(buildSystemPrompt(task)).toContain(task.answerDisplay);
    expect(buildSystemPrompt(task)).toContain('сократически');
  });

  it('проверка доказательства: пустой текст — слабо, подробный с обоснованием — лучше', () => {
    const openTask = ANALOG_TASKS.find((t) => t.kind === 'choice')!;
    const weak = analyzeProof(openTask, 'не знаю');
    expect(weak.score).toBe('weak');
    expect(weak.checks.length).toBeGreaterThanOrEqual(4);
    expect(weak.feedback.length).toBeGreaterThan(0);

    const good = analyzeProof(
      openTask,
      'Так как по условию треугольники равны по двум сторонам и углу между ними, следовательно соответствующие элементы равны, поэтому AB = AC. Что и требовалось доказать. Ответ: AB = AC.',
    );
    expect(['ok', 'partial']).toContain(good.score);
    expect(good.checks.some((c) => c.label.includes('обоснование') && c.ok)).toBe(true);
    expect(good.checks.some((c) => c.label.includes('вывод') && c.ok)).toBe(true);
  });

  it('askAi: отправляет запрос, возвращает ответ и понятно падает при ошибке', async () => {
    const cfg = {
      apiUrl: 'https://example.test/v1/chat/completions',
      apiKey: 'sk-test',
      model: 'test-model',
    };
    expect(isAiConfigured(cfg)).toBe(true);
    expect(isAiConfigured({ ...cfg, apiKey: '' })).toBe(false);

    let seenBody = '';
    let seenAuth = '';
    const okFetch = (async (_url: RequestInfo | URL, init?: RequestInit) => {
      seenBody = String(init?.body ?? '');
      seenAuth = String((init?.headers as Record<string, string>)?.Authorization ?? '');
      return new Response(
        JSON.stringify({ choices: [{ message: { content: 'Какой первый шаг?' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof fetch;

    const reply = await askAi(
      cfg,
      [
        { role: 'system', content: 'system' },
        { role: 'user', content: 'привет' },
      ],
      okFetch,
    );
    expect(reply).toBe('Какой первый шаг?');
    expect(seenBody).toContain('"model":"test-model"');
    expect(seenAuth).toBe('Bearer sk-test');

    const badFetch = (async () =>
      new Response(JSON.stringify({ error: { message: 'Invalid API key' } }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })) as typeof fetch;
    await expect(askAi(cfg, [{ role: 'user', content: 'x' }], badFetch)).rejects.toThrow(/401/);

    await expect(
      askAi({ ...cfg, apiKey: '' }, [{ role: 'user', content: 'x' }], okFetch),
    ).rejects.toThrow(/не подключён/);
  });
});

describe('недельный отчёт родителю', () => {
  const NOW = 1_760_000_000_000;

  function richState(): AppState {
    let s = createInitialState();
    s = {
      ...s,
      profile: { name: 'Иван', track: 'both' },
      activity: { lastDate: '2026-01-01', streak: 3, bestStreak: 5, totalDays: 10 },
    };
    s = applyPracticeResult(s, 'an-A1-1', true, 0, NOW - 2 * 3600 * 1000);
    s = applyPracticeResult(s, 'an-A1-2', false, 2, NOW - 3 * 3600 * 1000);
    s = applyPracticeResult(s, 'an-B1-1', true, 1, NOW - 4 * 3600 * 1000);
    // завершённый пробник
    const mock = getMock('mock-1')!;
    const answers: Record<string, Answer> = {};
    const selfChecks: Record<string, SelfScore> = {};
    for (const t of getMockTasks(mock)) {
      if (t.kind === 'numeric') answers[t.id] = { raw: String(t.numeric!.value).replace('.', ',') };
      else if (t.kind === 'choice') answers[t.id] = { choice: t.correctIndex };
      else selfChecks[t.id] = 1;
    }
    const attempt: MockAttempt = {
      mockId: 'mock-1',
      startedAt: NOW - 7200 * 1000,
      deadlineAt: NOW - 7200 * 1000 + mock.durationMin * 60 * 1000,
      phase: 'done',
      currentIndex: 0,
      answers,
      selfChecks,
      finishedAt: NOW - 3600 * 1000,
      timeSpentSec: 1200,
    };
    s = {
      ...s,
      mocks: { attempts: { [attempt.mockId]: attempt } },
      oral: {
        history: [
          {
            id: 'o1',
            ticketId: 'oral-geo',
            date: NOW - 5 * 3600 * 1000,
            ratings: { m11: 1, 'an-C1-2': 0.5 },
            durationSec: 900,
            passed: true,
          },
        ],
      },
    };
    return s;
  }

  it('собирает активность, практику, пробники, устные и рекомендации', () => {
    const s = richState();
    const r = buildWeeklyReport(s, NOW);
    expect(r.name).toBe('Иван');
    expect(r.activeDays).toBeGreaterThanOrEqual(1);
    expect(r.solvedPractice).toBe(2);
    expect(r.practiceTouched).toBe(3);
    expect(r.mocks).toHaveLength(1);
    expect(r.mocks[0].pct).toBe(100);
    expect(r.oralPassed).toBe(1);
    expect(r.oralTotal).toBe(1);
    expect(r.activeErrors).toBeGreaterThanOrEqual(1);
    expect(r.weak.length).toBeGreaterThan(0);
    expect(r.recommendations.length).toBeGreaterThanOrEqual(2);
    expect(r.masteryAvg).toBeGreaterThan(0);
    expect(r.history).toBeDefined();
    expect(r.history.activeDays).toBeGreaterThanOrEqual(0);
  });

  it('HTML-отчёт автономный и содержит ключевые блоки', () => {
    const html = buildReportHtml(buildWeeklyReport(richState(), NOW));
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('Недельный отчёт');
    expect(html).toContain('Иван');
    expect(html).toContain('Пробники за неделю');
    expect(html).toContain('Динамика недели');
    expect(html).toContain('Слабые темы');
    expect(html).toContain('Что делать дальше');
    expect(html).toContain('@media print');
  });

  it('пустое состояние: отчёт не падает и подсказывает пробник', () => {
    const r = buildWeeklyReport(createInitialState(), NOW);
    expect(r.activeDays).toBe(0);
    expect(r.mocks).toHaveLength(0);
    expect(r.recommendations.some((x) => x.includes('пробник'))).toBe(true);
    expect(buildReportHtml(r)).toContain('Пробников за неделю не было');
  });

  it('в отчёт попадает только выбранный пробник', () => {
    const r = buildWeeklyReport(richState(), NOW);
    expect(MOCKS.length).toBeGreaterThanOrEqual(8);
    expect(r.mocks[0].id).toBe('mock-1');
    expect(scoreMock(getMock('mock-1')!, richState().mocks.attempts['mock-1']).score).toBe(8);
  });
});

describe('облачная синхронизация (GitHub Gist)', () => {
  const cfg: SyncConfig = { token: 'ghp_test', gistId: '', lastSyncAt: null };

  it('verifyToken возвращает логин и обрабатывает 401', async () => {
    const okFetch = (async (url: RequestInfo | URL) => {
      expect(String(url)).toContain('/user');
      return new Response(JSON.stringify({ login: 'Sam0yl' }), { status: 200 });
    }) as typeof fetch;
    expect(await verifyToken('ghp_test', okFetch)).toBe('Sam0yl');

    const badFetch = (async () =>
      new Response(JSON.stringify({ message: 'Bad credentials' }), { status: 401 })) as typeof fetch;
    await expect(verifyToken('bad', badFetch)).rejects.toThrow(/401/);
  });

  it('pushToCloud создаёт гист, затем обновляет его по id', async () => {
    const state = createInitialState();
    state.profile.name = 'Иван';
    let calls = 0;
    const fetchImpl = (async (url: RequestInfo | URL, init?: RequestInit) => {
      calls += 1;
      const u = String(url);
      if (calls === 1) {
        expect(u).toMatch(/\/gists$/);
        expect(init?.method).toBe('POST');
        const body = JSON.parse(String(init?.body));
        expect(body.public).toBe(false);
        expect(body.files[GIST_FILENAME].content).toContain('"app": "gym1543-start"');
        return new Response(
          JSON.stringify({ id: 'gist123', updated_at: '2026-12-30T10:00:00Z' }),
          { status: 201, headers: { 'Content-Type': 'application/json' } },
        );
      }
      expect(u).toMatch(/\/gists\/gist123$/);
      expect(init?.method).toBe('PATCH');
      return new Response(
        JSON.stringify({ id: 'gist123', updated_at: '2026-12-30T11:00:00Z' }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof fetch;

    const first = await pushToCloud(cfg, state, 1_760_000_000_000, fetchImpl);
    expect(first.gistId).toBe('gist123');
    expect(first.updatedAt).toBe(Date.parse('2026-12-30T10:00:00Z'));

    const second = await pushToCloud({ ...cfg, gistId: 'gist123' }, state, 1_760_000_100_000, fetchImpl);
    expect(second.gistId).toBe('gist123');
    expect(calls).toBe(2);
  });

  it('pullFromCloud возвращает состояние из гиста и отклоняет чужой файл', async () => {
    const state = createInitialState();
    state.profile.name = 'Иван';
    const content = JSON.stringify({ app: 'gym1543-start', exportedAt: new Date().toISOString(), state });
    const fetchImpl = (async () =>
      new Response(
        JSON.stringify({
          updated_at: '2026-12-30T10:00:00Z',
          files: { [GIST_FILENAME]: { content } },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;

    const res = await pullFromCloud({ ...cfg, gistId: 'gist123' }, fetchImpl);
    expect(res.state.profile.name).toBe('Иван');
    expect(res.updatedAt).toBe(Date.parse('2026-12-30T10:00:00Z'));

    const badFetch = (async () =>
      new Response(
        JSON.stringify({ files: { [GIST_FILENAME]: { content: '{"foo":1}' } } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )) as typeof fetch;
    await expect(pullFromCloud({ ...cfg, gistId: 'gist123' }, badFetch)).rejects.toThrow(/повреждён/);

    await expect(pullFromCloud(cfg, fetchImpl)).rejects.toThrow(/id гиста/);
  });

  it('pushToCloud без токена и при сетевой ошибке даёт понятное сообщение', async () => {
    await expect(pushToCloud({ ...cfg, token: '' }, createInitialState())).rejects.toThrow(/токен/);
    const netFetch = (async () => {
      throw new Error('offline');
    }) as typeof fetch;
    await expect(pushToCloud(cfg, createInitialState(), Date.now(), netFetch)).rejects.toThrow(/интернет/);
  });
});
