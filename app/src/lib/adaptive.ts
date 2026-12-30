import { ANALOG_TASKS, getAnalog } from '../data/analogs';
import { SKILLS } from '../data/skills';
import type { AppState } from '../data/types';
import { activeJournalEntries } from './journal';
import { computeMastery } from './mastery';
import { dueReviewItems } from './review';
import { findAnyTask } from './tutor';

export interface AdaptivePick {
  taskId: string;
  title: string;
  skillId: string;
  skillTitle: string;
  reason: string;
}

/**
 * Адаптивный выбор следующей задачи: сначала просроченное повторение,
 * затем навык из журнала ошибок, затем самый слабый навык с нерешённым аналогом.
 */
export function pickNextTask(state: AppState, now: number = Date.now()): AdaptivePick | null {
  const due = dueReviewItems(state.review.items, now)
    .map((item) => getAnalog(item.taskId))
    .filter((t): t is NonNullable<typeof t> => Boolean(t))
    .sort((a, b) => (state.review.items[a.id]?.dueAt ?? 0) - (state.review.items[b.id]?.dueAt ?? 0));
  if (due[0]) {
    const t = due[0];
    return {
      taskId: t.id,
      title: t.title ?? t.source,
      skillId: t.skill,
      skillTitle: SKILLS[t.skill]?.title ?? t.skill,
      reason: 'пора повторить — интервал истёк',
    };
  }

  const mastery = computeMastery(state, now);
  const masteryBySkill = new Map(mastery.skills.map((s) => [s.skillId, s.mastery]));

  const errors = activeJournalEntries(state.journal.entries);
  for (const e of errors) {
    const skill = findAnyTask(e.taskId)?.skill;
    if (!skill) continue;
    const analog =
      ANALOG_TASKS.find((t) => t.skill === skill && !state.practice.attempts[t.id]?.solved) ??
      ANALOG_TASKS.find((t) => t.skill === skill);
    if (analog) {
      return {
        taskId: analog.id,
        title: analog.title ?? analog.source,
        skillId: analog.skill,
        skillTitle: SKILLS[analog.skill]?.title ?? analog.skill,
        reason: 'из журнала ошибок — закрепи похожей задачей',
      };
    }
  }

  const weakest = [...mastery.skills]
    .filter((s) => s.mastery < 80)
    .sort((a, b) => a.mastery - b.mastery)[0];
  if (weakest) {
    const analog =
      ANALOG_TASKS.find(
        (t) => t.skill === weakest.skillId && !state.practice.attempts[t.id]?.solved,
      ) ?? ANALOG_TASKS.find((t) => t.skill === weakest.skillId);
    if (analog) {
      return {
        taskId: analog.id,
        title: analog.title ?? analog.source,
        skillId: analog.skill,
        skillTitle: SKILLS[analog.skill]?.title ?? analog.skill,
        reason: `самый слабый навык (${masteryBySkill.get(weakest.skillId) ?? weakest.mastery}%)`,
      };
    }
  }

  const unsolved = ANALOG_TASKS.find((t) => !state.practice.attempts[t.id]?.solved);
  if (unsolved) {
    return {
      taskId: unsolved.id,
      title: unsolved.title ?? unsolved.source,
      skillId: unsolved.skill,
      skillTitle: SKILLS[unsolved.skill]?.title ?? unsolved.skill,
      reason: 'следующая нерешённая задача',
    };
  }
  return null;
}
