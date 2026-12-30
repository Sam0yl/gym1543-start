import { describe, expect, it } from 'vitest';
import { TASKS } from '../data/tasks';
import type { ActivityState, Answer, AppState, SelfScore } from '../data/types';
import { currentStreak, dayKey, touchActivity } from './activity';
import { parseBackup, serializeBackup } from './backup';
import { buildReminderIcs } from './ics';
import { computeMastery } from './mastery';
import { applyDiagnosticJournal, applyPracticeResult } from './progress';
import { createInitialState, normalizeState } from './storage';
import { buildTodayPlan } from './today';

const NOW = new Date(2026, 11, 30, 12, 0, 0).getTime(); // 30 декабря 2026, локальное время

function withDiagnostic(
  state: AppState,
  wrongSkills: string[] = [],
  partialSkills: string[] = [],
): AppState {
  const answers: Record<string, Answer> = {};
  const selfChecks: Record<string, SelfScore> = {};
  for (const t of TASKS) {
    if (t.kind === 'numeric') answers[t.id] = { raw: String(t.numeric!.value).replace('.', ',') };
    else if (t.kind === 'choice') answers[t.id] = { choice: t.correctIndex };
    else {
      answers[t.id] = { raw: 'решение' };
      selfChecks[t.id] = partialSkills.includes(t.skill) ? 0.5 : 1;
    }
  }
  for (const t of TASKS) {
    if (wrongSkills.includes(t.skill)) {
      if (t.kind === 'numeric') answers[t.id] = { raw: '0' };
      if (t.kind === 'choice') answers[t.id] = { choice: (t.correctIndex! + 1) % t.options!.length };
    }
  }
  return applyDiagnosticJournal(
    {
      ...state,
      diagnostic: {
        ...state.diagnostic,
        startedAt: NOW - 3600_000,
        finishedAt: NOW,
        completed: true,
        answers,
        selfChecks,
      },
    },
    NOW,
  );
}

describe('серия занятий', () => {
  it('растёт за подряд идущие дни и сбрасывается после пропуска', () => {
    let a: ActivityState = { lastDate: null, streak: 0, bestStreak: 0, totalDays: 0 };
    a = touchActivity(a, NOW);
    expect(a.streak).toBe(1);
    expect(a.totalDays).toBe(1);
    // тот же день — без изменений
    expect(touchActivity(a, NOW + 3600_000)).toBe(a);
    // следующий день
    a = touchActivity(a, NOW + 24 * 3600 * 1000);
    expect(a.streak).toBe(2);
    expect(a.bestStreak).toBe(2);
    // пропуск одного дня — серия начинается заново, лучшая сохраняется
    a = touchActivity(a, NOW + 3 * 24 * 3600 * 1000);
    expect(a.streak).toBe(1);
    expect(a.bestStreak).toBe(2);
    expect(a.totalDays).toBe(3);
  });

  it('currentStreak показывает серию, только если занимался сегодня или вчера', () => {
    const a = { lastDate: dayKey(NOW), streak: 4, bestStreak: 5, totalDays: 10 };
    expect(currentStreak(a, NOW)).toBe(4);
    expect(currentStreak(a, NOW + 24 * 3600 * 1000)).toBe(4);
    expect(currentStreak(a, NOW + 2 * 24 * 3600 * 1000)).toBe(0);
  });
});

describe('мастерство навыков', () => {
  it('без диагностики все навыки «не начато»', () => {
    const m = computeMastery(createInitialState(), NOW);
    expect(m.average).toBe(0);
    expect(m.notStartedCount).toBe(25);
    expect(m.skills.every((s) => s.status === 'not-started')).toBe(true);
  });

  it('идеальная диагностика даёт 100% по 17 навыкам диагностики', () => {
    const m = computeMastery(withDiagnostic(createInitialState()), NOW);
    expect(m.masteredCount).toBe(17);
    expect(m.notStartedCount).toBe(8);
    const b1 = m.skills.find((s) => s.skillId === 'B1')!;
    expect(b1.mastery).toBe(100);
    expect(b1.status).toBe('mastered');
    expect(m.average).toBe(Math.round((17 * 100) / 25));
  });

  it('практика поднимает мастерство: пробел в B1 + четыре аналога → 80%', () => {
    let state = withDiagnostic(createInitialState(), ['B1']);
    let b1 = computeMastery(state, NOW).skills.find((s) => s.skillId === 'B1')!;
    expect(b1.mastery).toBe(0);
    expect(b1.status).toBe('gap');

    state = applyPracticeResult(state, 'an-B1-1', true, 0, NOW + 1000);
    b1 = computeMastery(state, NOW + 1000).skills.find((s) => s.skillId === 'B1')!;
    // (0*0.6 + 1.0) / (0.6 + 1) = 62.5 → 63
    expect(b1.mastery).toBe(63);
    expect(b1.status).toBe('partial');

    state = applyPracticeResult(state, 'an-B1-2', true, 2, NOW + 2000);
    b1 = computeMastery(state, NOW + 2000).skills.find((s) => s.skillId === 'B1')!;
    // (0 + 1.0 + 0.7) / (0.6 + 2) = 65.38 → 65
    expect(b1.mastery).toBe(65);
    expect(b1.practice.solved).toBe(2);
    expect(b1.practice.total).toBe(4);

    state = applyPracticeResult(state, 'an-B1-3', true, 0, NOW + 3000);
    b1 = computeMastery(state, NOW + 3000).skills.find((s) => s.skillId === 'B1')!;
    // (0 + 1.0 + 0.7 + 1.0) / (0.6 + 3) = 2.7 / 3.6 = 75
    expect(b1.mastery).toBe(75);
    expect(b1.practice.solved).toBe(3);
    expect(b1.practice.total).toBe(4);

    state = applyPracticeResult(state, 'an-B1-4', true, 0, NOW + 4000);
    b1 = computeMastery(state, NOW + 4000).skills.find((s) => s.skillId === 'B1')!;
    // (0 + 1.0 + 0.7 + 1.0 + 1.0) / (0.6 + 4) = 3.7 / 4.6 = 80.43 → 80
    expect(b1.mastery).toBe(80);
    expect(b1.practice.solved).toBe(4);
    expect(b1.practice.total).toBe(4);
  });

  it('мастерство мягко снижается без практики (до −25%)', () => {
    let state = createInitialState();
    state = applyPracticeResult(state, 'an-A1-1', true, 0, NOW);
    state = applyPracticeResult(state, 'an-A1-2', true, 0, NOW);
    let a1 = computeMastery(state, NOW).skills.find((s) => s.skillId === 'A1')!;
    expect(a1.mastery).toBe(100);
    // через 14 дней — ещё 100
    a1 = computeMastery(state, NOW + 14 * 24 * 3600 * 1000).skills.find(
      (s) => s.skillId === 'A1',
    )!;
    expect(a1.mastery).toBe(100);
    // через 44 дня: 30 дней сверх порога → −30%, но максимум −25% → 75%
    a1 = computeMastery(state, NOW + 44 * 24 * 3600 * 1000).skills.find(
      (s) => s.skillId === 'A1',
    )!;
    expect(a1.mastery).toBe(75);
    expect(a1.status).toBe('partial');
  });
});

describe('план на сегодня', () => {
  it('без диагностики — один шаг «Пройти входную диагностику»', () => {
    const plan = buildTodayPlan(createInitialState(), NOW);
    expect(plan.steps).toHaveLength(1);
    expect(plan.steps[0].id).toBe('diagnostic');
    expect(plan.steps[0].action?.type).toBe('diagnostic');
    expect(plan.doneCount).toBe(0);
  });

  it('после диагностики собирает шаги: повторение → урок → задача → ошибки → пробник', () => {
    const state = withDiagnostic(createInitialState(), ['B1']);
    const plan = buildTodayPlan(state, NOW);
    expect(plan.steps.map((s) => s.id)).toEqual([
      'review',
      'learn',
      'extra',
      'errors',
      'exam',
    ]);
    // повторений пока нет — шаг выполнен
    expect(plan.steps[0].done).toBe(true);
    // основной шаг — урок модуля B1
    expect(plan.steps[1].done).toBe(false);
    expect(plan.steps[1].action).toEqual({ type: 'module-lesson', skillId: 'B1' });
    // есть ошибка B1 в журнале, пробник ещё не сдан
    expect(plan.steps[3].done).toBe(false);
    expect(plan.steps[3].action?.type).toBe('journal');
    expect(plan.steps[4].action?.type).toBe('mock');
    // задача для закрепления — из самого слабого навыка B1
    expect(plan.steps[2].action?.type).toBe('task');
    expect(plan.steps[2].done).toBe(false);
    expect(plan.activeErrors).toBe(1);
  });

  it('после прохождения модуля и решения задач шаги закрываются', () => {
    let state = withDiagnostic(createInitialState(), ['B1']);
    state = {
      ...state,
      tutor: { ...state.tutor, lessonDone: { B1: true, F5: true, F6: true } },
    };
    for (const id of [
      'an-B1-1', 'an-B1-2', 'an-B1-3', 'an-B1-4',
      'an-F5-1', 'an-F5-2', 'an-F5-3', 'an-F5-4',
      'an-F6-1', 'an-F6-2', 'an-F6-3', 'an-F6-4',
    ]) {
      state = applyPracticeResult(state, id, true, 0, NOW);
    }
    const plan = buildTodayPlan(state, NOW);
    expect(plan.steps.find((s) => s.id === 'learn')?.done).toBe(true);
    expect(plan.streak).toBeGreaterThanOrEqual(1);
    // ошибка B1 в журнале остаётся (диагностика), но задача для закрепления уже из другого навыка/или закрыта
    expect(plan.steps.find((s) => s.id === 'extra')).toBeDefined();
  });
});

describe('резервная копия и календарь', () => {
  it('экспорт → импорт возвращает то же состояние', () => {
    let state = withDiagnostic(createInitialState(), ['B1']);
    state = applyPracticeResult(state, 'an-B1-1', true, 1, NOW);
    const text = serializeBackup(state, NOW);
    const parsed = parseBackup(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.diagnostic.completed).toBe(true);
    expect(parsed!.practice.attempts['an-B1-1']?.solved).toBe(true);
    expect(parsed!.activity.streak).toBe(1);
    expect(parsed!.journal.entries['m7']?.context).toBe('diagnostic');
    expect(parsed!.review.items['an-B1-1']?.intervalIndex).toBe(0);
  });

  it('повреждённый файл и чужая версия отклоняются', () => {
    expect(parseBackup('not json')).toBeNull();
    expect(parseBackup(JSON.stringify({ state: { version: 99 } }))).toBeNull();
    expect(normalizeState({ hello: 'world' })).toBeNull();
  });

  it('ICS-напоминание содержит календарь, правило повторения и будильник', () => {
    const ics = buildReminderIcs(NOW);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR,SA;COUNT=16');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('SUMMARY:');
    expect(ics).toContain('END:VCALENDAR');
  });
});
