import { MATH_COUNT, TASKS } from '../data/tasks';
import { BLOCKS, BLOCK_ORDER, SKILLS } from '../data/skills';
import type {
  Answer,
  BlockId,
  DiagnosticState,
  SelfScore,
  Task,
} from '../data/types';
import { checkNumeric } from './numeric';

export type TaskStatus = 'correct' | 'partial' | 'wrong' | 'skipped';

export type Level = 'high' | 'medium' | 'low';

export type SkillStatus = 'mastered' | 'partial' | 'gap';

export interface SkillResult {
  id: string;
  title: string;
  block: BlockId;
  score: number;
  max: number;
  ratio: number;
  status: SkillStatus;
  lesson: { title: string; what: string };
  taskIds: string[];
  taskSources: string[];
}

export interface BlockResult {
  id: BlockId;
  title: string;
  short: string;
  score: number;
  max: number;
  pct: number;
  level: Level;
}

export interface TrackResult {
  id: 'math' | 'physchem';
  title: string;
  score: number;
  level: Level;
  levelLabel: string;
  verdict: string;
  focus: SkillResult[];
  focusNote: string;
}

export interface DiagnosticResult {
  totalScore: number;
  totalMax: number;
  pct: number;
  timeSpentSec: number;
  finishedAt: number | null;
  blocks: BlockResult[];
  skills: SkillResult[];
  weak: SkillResult[];
  topLessons: SkillResult[];
  counts: {
    correct: number;
    partial: number;
    wrong: number;
    skipped: number;
    errors: number;
  };
  mathScore: number;
  mathMax: number;
  physicsScore: number;
  physicsMax: number;
  proofScore: number;
  tracks: {
    math: TrackResult;
    physchem: TrackResult;
  };
}

export function isAutoCorrect(task: Task, ans: Answer | undefined): boolean {
  if (!ans || ans.skipped) return false;
  if (task.kind === 'numeric') {
    if (task.numeric === undefined || ans.raw === undefined) return false;
    return checkNumeric(ans.raw, task.numeric.value, task.numeric.tolerance);
  }
  if (task.kind === 'choice') {
    return ans.choice === task.correctIndex;
  }
  return false;
}

export function hasOpenContent(ans: Answer | undefined): boolean {
  if (!ans) return false;
  return Boolean(ans.raw?.trim() || ans.hasPhoto);
}

export function taskScore(
  task: Task,
  ans: Answer | undefined,
  selfChecks: Record<string, SelfScore>,
): number {
  if (task.kind === 'open') {
    // Развёрнутый ответ оценивается по самопроверке (см. экран «Самопроверка»)
    return selfChecks[task.id] ?? 0;
  }
  return isAutoCorrect(task, ans) ? 1 : 0;
}

export function taskStatus(
  task: Task,
  ans: Answer | undefined,
  selfChecks: Record<string, SelfScore>,
): TaskStatus {
  if (task.kind === 'open') {
    const s = selfChecks[task.id];
    if (s === 1) return 'correct';
    if (s === 0.5) return 'partial';
    if (s === 0) {
      return !ans || ans.skipped || !hasOpenContent(ans) ? 'skipped' : 'wrong';
    }
    return !ans || ans.skipped || !hasOpenContent(ans) ? 'skipped' : 'wrong';
  }
  if (!ans || ans.skipped) return 'skipped';
  return isAutoCorrect(task, ans) ? 'correct' : 'wrong';
}

export function taskMaxScore(_task: Task): number {
  return 1;
}

export function levelFromPct(pct: number): Level {
  if (pct >= 75) return 'high';
  if (pct >= 50) return 'medium';
  return 'low';
}

export function levelLabel(level: Level): string {
  if (level === 'high') return 'уверенно';
  if (level === 'medium') return 'есть база';
  return 'нужно подтянуть';
}

const EMPTY_DIAG: DiagnosticState = {
  startedAt: null,
  finishedAt: null,
  currentIndex: 0,
  answers: {},
  selfChecks: {},
  timeSpentSec: 0,
  completed: false,
};

export function computeResult(diag: DiagnosticState = EMPTY_DIAG): DiagnosticResult {
  const answers = diag.answers;
  const checks = diag.selfChecks;

  const totalMax = TASKS.length;
  const totalScore = TASKS.reduce(
    (acc, t) => acc + taskScore(t, answers[t.id], checks),
    0,
  );

  const counts = { correct: 0, partial: 0, wrong: 0, skipped: 0, errors: 0 };
  for (const t of TASKS) {
    const st = taskStatus(t, answers[t.id], checks);
    if (st === 'correct') counts.correct += 1;
    else if (st === 'partial') counts.partial += 1;
    else if (st === 'wrong') counts.wrong += 1;
    else counts.skipped += 1;
  }
  counts.errors = totalMax - counts.correct;

  // Навыки
  const skillIds = Array.from(new Set(TASKS.map((t) => t.skill)));
  const skills: SkillResult[] = skillIds
    .map((id) => {
      const meta = SKILLS[id];
      const tasks = TASKS.filter((t) => t.skill === id);
      const score = tasks.reduce(
        (acc, t) => acc + taskScore(t, answers[t.id], checks),
        0,
      );
      const max = tasks.length;
      const ratio = max ? score / max : 0;
      const status: SkillStatus =
        score >= max ? 'mastered' : score > 0 ? 'partial' : 'gap';
      return {
        id,
        title: meta?.title ?? id,
        block: meta?.block ?? 'algebra',
        score,
        max,
        ratio,
        status,
        lesson: meta?.lesson ?? { title: 'Урок', what: '' },
        taskIds: tasks.map((t) => t.id),
        taskSources: tasks.map((t) => t.source),
      };
    })
    .sort((a, b) => (SKILLS[a.id]?.priority ?? 99) - (SKILLS[b.id]?.priority ?? 99));

  // Блоки
  const blocks: BlockResult[] = BLOCK_ORDER.map((block) => {
    const tasks = TASKS.filter((t) => t.block === block);
    const score = tasks.reduce(
      (acc, t) => acc + taskScore(t, answers[t.id], checks),
      0,
    );
    const max = tasks.length;
    const pct = max ? (score / max) * 100 : 0;
    return {
      id: block,
      title: BLOCKS[block].title,
      short: BLOCKS[block].short,
      score,
      max,
      pct,
      level: levelFromPct(pct),
    };
  });

  const mathTasks = TASKS.filter((t) => t.subject === 'math');
  const physicsTasks = TASKS.filter((t) => t.subject === 'physics');
  const mathScore = mathTasks.reduce(
    (acc, t) => acc + taskScore(t, answers[t.id], checks),
    0,
  );
  const physicsScore = physicsTasks.reduce(
    (acc, t) => acc + taskScore(t, answers[t.id], checks),
    0,
  );
  const mathMax = mathTasks.length;
  const physicsMax = physicsTasks.length;
  const proofScore = checks['m11'] ?? 0;

  // «Письменное ядро» математики — всё, кроме устного доказательства m11
  const coreSkills = skills.filter((s) => s.id !== 'C2');
  const coreScore = coreSkills.reduce((a, s) => a + s.score, 0);
  const coreMax = coreSkills.reduce((a, s) => a + s.max, 0);
  const corePct = coreMax ? (coreScore / coreMax) * 100 : 0;
  const physicsPct = physicsMax ? (physicsScore / physicsMax) * 100 : 0;
  const proofPct = proofScore * 100;

  const weak = skills
    .filter((s) => s.status !== 'mastered')
    .slice()
    .sort((a, b) => a.ratio - b.ratio || priorityOf(a.id) - priorityOf(b.id));

  const topLessons = weak.slice(0, 5);

  // ── Трек «Математический» ────────────────────────────────────────────────
  const mathReadiness = Math.round(
    0.5 * corePct + 0.2 * proofPct + 0.3 * physicsPct,
  );
  const mathLevel = levelFromPct(mathReadiness);
  const mathFocus = weak
    .filter(
      (s) =>
        s.block !== 'physics' ||
        (physicsPct < 75 && ['F2', 'F3', 'F4'].includes(s.id)),
    )
    .slice()
    .sort((a, b) => {
      const ba = a.id === 'C2' ? -0.3 : 0;
      const bb = b.id === 'C2' ? -0.3 : 0;
      return a.ratio + ba - (b.ratio + bb) || priorityOf(a.id) - priorityOf(b.id);
    })
    .slice(0, 3);

  const mathVerdict =
    mathLevel === 'high'
      ? 'Уверенный старт для математического класса: письменная база хорошая. Дальше — доказательства, устная защита и пробники с таймером.'
      : mathLevel === 'medium'
        ? 'Шансы хорошие, но для маткласса нужно системно подтянуть темы ниже и обязательно тренировать устные доказательства: там отсеивается больше всего ребят.'
        : 'Пока базы для маткласса не хватает — начинаем с алгебры и текстовых задач, геометрию и доказательства подключаем параллельно. Времени до экзамена достаточно.';

  // ── Трек «Физико-химический» ─────────────────────────────────────────────
  const physchemReadiness = Math.round(0.55 * physicsPct + 0.45 * corePct);
  const physchemLevel = levelFromPct(physchemReadiness);
  const physchemFocus = weak
    .slice()
    .sort((a, b) => {
      const pa = a.block === 'physics' ? -0.3 : 0;
      const pb = b.block === 'physics' ? -0.3 : 0;
      return a.ratio + pa - (b.ratio + pb) || priorityOf(a.id) - priorityOf(b.id);
    })
    .slice(0, 3);

  const physchemVerdict =
    physchemLevel === 'high'
      ? 'Хорошая база для физико-химического класса: и физика, и математика на уровне. Не забывай про устную физику — там нужно объяснять решение словами.'
      : physchemLevel === 'medium'
        ? 'Для физ-хима реалистично: подтяни физику (там письменный и устный экзамен) и слабые темы математики — и можно уверенно идти вперёд.'
        : 'Для физ-хима потребуется серьёзная работа с физикой и математикой с основ. Это выполнимо, если заниматься регулярно и не бросать физику.';

  const mathFocusNote =
    mathFocus.length === 0
      ? 'Явных пробелов нет: закрепляй результат пробниками и устной защитой.'
      : physicsPct < 75
        ? 'Обрати внимание: письменная физика тоже входит в экзамен математического класса.'
        : 'Фокус — на темах ниже и на устной защите.';

  const physchemFocusNote =
    physchemFocus.length === 0
      ? 'Явных пробелов нет: закрепляй результат пробниками и устным объяснением физики.'
      : 'В физ-химе физика сдаётся письменно и устно, а математика — письменно.';

  const tracks: DiagnosticResult['tracks'] = {
    math: {
      id: 'math',
      title: 'Математический класс',
      score: mathReadiness,
      level: mathLevel,
      levelLabel: levelLabel(mathLevel),
      verdict: mathVerdict,
      focus: mathFocus,
      focusNote: mathFocusNote,
    },
    physchem: {
      id: 'physchem',
      title: 'Физико-химический класс',
      score: physchemReadiness,
      level: physchemLevel,
      levelLabel: levelLabel(physchemLevel),
      verdict: physchemVerdict,
      focus: physchemFocus,
      focusNote: physchemFocusNote,
    },
  };

  return {
    totalScore,
    totalMax,
    pct: totalMax ? (totalScore / totalMax) * 100 : 0,
    timeSpentSec: diag.timeSpentSec,
    finishedAt: diag.finishedAt,
    blocks,
    skills,
    weak,
    topLessons,
    counts,
    mathScore,
    mathMax,
    physicsScore,
    physicsMax,
    proofScore,
    tracks,
  };
}

function priorityOf(id: string): number {
  return SKILLS[id]?.priority ?? 99;
}

// ───────────────────────────── План на 2 недели ─────────────────────────────

export type PlanKind = 'lesson' | 'review' | 'checkpoint' | 'exam' | 'oral' | 'rest';

export interface PlanItem {
  kind: PlanKind;
  title: string;
  detail?: string;
  /** Навык, к которому относится пункт (для перехода в тренажёр аналогов) */
  skillId?: string;
}

export interface PlanWeek {
  title: string;
  subtitle: string;
  items: PlanItem[];
}

export interface Plan {
  weeks: PlanWeek[];
  note: string;
}

export const PLAN_KIND_LABEL: Record<PlanKind, string> = {
  lesson: 'Урок',
  review: 'Разбор ошибок',
  checkpoint: 'Мини-срез',
  exam: 'Пробник',
  oral: 'Устная защита',
  rest: 'Отдых',
};

function mistakeSources(answers: Record<string, Answer>, checks: Record<string, SelfScore>): string {
  const list = TASKS.filter(
    (t) => taskStatus(t, answers[t.id], checks) !== 'correct',
  ).map((t) => t.source);
  return list.length ? list.join('; ') : '';
}

export function buildPlan(
  res: DiagnosticResult,
  answers: Record<string, Answer>,
  checks: Record<string, SelfScore>,
): Plan {
  const mistakes = mistakeSources(answers, checks);
  const reviewItem: PlanItem = {
    kind: 'review',
    title: 'Повторить ошибки диагностики',
    detail: mistakes
      ? `Вернись к разбору задач: ${mistakes}. Реши их заново на бумаге, не подглядывая.`
      : 'Ошибок нет — повтори главные идеи из разбора и реши 2–3 похожие задачи.',
  };

  if (res.weak.length === 0) {
    return {
      weeks: [
        {
          title: 'Неделя 1',
          subtitle: 'Закрепляем результат пробниками',
          items: [
            {
              kind: 'exam',
              title: 'Пробник: вариант 2025 года',
              detail: '120 минут, письменно, без подсказок. Затем разбери каждую ошибку.',
            },
            {
              kind: 'review',
              title: 'Разбор ошибок пробника',
              detail: 'Классифицируй ошибки: не знал формулу · вычислительная · не понял условие · не довёл.',
            },
            {
              kind: 'oral',
              title: 'Устная защита: 2 задачи с доказательствами',
              detail: 'Расскажи решение вслух родителю или запиши на диктофон. Ответь на вопросы «почему?».',
            },
            {
              kind: 'lesson',
              title: 'Мини-урок: «Равенство треугольников в доказательствах»',
              detail: 'Даже при хорошем результате устная защита — самое слабое место. Тренируй формулировки.',
            },
          ],
        },
        {
          title: 'Неделя 2',
          subtitle: 'Второй пробник и устный экзамен',
          items: [
            {
              kind: 'exam',
              title: 'Пробник: вариант 2023 года',
              detail: 'Снова 120 минут. Сравни результат с первым пробником.',
            },
            {
              kind: 'review',
              title: 'Разбор ошибок и повторение',
              detail: 'Вернись к задачам, где были ошибки, через 2–3 дня после пробника.',
            },
            {
              kind: 'oral',
              title: 'Устный экзамен: 3 задачи у «комиссии»',
              detail: '40 минут на подготовку, затем защита с контрвопросами.',
            },
            {
              kind: 'checkpoint',
              title: 'Мини-срез по слабым навыкам',
              detail: 'Подбери 4–5 задач из вариантов прошлых лет по темам, где были сомнения.',
            },
          ],
        },
      ],
      note: 'Отличный старт: явных пробелов нет. Главная задача теперь — формат экзамена, скорость и устная защита.',
    };
  }

  const mods = res.weak.slice(0, 4);
  const mod = (i: number): PlanItem | null => {
    const m = mods[i];
    if (!m) return null;
    return {
      kind: 'lesson',
      title: `Урок «${m.lesson.title}»`,
      detail: `${m.title}: ${m.lesson.what}. После урока — 5–8 задач тренажёра. Диагностика: ${m.taskSources.join('; ')}.`,
      skillId: m.id,
    };
  };
  const oralItem: PlanItem = {
    kind: 'oral',
    title: 'Устная защита: задача с доказательством',
    detail: 'Расскажи решение вслух родителю или запиши на диктофон: что дано, что доказываем, каждый шаг — с обоснованием.',
  };
  const checkpoint = (items: PlanItem[]): PlanItem => {
    const lessonTitles = items
      .filter((i) => i.kind === 'lesson')
      .map((i) => i.title.replace(/^Урок «|»$/g, ''));
    return {
      kind: 'checkpoint',
      title: 'Мини-срез по темам недели',
      detail: lessonTitles.length
        ? `4–5 задач из вариантов прошлых лет по темам: ${lessonTitles.join('; ')}.`
        : '4–5 задач из вариантов прошлых лет по пройденным темам.',
    };
  };

  const wk1: PlanItem[] = [mod(0), mod(1)].filter(Boolean) as PlanItem[];
  wk1.push(reviewItem);
  wk1.push(checkpoint(wk1));

  const wk2: PlanItem[] = [mod(2), mod(3)].filter(Boolean) as PlanItem[];
  if (wk2.length < 2) wk2.push(oralItem);
  if (wk2.length < 2) {
    wk2.push({
      kind: 'lesson',
      title: 'Повторение и шпаргалки',
      detail: 'Перечитай конспекты уроков недели 1 и реши по одной похожей задаче на каждый навык.',
    });
  }
  wk2.push({
    kind: 'review',
    title: 'Вернуться к ошибкам недели',
    detail: 'Реши заново задачи, где были ошибки, и расскажи одну из них вслух.',
  });
  wk2.push(checkpoint(wk2));

  return {
    weeks: [
      {
        title: 'Неделя 1',
        subtitle: 'Закрываем главные пробелы',
        items: wk1,
      },
      {
        title: 'Неделя 2',
        subtitle: 'Второй блок тем и устная защита',
        items: wk2,
      },
    ],
    note: 'Занимайся 4 раза в неделю по 45–60 минут: 10 минут — повторение, 20–25 минут — урок, 15–20 минут — тренажёр, 5 минут — устная задача. В субботу — мини-срез, в воскресенье — отдых.',
  };
}

/** Сколько задач в математической части (для экрана «перерыв») */
export const MATH_TASKS_COUNT = MATH_COUNT;
