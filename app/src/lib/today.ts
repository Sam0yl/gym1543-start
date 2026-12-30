import { ANALOG_TASKS } from '../data/analogs';
import type { AppState } from '../data/types';
import { currentStreak } from './activity';
import { activeJournalEntries } from './journal';
import { computeMastery } from './mastery';
import { dueReviewItems, formatReviewDue, upcomingReviewItems } from './review';
import { buildTutorPlan, findAnyTask } from './tutor';

export type TodayAction =
  | { type: 'diagnostic' }
  | { type: 'review'; ids: string[] }
  | { type: 'module-lesson'; skillId: string }
  | { type: 'module-practice'; skillId: string }
  | { type: 'task'; taskId: string }
  | { type: 'journal' }
  | { type: 'mock' }
  | { type: 'oral' };

export type TodayStepKind = 'exam' | 'review' | 'learn' | 'extra' | 'errors';

export interface TodayStep {
  id: string;
  kind: TodayStepKind;
  title: string;
  detail: string;
  done: boolean;
  action: TodayAction | null;
  button: string;
}

export interface TodayPlan {
  steps: TodayStep[];
  doneCount: number;
  total: number;
  streak: number;
  dueReviews: number;
  activeErrors: number;
  masteryAverage: number;
}

export function buildTodayPlan(
  state: AppState,
  now: number = Date.now(),
): TodayPlan {
  const streak = currentStreak(state.activity, now);
  const mastery = computeMastery(state, now);

  if (!state.diagnostic.completed) {
    const started = Boolean(state.diagnostic.startedAt);
    const steps: TodayStep[] = [
      {
        id: 'diagnostic',
        kind: 'exam',
        title: started
          ? 'Продолжить входную диагностику'
          : 'Пройти входную диагностику',
        detail:
          '17 реальных задач: 13 по математике и 4 по физике. Без подсказок и оценок — с подробным разбором и персональным планом.',
        done: false,
        action: { type: 'diagnostic' },
        button: started ? 'Продолжить' : 'Начать диагностику',
      },
    ];
    return {
      steps,
      doneCount: 0,
      total: 1,
      streak,
      dueReviews: 0,
      activeErrors: 0,
      masteryAverage: mastery.average,
    };
  }

  const steps: TodayStep[] = [];
  const due = dueReviewItems(state.review.items, now);
  const upcoming = upcomingReviewItems(state.review.items, now);

  // 1. Повторение
  if (due.length > 0) {
    const names = due
      .slice(0, 2)
      .map((i) => findAnyTask(i.taskId)?.title ?? i.taskId)
      .join(', ');
    steps.push({
      id: 'review',
      kind: 'review',
      title: `Повторение: ${due.length} ${plural(due.length, 'задача', 'задачи', 'задач')} на сегодня`,
      detail: `${names}${due.length > 2 ? ' и ещё ' + (due.length - 2) : ''}. Интервалы 1–3–7–14–30 дней — не дай забыть уже решённое.`,
      done: false,
      action: { type: 'review', ids: due.map((i) => i.taskId) },
      button: `Повторить (${due.length})`,
    });
  } else {
    const nextNote = upcoming.length
      ? `Следующие повторения: ${formatReviewDue(upcoming[0].dueAt, now)}.`
      : 'Очередь пока пуста — задачи появятся после практики в тренажёре.';
    steps.push({
      id: 'review',
      kind: 'review',
      title: 'Повторение выполнено',
      detail: nextNote,
      done: true,
      action: null,
      button: '',
    });
  }

  // 2. Основной шаг режима репетитора
  const tutor = buildTutorPlan(state);
  if (tutor.current && !tutor.allDone) {
    const m = tutor.current;
    if (tutor.currentAction === 'practice') {
      const left = m.practiceTasks.length - m.solvedCount;
      steps.push({
        id: 'learn',
        kind: 'learn',
        title: `Модуль ${m.index}: практика «${m.lesson.title}»`,
        detail: `Урок уже изучен. Осталось ${left} ${plural(left, 'задача', 'задачи', 'задач')} практики — и модуль пройден.`,
        done: false,
        action: { type: 'module-practice', skillId: m.skillId },
        button: 'Решать задачи',
      });
    } else {
      steps.push({
        id: 'learn',
        kind: 'learn',
        title: `Модуль ${m.index}: урок «${m.lesson.title}»`,
        detail: `≈ ${m.lesson.minutes} минут: теория, алгоритм и разобранный пример из экзамена. Затем — ${m.practiceTasks.length} ${plural(m.practiceTasks.length, 'задача', 'задачи', 'задач')} практики.`,
        done: false,
        action: { type: 'module-lesson', skillId: m.skillId },
        button: 'Открыть урок',
      });
    }
  } else {
    steps.push({
      id: 'learn',
      kind: 'learn',
      title: 'План репетитора пройден',
      detail: `${tutor.total} ${plural(tutor.total, 'модуль', 'модуля', 'модулей')} позади. Закрепляй результат пробниками и устными билетами или повтори любой модуль.`,
      done: true,
      action: null,
      button: '',
    });
  }

  // 3. Одна задача для закрепления — из самого слабого навыка с нерешённым аналогом
  const ordered = mastery.skills
    .map((s, i) => ({ s, i }))
    .filter((x) => x.s.practice.solved < x.s.practice.total)
    .sort((a, b) => a.s.mastery - b.s.mastery || a.i - b.i)
    .map((x) => x.s);
  let suggested: { taskId: string; title: string; skillTitle: string } | null = null;
  for (const s of ordered) {
    const t = ANALOG_TASKS.find(
      (x) => x.skill === s.skillId && !state.practice.attempts[x.id]?.solved,
    );
    if (t) {
      suggested = {
        taskId: t.id,
        title: t.title ?? t.source,
        skillTitle: s.title,
      };
      break;
    }
  }
  if (suggested) {
    steps.push({
      id: 'extra',
      kind: 'extra',
      title: 'Одна задача для закрепления',
      detail: `${suggested.skillTitle} · «${suggested.title}». Сначала попробуй сам(а), подсказки — по одной.`,
      done: false,
      action: { type: 'task', taskId: suggested.taskId },
      button: 'Решить задачу',
    });
  } else {
    steps.push({
      id: 'extra',
      kind: 'extra',
      title: 'Все задачи тренажёра решены',
      detail: 'Можно повторить устный вопрос модуля или перейти к пробнику.',
      done: true,
      action: null,
      button: '',
    });
  }

  // 4. Журнал ошибок
  const errors = activeJournalEntries(state.journal.entries);
  if (errors.length > 0) {
    steps.push({
      id: 'errors',
      kind: 'errors',
      title: `Журнал ошибок: ${errors.length} ${plural(errors.length, 'запись', 'записи', 'записей')} в работе`,
      detail: 'Отметь причину ошибки и разбери её: перечитай разбор или реши задачу заново.',
      done: false,
      action: { type: 'journal' },
      button: 'Разобрать ошибки',
    });
  } else {
    steps.push({
      id: 'errors',
      kind: 'errors',
      title: 'Активных ошибок нет',
      detail: 'Журнал пуст — так держать! Новые ошибки будут появляться здесь автоматически.',
      done: true,
      action: null,
      button: '',
    });
  }

  // 5. Пробник и устный экзамен (недельный горизонт)
  const mockDone = Object.values(state.mocks.attempts).some(
    (a) => a.phase === 'done',
  );
  const oralPassed = state.oral.history.some((a) => a.passed);
  if (!mockDone) {
    steps.push({
      id: 'exam',
      kind: 'exam',
      title: 'Пробник с таймером',
      detail:
        'Недельная цель: 8 задач за 120 минут, без подсказок. После — разбор и журнал ошибок.',
      done: false,
      action: { type: 'mock' },
      button: 'Начать пробник',
    });
  } else if (!oralPassed) {
    steps.push({
      id: 'exam',
      kind: 'exam',
      title: 'Устный экзамен с записью',
      detail:
        'Недельная цель: билет из 2 задач, 40 минут на подготовку, рассказ вслух и вопросы комиссии.',
      done: false,
      action: { type: 'oral' },
      button: 'Сдать билет',
    });
  } else {
    steps.push({
      id: 'exam',
      kind: 'exam',
      title: 'Пробник и устный экзамен сданы',
      detail:
        'Отлично! Можно пересдать для уверенности или разобрать ошибки в журнале.',
      done: true,
      action: null,
      button: '',
    });
  }

  return {
    steps,
    doneCount: steps.filter((s) => s.done).length,
    total: steps.length,
    streak,
    dueReviews: due.length,
    activeErrors: errors.length,
    masteryAverage: mastery.average,
  };
}

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
