import { ANALOG_TASKS } from '../data/analogs';
import { getLesson } from '../data/lessons';
import { MOCK_TASKS } from '../data/mocks';
import type { Lesson } from '../data/lessons';
import { PHYSICS_TASKS } from '../data/physics';
import { SKILLS } from '../data/skills';
import { TASKS } from '../data/tasks';
import type { AppState, BlockId, Task } from '../data/types';
import type { SkillResult } from './score';
import { computeResult } from './score';

export interface TutorModule {
  skillId: string;
  /** Номер модуля в плане, с 1 */
  index: number;
  skillTitle: string;
  block: BlockId;
  lesson: Lesson;
  /** Задача-эталон для разобранного примера */
  exampleTask: Task;
  practiceIds: string[];
  practiceTasks: Task[];
  /** «пробел» / «частично» / «закрепление» */
  diagnosticLabel: string;
  diagnosticNote: string;
  status: 'done' | 'current' | 'todo';
  lessonDone: boolean;
  oralDone: boolean;
  solvedCount: number;
  practiceDone: boolean;
}

export type ModuleAction = 'lesson' | 'practice' | 'done';

export interface TutorPlan {
  modules: TutorModule[];
  current: TutorModule | null;
  doneCount: number;
  total: number;
  totalPractice: number;
  solvedPractice: number;
  estimatedMinutes: number;
  basedOnDiagnostic: boolean;
  /** Короткое пояснение, как построен план */
  summary: string;
  /** Следующее действие в текущем модуле */
  currentAction: ModuleAction | null;
  allDone: boolean;
}

export function findAnyTask(id: string): Task | undefined {
  return (
    TASKS.find((t) => t.id === id) ??
    ANALOG_TASKS.find((t) => t.id === id) ??
    MOCK_TASKS[id] ??
    PHYSICS_TASKS[id]
  );
}

export function practiceIdsBySkill(): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const t of ANALOG_TASKS) {
    const arr = map.get(t.skill) ?? [];
    arr.push(t.id);
    map.set(t.skill, arr);
  }
  return map;
}

export function isModuleDone(
  state: AppState,
  skillId: string,
  practiceIds: string[],
): boolean {
  if (!state.tutor.lessonDone[skillId]) return false;
  return practiceIds.every((id) => Boolean(state.practice.attempts[id]?.solved));
}

export function moduleAction(m: TutorModule): ModuleAction {
  if (!m.lessonDone) return 'lesson';
  if (m.solvedCount < m.practiceTasks.length) return 'practice';
  return 'done';
}

const MAINTENANCE_SKILLS = ['C2', 'D2', 'F4'];

export function buildTutorPlan(state: AppState): TutorPlan {
  const diag = state.diagnostic;
  const completed = Boolean(diag.completed);
  const result = computeResult(diag);
  const practiceMap = practiceIdsBySkill();

  const makeModule = (
    skillId: string,
    index: number,
    opts: {
      diagnosticLabel: string;
      diagnosticNote: string;
      skillTitle?: string;
      block?: BlockId;
    },
  ): TutorModule | null => {
    const lesson = getLesson(skillId);
    const meta = SKILLS[skillId];
    const practiceIds = practiceMap.get(skillId) ?? [];
    if (!lesson || practiceIds.length === 0) return null;
    const exampleTask = findAnyTask(lesson.exampleTaskId);
    if (!exampleTask) return null;
    const practiceTasks = practiceIds
      .map((id) => findAnyTask(id))
      .filter((t): t is Task => Boolean(t));
    const lessonDone = Boolean(state.tutor.lessonDone[skillId]);
    const oralDone = Boolean(state.tutor.oralDone[skillId]);
    const solvedCount = practiceIds.filter((id) =>
      Boolean(state.practice.attempts[id]?.solved),
    ).length;
    const practiceDone = solvedCount >= practiceTasks.length;
    return {
      skillId,
      index,
      skillTitle: meta?.title ?? skillId,
      block: meta?.block ?? 'algebra',
      lesson,
      exampleTask,
      practiceIds,
      practiceTasks,
      diagnosticLabel: opts.diagnosticLabel,
      diagnosticNote: opts.diagnosticNote,
      status: 'todo',
      lessonDone,
      oralDone,
      solvedCount,
      practiceDone,
    };
  };

  if (!completed) {
    return {
      modules: [],
      current: null,
      doneCount: 0,
      total: 0,
      totalPractice: 0,
      solvedPractice: 0,
      estimatedMinutes: 0,
      basedOnDiagnostic: false,
      summary: '',
      currentAction: null,
      allDone: false,
    };
  }

  let modules: TutorModule[] = [];

  const weak: SkillResult[] = result.weak
    .slice()
    .sort((a, b) => {
      // Устное доказательство (C2) важно для маткласса — поднимаем его чуть выше при прочих равных
      const ba = a.id === 'C2' ? -0.25 : 0;
      const bb = b.id === 'C2' ? -0.25 : 0;
      const ra = a.ratio + ba;
      const rb = b.ratio + bb;
      if (Math.abs(ra - rb) > 1e-9) return ra - rb;
      return (SKILLS[a.id]?.priority ?? 99) - (SKILLS[b.id]?.priority ?? 99);
    });

  for (const s of weak) {
    const m = makeModule(s.id, modules.length + 1, {
      diagnosticLabel: s.status === 'gap' ? 'пробел' : 'частично',
      diagnosticNote: `Диагностика: ${fmt(s.score)} из ${s.max} · ${s.taskSources.join(', ')}`,
    });
    if (m) modules.push(m);
  }

  let summary = '';
  if (weak.length === 0) {
    // Пробелов нет — план закрепления: устная защита и олимпиадные приёмы
    for (const sid of MAINTENANCE_SKILLS) {
      const meta = SKILLS[sid];
      const m = makeModule(sid, modules.length + 1, {
        diagnosticLabel: 'закрепление',
        diagnosticNote: 'Диагностика без ошибок — закрепляем устную защиту и олимпиадные приёмы',
        skillTitle: meta?.title,
        block: meta?.block,
      });
      if (m) modules.push(m);
    }
    summary =
      'Диагностика без ошибок — план закрепления: устная защита, оценка и перебор, задачи на плотность и плавание.';
  } else {
    const gaps = weak.filter((s) => s.status === 'gap').length;
    const partial = weak.length - gaps;
    summary = `По диагностике требуют работы ${weak.length} ${plural(weak.length, 'навык', 'навыка', 'навыков')}: ${gaps} ${plural(gaps, 'пробел', 'пробела', 'пробелов')} и ${partial} ${plural(partial, 'тема', 'темы', 'тем')} с частичным результатом. Порядок — от самых слабых тем к сильным; устное доказательство (C2) — в приоритете для математического класса.`;
  }

  // Дополнительные темы физики 7 класса (F5 — работа/мощность/энергия, F6 — теплота),
  // которых нет в диагностике: добавляем в план, чтобы они не оставались «за бортом».
  const physicsExtra = ['F5', 'F6'];
  for (const sid of physicsExtra) {
    if (modules.some((m) => m.skillId === sid)) continue;
    const meta = SKILLS[sid];
    const m = makeModule(sid, modules.length + 1, {
      diagnosticLabel: weak.length === 0 ? 'закрепление' : state.profile.track === 'math' ? 'физика' : 'физ-хим',
      diagnosticNote:
        weak.length === 0
          ? 'Дополнительные темы физики: работа, мощность, энергия и тепловые явления'
          : 'Дополнительно для физики: работа, мощность, энергия и тепловые явления (в диагностике этих тем нет)',
      skillTitle: meta?.title,
      block: meta?.block,
    });
    if (m) modules.push(m);
  }

  // Статусы: первый незавершённый модуль — current
  const firstUndone = modules.findIndex(
    (m) => !isModuleDone(state, m.skillId, m.practiceIds),
  );
  modules = modules.map((m, i) => ({
    ...m,
    status: i < (firstUndone === -1 ? modules.length : firstUndone)
      ? 'done'
      : i === firstUndone
        ? 'current'
        : 'todo',
  }));

  // «Готовность» модуля пересчитываем после присвоения статусов
  const current = modules.find((m) => m.status === 'current') ?? null;
  const doneCount = modules.filter((m) => m.status === 'done').length;
  const totalPractice = modules.reduce((a, m) => a + m.practiceTasks.length, 0);
  const solvedPractice = modules.reduce((a, m) => a + m.solvedCount, 0);
  const estimatedMinutes = modules.reduce(
    (a, m) => a + m.lesson.minutes + m.practiceTasks.length * 8 + 8,
    0,
  );

  return {
    modules,
    current,
    doneCount,
    total: modules.length,
    totalPractice,
    solvedPractice,
    estimatedMinutes,
    basedOnDiagnostic: true,
    summary,
    currentAction: current ? moduleAction(current) : null,
    allDone: modules.length > 0 && doneCount === modules.length,
  };
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
