import { describe, expect, it } from 'vitest';
import { MOCKS, getMock } from '../data/mocks';
import { ORAL_TICKETS } from '../data/oral';
import { TASKS } from '../data/tasks';
import type { Answer, AppState, MockAttempt, SelfScore } from '../data/types';
import { getMockTasks, schoolStyleEstimate, scoreMock } from './mock';
import { applyDiagnosticJournal, applyPracticeResult } from './progress';
import { DAY_MS, dueReviewItems, scheduleReview } from './review';
import { createInitialState } from './storage';
import { findAnyTask } from './tutor';

describe('интервальное повторение', () => {
  const now = 1_700_000_000_000;

  it('первый верный ответ — через 1 день, ошибка — снова через 1 день', () => {
    const first = scheduleReview(undefined, 'an-A1-1', true, now);
    expect(first.intervalIndex).toBe(0);
    expect(first.dueAt).toBe(now + 1 * DAY_MS);
    expect(first.mastered).toBe(false);

    const wrong = scheduleReview(first, 'an-A1-1', false, now + 5 * DAY_MS);
    expect(wrong.intervalIndex).toBe(0);
    expect(wrong.dueAt).toBe(now + 6 * DAY_MS);
    expect(wrong.lastResult).toBe('wrong');
  });

  it('верные ответы ведут по интервалам 1 → 3 → 7 → 14 → 30 и затем «усвоено»', () => {
    let item = scheduleReview(undefined, 'an-A1-1', true, now)!;
    expect(item.dueAt - now).toBe(1 * DAY_MS);
    const intervals: number[] = [1];
    for (let i = 0; i < 4; i++) {
      item = scheduleReview(item, 'an-A1-1', true, now);
      intervals.push(Math.round((item.dueAt - now) / DAY_MS));
    }
    expect(intervals).toEqual([1, 3, 7, 14, 30]);
    expect(item.mastered).toBe(false);
    // ещё один верный ответ — все интервалы пройдены
    item = scheduleReview(item, 'an-A1-1', true, now);
    expect(item.mastered).toBe(true);
    expect(dueReviewItems({ 'an-A1-1': item }, now + 100 * DAY_MS)).toHaveLength(0);
  });

  it('просроченная задача попадает в очередь «сегодня»', () => {
    const item = scheduleReview(undefined, 'an-A1-1', true, now)!;
    expect(dueReviewItems({ x: item }, now)).toHaveLength(0);
    expect(dueReviewItems({ x: item }, now + 2 * DAY_MS)).toHaveLength(1);
  });
});

describe('практика → повторение → журнал ошибок', () => {
  it('ошибка создаёт карточку повторения и запись в журнале; верный ответ закрывает практику', () => {
    let state: AppState = createInitialState();
    state = applyPracticeResult(state, 'an-A1-1', false, 2, 1000);
    expect(state.journal.entries['an-A1-1'].context).toBe('practice');
    expect(state.journal.entries['an-A1-1'].resolvedAt).toBeNull();
    expect(state.journal.entries['an-A1-1'].wrongCount).toBe(1);
    expect(state.review.items['an-A1-1'].lastResult).toBe('wrong');
    expect(state.review.items['an-A1-1'].dueAt).toBe(1000 + DAY_MS);
    expect(state.practice.attempts['an-A1-1'].solved).toBe(false);
    expect(state.practice.attempts['an-A1-1'].hintsUsed).toBe(2);

    state = applyPracticeResult(state, 'an-A1-1', true, 0, 2000);
    expect(state.journal.entries['an-A1-1'].resolvedAt).toBe(2000);
    expect(state.practice.attempts['an-A1-1'].solved).toBe(true);
    expect(state.review.items['an-A1-1'].lastResult).toBe('correct');
    expect(state.review.items['an-A1-1'].intervalIndex).toBe(1);
    expect(state.review.items['an-A1-1'].dueAt).toBe(2000 + 3 * DAY_MS);
    expect(state.practice.attempts['an-A1-1'].tries).toBe(2);
  });

  it('ошибки диагностики попадают в журнал', () => {
    let state = createInitialState();
    const answers: Record<string, Answer> = {};
    const selfChecks: Record<string, SelfScore> = {};
    // все верно, кроме m7 (B1): неверный ответ
    for (const t of TASKS) {
      if (t.kind === 'numeric') answers[t.id] = { raw: String(t.numeric!.value).replace('.', ',') };
      else if (t.kind === 'choice') answers[t.id] = { choice: t.correctIndex };
      else selfChecks[t.id] = 1;
    }
    answers['m7'] = { raw: '20' };
    state = {
      ...state,
      diagnostic: { ...state.diagnostic, completed: true, finishedAt: 5000, answers, selfChecks },
    };
    state = applyDiagnosticJournal(state, 5000);
    const entries = Object.values(state.journal.entries);
    expect(entries).toHaveLength(1);
    expect(entries[0].taskId).toBe('m7');
    expect(entries[0].context).toBe('diagnostic');
    expect(entries[0].resolvedAt).toBeNull();
  });
});

describe('пробники и устные билеты', () => {
  it('шестнадцать пробников: десять письменных (8–9 задач, 120 минут) и шесть физических', () => {
    expect(MOCKS).toHaveLength(16);
    for (const id of ['mock-1', 'mock-2023', 'mock-2', 'mock-3', 'mock-4', 'mock-5', 'mock-demo-mat', 'mock-2019', 'mock-demo-physchem']) {
      const m = getMock(id)!;
      expect(m.taskIds, id).toHaveLength(8);
      expect(m.durationMin, id).toBe(120);
      expect(getMockTasks(m), id).toHaveLength(8);
    }
    const m2022 = getMock('mock-2022')!;
    expect(m2022.title).toContain('2022');
    expect(m2022.taskIds).toHaveLength(9);
    expect(getMockTasks(m2022)).toHaveLength(9);
    expect(m2022.durationMin).toBe(120);
    // новые официальные варианты и демоверсия физ-хим
    const m2019 = getMock('mock-2019')!;
    expect(m2019.year).toBe('2019');
    expect(getMockTasks(m2019).filter((t) => t.kind === 'open')).toHaveLength(1);
    const demoPh = getMock('mock-demo-physchem')!;
    expect(demoPh.title).toContain('физ-хим');
    expect(getMockTasks(demoPh).every((t) => t.subject === 'math')).toBe(true);
    const mphys = getMock('mock-phys')!;
    expect(mphys.taskIds).toHaveLength(6);
    expect(mphys.durationMin).toBe(45);
    expect(getMockTasks(mphys)).toHaveLength(6);
    // все задачи физического пробника — из банка физики и с автопроверкой
    expect(getMockTasks(mphys).every((t) => t.subject === 'physics' && t.kind === 'numeric')).toBe(true);

    const mphys2 = getMock('mock-phys2')!;
    expect(mphys2.taskIds).toHaveLength(8);
    expect(mphys2.durationMin).toBe(60);
    expect(getMockTasks(mphys2)).toHaveLength(8);
    expect(getMockTasks(mphys2).every((t) => t.subject === 'physics')).toBe(true);
    expect(getMockTasks(mphys2).filter((t) => t.kind === 'open')).toHaveLength(2);

    const mphys3 = getMock('mock-phys3')!;
    expect(mphys3.taskIds).toHaveLength(8);
    expect(mphys3.durationMin).toBe(45);
    expect(getMockTasks(mphys3)).toHaveLength(8);
    expect(getMockTasks(mphys3).every((t) => t.subject === 'physics' && t.kind === 'numeric')).toBe(true);

    const demo = getMock('mock-demo-mat')!;
    expect(demo.title).toContain('Демоверсия');
    expect(getMockTasks(demo)).toHaveLength(8);
    expect(getMockTasks(demo).filter((t) => t.kind === 'open')).toHaveLength(2);
    expect(getMockTasks(demo).filter((t) => t.kind === 'choice')).toHaveLength(1);
    expect(getMockTasks(demo).filter((t) => t.kind === 'numeric')).toHaveLength(5);

    const mphys4 = getMock('mock-phys4')!;
    expect(mphys4.taskIds).toHaveLength(8);
    expect(mphys4.durationMin).toBe(45);
    expect(getMockTasks(mphys4)).toHaveLength(8);
    expect(getMockTasks(mphys4).every((t) => t.subject === 'physics' && t.kind === 'numeric')).toBe(true);

    const m2023 = getMock('mock-2023')!;
    expect(getMockTasks(m2023).filter((t) => t.kind === 'open')).toHaveLength(2);
    const m4 = getMock('mock-4')!;
    expect(getMockTasks(m4).filter((t) => t.kind === 'open')).toHaveLength(1);

    for (const id of ['mock-phys5', 'mock-phys6']) {
      const mp = getMock(id)!;
      expect(mp.taskIds, id).toHaveLength(8);
      expect(mp.durationMin, id).toBe(60);
      const tasks = getMockTasks(mp);
      expect(tasks, id).toHaveLength(8);
      expect(tasks.every((t) => t.subject === 'physics' && t.kind === 'open'), id).toBe(true);
    }
  });

  it('новые пробники (№ 2–№ 5 и физические) решаются на полный балл', () => {
    for (const id of ['mock-2', 'mock-3', 'mock-4', 'mock-5', 'mock-demo-mat', 'mock-2019', 'mock-2022', 'mock-demo-physchem', 'mock-phys', 'mock-phys2', 'mock-phys3', 'mock-phys4', 'mock-phys5', 'mock-phys6']) {
      const mock = getMock(id)!;
      const answers: Record<string, Answer> = {};
      const selfChecks: Record<string, SelfScore> = {};
      for (const t of getMockTasks(mock)) {
        if (t.kind === 'numeric') answers[t.id] = { raw: String(t.numeric!.value).replace('.', ',') };
        else if (t.kind === 'choice') answers[t.id] = { choice: t.correctIndex };
        else selfChecks[t.id] = 1;
      }
      const attempt: MockAttempt = {
        mockId: id,
        startedAt: 0,
        deadlineAt: mock.durationMin * 60 * 1000,
        phase: 'done',
        currentIndex: 0,
        answers,
        selfChecks,
        finishedAt: 1,
        timeSpentSec: 600,
      };
      const res = scoreMock(mock, attempt);
      expect(res.score, id).toBe(res.max);
      expect(res.level, id).toBe('high');
    }
  });

  it('полностью верный пробник 2023 даёт 8 из 8', () => {
    const mock = getMock('mock-2023')!;
    const answers: Record<string, Answer> = {};
    const selfChecks: Record<string, SelfScore> = {};
    for (const t of getMockTasks(mock)) {
      if (t.kind === 'numeric') answers[t.id] = { raw: String(t.numeric!.value).replace('.', ',') };
      else if (t.kind === 'choice') answers[t.id] = { choice: t.correctIndex };
      else selfChecks[t.id] = 1;
    }
    const attempt: MockAttempt = {
      mockId: mock.id,
      startedAt: 0,
      deadlineAt: 120 * 60 * 1000,
      phase: 'done',
      currentIndex: 0,
      answers,
      selfChecks,
      finishedAt: 1,
      timeSpentSec: 3600,
    };
    const res = scoreMock(mock, attempt);
    expect(res.score).toBe(8);
    expect(res.max).toBe(8);
    expect(res.level).toBe('high');
    expect(res.correct).toBe(8);

    // без оценки развёрнутых — максимум 6
    const partial = scoreMock(mock, { ...attempt, selfChecks: {} });
    expect(partial.score).toBe(6);
    expect(partial.level).toBe('high');
  });

  it('все задачи устных билетов существуют', () => {
    expect(ORAL_TICKETS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(ORAL_TICKETS.map((t) => t.id)).size).toBe(ORAL_TICKETS.length);
    for (const t of ORAL_TICKETS) {
      expect(t.taskIds.length).toBeGreaterThanOrEqual(2);
      for (const id of t.taskIds) {
        expect(findAnyTask(id), `нет задачи ${id} для билета ${t.id}`).toBeDefined();
      }
      expect(t.questions.length).toBeGreaterThanOrEqual(2);
    }
    // в новых билетах 13–18 есть геометрия и физика
    const newTickets = ORAL_TICKETS.filter((t) => /^oral-(geo|phys)[5-8]$/.test(t.id));
    expect(newTickets).toHaveLength(8);
    expect(newTickets.filter((t) => t.id.startsWith('oral-geo'))).toHaveLength(4);
    expect(newTickets.filter((t) => t.id.startsWith('oral-phys'))).toHaveLength(4);
    // билеты 19–20 используют качественные задачи по физике
    expect(ORAL_TICKETS.find((t) => t.id === 'oral-phys7')?.taskIds).toEqual(['phys-open-diffusion', 'phys-open-boiling']);
    expect(ORAL_TICKETS.find((t) => t.id === 'oral-phys8')?.taskIds).toEqual(['phys-open-steel-boat', 'phys-open-swim']);
  });
});

describe('школьная шкала (ориентир)', () => {
  it('переводит баллы пробника в ориентир ≈4 балла за задачу', () => {
    expect(schoolStyleEstimate(8, 8, 8)).toEqual({ points: 32, maxPoints: 32 });
    expect(schoolStyleEstimate(7.5, 8, 8)).toEqual({ points: 30, maxPoints: 32 });
    expect(schoolStyleEstimate(4, 8, 8)).toEqual({ points: 16, maxPoints: 32 });
    expect(schoolStyleEstimate(0, 0, 8)).toEqual({ points: 0, maxPoints: 32 });
  });
});
