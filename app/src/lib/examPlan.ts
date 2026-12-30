import { MOCKS } from '../data/mocks';
import { ORAL_TICKETS } from '../data/oral';
import { SKILLS } from '../data/skills';
import type { AppState } from '../data/types';
import { computeMastery } from './mastery';

export interface ExamWeek {
  index: number;
  dates: string;
  focus: string[];
  goal: string;
  milestone: string;
}

export interface ExamPlan {
  examDate: string;
  daysLeft: number;
  weeksLeft: number;
  masteryAvg: number;
  weeklyHours: string;
  weeks: ExamWeek[];
  planB: string[];
}

const DAY = 24 * 60 * 60 * 1000;

export function daysUntilExam(examDate: string | undefined, now: number = Date.now()): number {
  const date = examDate && /^\d{4}-\d{2}-\d{2}$/.test(examDate) ? examDate : '2026-04-08';
  const [y, m, d] = date.split('-').map(Number);
  const target = new Date(y, m - 1, d, 23, 59, 59).getTime();
  return Math.max(0, Math.ceil((target - now) / DAY));
}

function fmtRange(start: number, days: number): string {
  const a = new Date(start);
  const b = new Date(start + Math.max(0, days - 1) * DAY);
  const f = (x: Date) => x.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  return `${f(a)} — ${f(b)}`;
}

/** План подготовки до экзамена: обратный отсчёт, недели, вехи и «план Б». */
export function buildExamPlan(state: AppState, now: number = Date.now()): ExamPlan {
  const examDate = state.profile.examDate ?? '2026-04-08';
  const daysLeft = daysUntilExam(examDate, now);
  const mastery = computeMastery(state, now);
  const sorted = [...mastery.skills].sort((a, b) => a.mastery - b.mastery);
  const weakSkills = sorted.filter((s) => s.mastery < 80);
  const focusPool = (weakSkills.length > 0 ? weakSkills : sorted).map((s) => s.skillId);

  const weeksLeft = Math.max(1, Math.min(16, Math.ceil(daysLeft / 7)));
  const weeks: ExamWeek[] = [];
  const startOfWeek = new Date(now);
  startOfWeek.setHours(0, 0, 0, 0);
  for (let i = 0; i < weeksLeft; i++) {
    const start = startOfWeek.getTime() + i * 7 * DAY;
    const days = Math.min(7, Math.max(1, Math.ceil((daysLeft - i * 7) / 1)));
    const focus: string[] = [];
    for (let k = 0; k < 2; k++) {
      const id = focusPool[(i * 2 + k) % Math.max(1, focusPool.length)];
      const title = SKILLS[id]?.title ?? id;
      if (!focus.includes(title)) focus.push(title);
    }
    const isLast = i === weeksLeft - 1;
    const mock = MOCKS[i % MOCKS.length];
    const oral = ORAL_TICKETS[i % ORAL_TICKETS.length];
    let goal: string;
    let milestone: string;
    if (isLast) {
      goal = 'Генеральная репетиция: пробник с таймером + устный билет, разбор ошибок, повторение формул.';
      milestone = 'Пробник и устный экзамен на ≥ 70–75%';
    } else if (i % 2 === 0) {
      goal = `Темы недели: ${focus.join(', ')}. Модули репетитора + аналоги, повторение по интервалам.`;
      milestone = `Пробник: «${mock.title}»`;
    } else {
      goal = `Закрепление: ${focus.join(', ')}. Разбор журнала ошибок и карточки теории.`;
      milestone = `Устный билет: «${oral.title}»`;
    }
    weeks.push({
      index: i + 1,
      dates: fmtRange(start, Math.min(7, days)),
      focus,
      goal,
      milestone,
    });
  }

  const weeklyHours =
    daysLeft > 60
      ? '4 занятия в неделю по 45–60 минут'
      : daysLeft > 30
        ? '5 занятий в неделю по 45–60 минут'
        : daysLeft > 14
          ? '6 занятий в неделю по 45–60 минут'
          : 'каждый день по 40–60 минут + пробник раз в 3 дня';

  const planB: string[] = [];
  if (daysLeft <= 14) {
    planB.push('До экзамена меньше двух недель: только повторение, пробники и устные билеты — новые темы не начинаем.');
  }
  if (daysLeft <= 30) {
    planB.push('План Б на плотный день: 15 минут — повторение и теория, 20 минут — один пробник/билет, 10 минут — журнал ошибок.');
  }
  if (state.activity.streak === 0 && state.activity.lastDate) {
    planB.push('Была пауза в занятиях: начни с 20 минут сегодня (5 повторений + 1 задача), не пытайся наверстать всё сразу.');
  }
  planB.push('Пропустил день — не сдвигай экзамен: просто выполни шаг «Сегодня» и вернись к недельному плану.');
  planB.push('Если тема не даётся дольше недели — разбери её с наставником по шагам и попроси AI-диалог о наводящих вопросах.');

  return {
    examDate,
    daysLeft,
    weeksLeft,
    masteryAvg: mastery.average,
    weeklyHours,
    weeks,
    planB,
  };
}
