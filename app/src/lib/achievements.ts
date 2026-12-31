import { ANALOG_TASKS } from '../data/analogs';
import { MOCKS } from '../data/mocks';
import type { AppState } from '../data/types';
import { dayKey } from './activity';
import { resolvedJournalEntries } from './journal';
import { computeMastery } from './mastery';
import { getMockTasks, scoreMock } from './mock';

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  progress: string;
}

function mockPassed(state: AppState, threshold: number): boolean {
  return MOCKS.some((m) => {
    const a = state.mocks.attempts[m.id];
    if (!a || a.phase !== 'done') return false;
    const tasks = getMockTasks(m);
    if (tasks.length === 0) return false;
    return scoreMock(m, a).pct >= threshold;
  });
}

export function readRussianDictations(): { count: number; best: number } {
  try {
    const raw = localStorage.getItem('gym1543-start:russian');
    if (!raw) return { count: 0, best: 0 };
    const obj = JSON.parse(raw) as { dictations?: Record<string, { accuracy?: number }> };
    const list = Object.values(obj.dictations ?? {});
    return {
      count: list.length,
      best: list.reduce((m, d) => Math.max(m, typeof d.accuracy === 'number' ? d.accuracy : 0), 0),
    };
  } catch {
    return { count: 0, best: 0 };
  }
}

export function readTheoryMastered(): number {
  try {
    const raw = localStorage.getItem('gym1543-start:theory');
    if (!raw) return 0;
    const obj = JSON.parse(raw) as Record<string, { mastered?: boolean }>;
    return Object.values(obj).filter((v) => v && v.mastered).length;
  } catch {
    return 0;
  }
}

export function computeAchievements(state: AppState, now: number = Date.now()): Achievement[] {
  const solvedAnalogs = ANALOG_TASKS.filter((t) => state.practice.attempts[t.id]?.solved).length;
  const resolved = resolvedJournalEntries(state.journal.entries).length;
  const mastery = computeMastery(state, now).average;
  const mocksDone = Object.values(state.mocks.attempts).filter((a) => a.phase === 'done').length;
  const oralPassed = state.oral.history.filter((o) => o.passed).length;
  const lessonsDone = Object.values(state.tutor.lessonDone).filter(Boolean).length;
  const theoryMastered = readTheoryMastered();
  const dictations = readRussianDictations();
  const today = dayKey(now);
  const todaySolved = Object.values(state.practice.attempts).filter(
    (a) => a.solved && dayKey(a.updatedAt) === today,
  ).length;

  const defs: Omit<Achievement, 'unlocked'>[] = [
    { id: 'diag', title: 'Диагностика пройдена', description: 'Первый честный срез готов', icon: '🎯', progress: state.diagnostic.completed ? '1/1' : '0/1' },
    { id: 'first', title: 'Первый шаг', description: 'Решена первая задача тренажёра', icon: '🌱', progress: `${Math.min(solvedAnalogs, 1)}/1` },
    { id: 'ten', title: 'Десятка', description: '10 решённых похожих задач', icon: '🔟', progress: `${Math.min(solvedAnalogs, 10)}/10` },
    { id: 'thirty', title: 'Тридцать задач', description: '30 решённых похожих задач', icon: '💪', progress: `${Math.min(solvedAnalogs, 30)}/30` },
    { id: 'streak3', title: 'Три дня подряд', description: 'Серия занятий 3 дня', icon: '🔥', progress: `${Math.min(state.activity.bestStreak, 3)}/3` },
    { id: 'streak7', title: 'Неделя без пропусков', description: 'Серия занятий 7 дней', icon: '🏆', progress: `${Math.min(state.activity.bestStreak, 7)}/7` },
    { id: 'mock', title: 'Первый пробник', description: 'Завершён пробник с таймером', icon: '⏱️', progress: `${Math.min(mocksDone, 1)}/1` },
    { id: 'mock70', title: 'Пробник на 70%+', description: 'Уверенный результат пробника', icon: '🚀', progress: mockPassed(state, 70) ? '1/1' : '0/1' },
    { id: 'oral', title: 'Устный экзамен сдан', description: 'Билет рассказан на 75%+', icon: '🎤', progress: `${Math.min(oralPassed, 1)}/1` },
    { id: 'errors5', title: 'Работа над ошибками', description: 'Разобрано 5 ошибок', icon: '🧩', progress: `${Math.min(resolved, 5)}/5` },
    { id: 'lesson', title: 'Первый урок', description: 'Изучен урок в «Моём плане»', icon: '📘', progress: `${Math.min(lessonsDone, 1)}/1` },
    { id: 'master50', title: 'Половина пути', description: 'Освоено тем на 50%', icon: '📈', progress: `${Math.min(mastery, 50)}/50` },
    { id: 'master80', title: 'Готовность 80%', description: 'Освоено тем на 80%', icon: '🥇', progress: `${Math.min(mastery, 80)}/80` },
    { id: 'theory10', title: 'Теория на 10', description: '10 карточек теории усвоено', icon: '🧠', progress: `${Math.min(theoryMastered, 10)}/10` },
    { id: 'dictation', title: 'Первый диктант', description: 'Проверен хотя бы один аудио-диктант', icon: '✍️', progress: `${Math.min(dictations.count, 1)}/1` },
    { id: 'dictation90', title: 'Диктант на 90%+', description: 'Лучший результат диктанта — 90% и выше', icon: '📝', progress: `${Math.min(dictations.best, 90)}/90` },
    { id: 'today3', title: 'Три задачи за день', description: '3 решённых похожих задачи за сегодня', icon: '⚡', progress: `${Math.min(todaySolved, 3)}/3` },
  ];

  return defs.map((d) => {
    const [cur, goal] = d.progress.split('/').map(Number);
    return { ...d, unlocked: cur >= goal };
  });
}
