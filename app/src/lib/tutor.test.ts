import { describe, expect, it } from 'vitest';
import { ANALOG_TASKS } from '../data/analogs';
import { LESSONS } from '../data/lessons';
import { SKILLS } from '../data/skills';
import { TASKS } from '../data/tasks';
import type { AppState, SelfScore } from '../data/types';
import { createInitialState } from './storage';
import { buildTutorPlan, findAnyTask, isModuleDone, moduleAction } from './tutor';

function makeState(
  correctSkillIds: string[] = TASKS.map((t) => t.skill),
  partialSkills: string[] = [],
): AppState {
  const state = createInitialState();
  const answers: AppState['diagnostic']['answers'] = {};
  const selfChecks: Record<string, SelfScore> = {};
  for (const t of TASKS) {
    if (t.kind === 'numeric') {
      answers[t.id] = { raw: String(t.numeric!.value).replace('.', ',') };
    } else if (t.kind === 'choice') {
      answers[t.id] = { choice: t.correctIndex };
    } else {
      answers[t.id] = { raw: 'решение' };
      selfChecks[t.id] = partialSkills.includes(t.skill) ? 0.5 : 1;
    }
  }
  // «сломаем» навыки, которых нет в correctSkillIds
  for (const t of TASKS) {
    if (!correctSkillIds.includes(t.skill)) {
      if (t.kind === 'numeric') answers[t.id] = { raw: '0' };
      if (t.kind === 'choice') answers[t.id] = { choice: (t.correctIndex! + 1) % t.options!.length };
    }
  }
  state.diagnostic = {
    ...state.diagnostic,
    startedAt: 1,
    finishedAt: 2,
    completed: true,
    answers,
    selfChecks,
  };
  return state;
}

describe('уроки', () => {
  it('для каждого навыка с аналогами и для каждого навыка диагностики есть урок', () => {
    for (const s of Object.keys(SKILLS)) {
      expect(LESSONS[s], `нет урока для ${s}`).toBeDefined();
    }
    for (const t of TASKS) {
      expect(LESSONS[t.skill], `нет урока для навыка диагностики ${t.skill}`).toBeDefined();
    }
    for (const t of ANALOG_TASKS) {
      expect(LESSONS[t.skill], `нет урока для навыка аналога ${t.skill}`).toBeDefined();
    }
  });

  it('урок заполнен и его пример соответствует навыку', () => {
    for (const [skillId, l] of Object.entries(LESSONS)) {
      expect(l.skillId, skillId).toBe(skillId);
      expect(l.title.length).toBeGreaterThan(3);
      expect(l.goal.length).toBeGreaterThan(20);
      expect(l.recognize.length).toBeGreaterThanOrEqual(2);
      expect(l.theory.length).toBeGreaterThanOrEqual(1);
      expect(l.steps.length).toBeGreaterThanOrEqual(3);
      expect(l.mistakes.length).toBeGreaterThanOrEqual(2);
      expect(l.oralQuestions.length).toBeGreaterThanOrEqual(1);
      expect(l.summary.length).toBeGreaterThanOrEqual(2);
      expect(l.minutes).toBeGreaterThanOrEqual(5);
      const ex = findAnyTask(l.exampleTaskId);
      expect(ex, `пример ${l.exampleTaskId} для ${skillId}`).toBeDefined();
      expect(ex!.skill, `пример ${skillId} должен быть по этому навыку`).toBe(skillId);
    }
  });
});

describe('план репетитора', () => {
  it('без диагностики план не строится', () => {
    const plan = buildTutorPlan(createInitialState());
    expect(plan.basedOnDiagnostic).toBe(false);
    expect(plan.modules).toHaveLength(0);
  });

  it('при идеальной диагностике — план закрепления из C2, D2, F4', () => {
    const plan = buildTutorPlan(makeState());
    expect(plan.basedOnDiagnostic).toBe(true);
    expect(plan.modules.map((m) => m.skillId)).toEqual(['C2', 'D2', 'F4', 'F5', 'F6']);
    expect(plan.modules.every((m) => m.diagnosticLabel === 'закрепление')).toBe(true);
    expect(plan.current?.skillId).toBe('C2');
    expect(plan.currentAction).toBe('lesson');
  });

  it('слабые навыки становятся модулями; порядок — от слабых к сильным, C2 в приоритете', () => {
    const all = TASKS.map((t) => t.skill);
    const weak = all.filter((s) => !['B1', 'C1', 'C2'].includes(s));
    const state = makeState(weak, ['C2']); // B1 и C1 — пробелы (0), C2 — частично (0.5)
    const plan = buildTutorPlan(state);
    expect(plan.modules.map((m) => m.skillId)).toEqual(['B1', 'C1', 'C2', 'F5', 'F6']);
    expect(plan.modules[0].diagnosticLabel).toBe('пробел');
    expect(plan.modules[2].diagnosticLabel).toBe('частично');
    expect(plan.totalPractice).toBe(
      plan.modules.reduce((a, m) => a + m.practiceTasks.length, 0),
    );
  });

  it('модуль считается пройденным только после урока и всех задач практики', () => {
    const all = TASKS.map((t) => t.skill);
    const weak = all.filter((s) => s !== 'B1');
    let state = makeState(weak);
    let plan = buildTutorPlan(state);
    const mod = plan.modules[0];
    expect(mod.skillId).toBe('B1');
    expect(mod.practiceTasks.length).toBe(4);
    expect(moduleAction(mod)).toBe('lesson');
    expect(isModuleDone(state, 'B1', mod.practiceIds)).toBe(false);

    // отмечаем урок
    state = {
      ...state,
      tutor: { ...state.tutor, lessonDone: { ...state.tutor.lessonDone, B1: true } },
    };
    plan = buildTutorPlan(state);
    expect(moduleAction(plan.modules[0])).toBe('practice');
    expect(plan.currentAction).toBe('practice');

    // решаем первую задачу
    const [p1, p2, p3, p4] = plan.modules[0].practiceIds;
    state = {
      ...state,
      practice: {
        attempts: {
          ...state.practice.attempts,
          [p1]: { tries: 1, solved: true, hintsUsed: 0, updatedAt: 1 },
        },
      },
    };
    plan = buildTutorPlan(state);
    expect(plan.modules[0].solvedCount).toBe(1);
    expect(moduleAction(plan.modules[0])).toBe('practice');
    expect(plan.allDone).toBe(false);

    // решаем вторую — модуль ещё не пройден
    state = {
      ...state,
      practice: {
        attempts: {
          ...state.practice.attempts,
          [p2]: { tries: 1, solved: true, hintsUsed: 0, updatedAt: 2 },
        },
      },
    };
    plan = buildTutorPlan(state);
    expect(plan.modules[0].solvedCount).toBe(2);
    expect(isModuleDone(state, 'B1', plan.modules[0].practiceIds)).toBe(false);

    // решаем третью — модуль ещё не пройден
    state = {
      ...state,
      practice: {
        attempts: {
          ...state.practice.attempts,
          [p3]: { tries: 1, solved: true, hintsUsed: 0, updatedAt: 3 },
        },
      },
    };
    plan = buildTutorPlan(state);
    expect(plan.modules[0].solvedCount).toBe(3);
    expect(isModuleDone(state, 'B1', plan.modules[0].practiceIds)).toBe(false);

    // решаем четвёртую — модуль пройден
    state = {
      ...state,
      practice: {
        attempts: {
          ...state.practice.attempts,
          [p4]: { tries: 1, solved: true, hintsUsed: 0, updatedAt: 4 },
        },
      },
    };
    plan = buildTutorPlan(state);
    expect(isModuleDone(state, 'B1', plan.modules[0].practiceIds)).toBe(true);
    expect(plan.modules[0].status).toBe('done');
    expect(plan.doneCount).toBe(1);
    expect(plan.allDone).toBe(false);
    expect(plan.current?.skillId).toBe('F5');
  });
});
