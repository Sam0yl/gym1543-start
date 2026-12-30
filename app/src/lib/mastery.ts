import { ANALOG_TASKS } from '../data/analogs';
import { BLOCKS, BLOCK_ORDER, SKILLS } from '../data/skills';
import { TASKS } from '../data/tasks';
import type { AppState, BlockId } from '../data/types';
import { DAY_MS } from './activity';
import { taskScore } from './score';

export type MasteryStatus = 'mastered' | 'partial' | 'gap' | 'not-started';

export interface SkillMastery {
  skillId: string;
  title: string;
  block: BlockId;
  /** 0–100 */
  mastery: number;
  status: MasteryStatus;
  diagnostic: { score: number; max: number } | null;
  practice: { solved: number; total: number };
  lessonsDone: boolean;
  oralDone: boolean;
  pendingReviews: number;
  nextReviewAt: number | null;
  lastActivityAt: number | null;
}

export interface BlockMastery {
  block: BlockId;
  title: string;
  mastery: number;
  mastered: number;
  total: number;
}

export interface MasterySummary {
  skills: SkillMastery[];
  byBlock: BlockMastery[];
  /** Среднее мастерство по всем навыкам (не начатые считаются за 0) */
  average: number;
  startedCount: number;
  masteredCount: number;
  partialCount: number;
  gapCount: number;
  notStartedCount: number;
}

/** Вес диагностики в итоговом мастерстве (срез), вес каждого решённого аналога — 1 */
export const DIAGNOSTIC_WEIGHT = 0.6;
/** Качество решения аналога в зависимости от числа подсказок */
export const QUALITY_NO_HINTS = 1;
export const QUALITY_ONE_HINT = 0.85;
export const QUALITY_MANY_HINTS = 0.7;
/** Без практики дольше 14 дней мастерство мягко снижается (до −25%) */
export const DECAY_START_DAYS = 14;
export const DECAY_PER_DAY = 0.01;
export const DECAY_MAX = 0.25;

export function statusFromMastery(
  mastery: number,
  started: boolean,
): MasteryStatus {
  if (!started) return 'not-started';
  if (mastery >= 80) return 'mastered';
  if (mastery >= 50) return 'partial';
  return 'gap';
}

export function masteryStatusLabel(status: MasteryStatus): string {
  if (status === 'mastered') return 'освоено';
  if (status === 'partial') return 'нужно закрепить';
  if (status === 'gap') return 'пробел';
  return 'не начато';
}

export function computeMastery(
  state: AppState,
  now: number = Date.now(),
): MasterySummary {
  const diagCompleted = Boolean(state.diagnostic.completed);
  const skillIds = Object.keys(SKILLS).sort(
    (a, b) => (SKILLS[a]?.priority ?? 99) - (SKILLS[b]?.priority ?? 99),
  );

  const skills: SkillMastery[] = skillIds.map((skillId) => {
    const meta = SKILLS[skillId];
    const diagTasks = TASKS.filter((t) => t.skill === skillId);
    const diagMax = diagTasks.length;
    let diagScore = 0;
    if (diagCompleted && diagMax > 0) {
      diagScore = diagTasks.reduce(
        (acc, t) =>
          acc +
          taskScore(
            t,
            state.diagnostic.answers[t.id],
            state.diagnostic.selfChecks,
          ),
        0,
      );
    }

    const analogs = ANALOG_TASKS.filter((t) => t.skill === skillId);
    let solved = 0;
    let qualitySum = 0;
    let lastPracticeAt = 0;
    for (const t of analogs) {
      const att = state.practice.attempts[t.id];
      if (!att?.solved) continue;
      solved += 1;
      let quality =
        att.hintsUsed === 0
          ? QUALITY_NO_HINTS
          : att.hintsUsed === 1
            ? QUALITY_ONE_HINT
            : QUALITY_MANY_HINTS;
      const review = state.review.items[t.id];
      if (review?.mastered) quality = 1;
      qualitySum += quality;
      lastPracticeAt = Math.max(lastPracticeAt, att.updatedAt);
    }

    const hasDiag = diagCompleted && diagMax > 0;
    const diagWeight = hasDiag ? DIAGNOSTIC_WEIGHT : 0;
    const weightSum = diagWeight + solved;
    const started = weightSum > 0;

    let raw = started
      ? ((hasDiag ? diagWeight * (diagScore / diagMax) : 0) + qualitySum) /
        weightSum *
        100
      : 0;

    const lastActivityAt = started
      ? Math.max(
          hasDiag ? state.diagnostic.finishedAt ?? 0 : 0,
          lastPracticeAt,
        ) || null
      : null;

    if (started && lastActivityAt) {
      const days = (now - lastActivityAt) / DAY_MS;
      if (days > DECAY_START_DAYS) {
        const factor =
          1 - Math.min(DECAY_MAX, DECAY_PER_DAY * (days - DECAY_START_DAYS));
        raw *= factor;
      }
    }

    const mastery = Math.max(0, Math.min(100, Math.round(raw)));
    const status = statusFromMastery(mastery, started);

    const pending = analogs
      .map((t) => state.review.items[t.id])
      .filter((r): r is NonNullable<typeof r> => Boolean(r) && !r!.mastered);
    const nextReviewAt = pending.length
      ? Math.min(...pending.map((r) => r.dueAt))
      : null;

    return {
      skillId,
      title: meta?.title ?? skillId,
      block: meta?.block ?? 'algebra',
      mastery,
      status,
      diagnostic: hasDiag ? { score: diagScore, max: diagMax } : null,
      practice: { solved, total: analogs.length },
      lessonsDone: Boolean(state.tutor.lessonDone[skillId]),
      oralDone: Boolean(state.tutor.oralDone[skillId]),
      pendingReviews: pending.length,
      nextReviewAt,
      lastActivityAt,
    };
  });

  const byBlock: BlockMastery[] = BLOCK_ORDER.map((block) => {
    const list = skills.filter((s) => s.block === block);
    const sum = list.reduce((a, s) => a + s.mastery, 0);
    return {
      block,
      title: BLOCKS[block].title,
      mastery: list.length ? Math.round(sum / list.length) : 0,
      mastered: list.filter((s) => s.status === 'mastered').length,
      total: list.length,
    };
  });

  const average = skills.length
    ? Math.round(skills.reduce((a, s) => a + s.mastery, 0) / skills.length)
    : 0;

  return {
    skills,
    byBlock,
    average,
    startedCount: skills.filter((s) => s.status !== 'not-started').length,
    masteredCount: skills.filter((s) => s.status === 'mastered').length,
    partialCount: skills.filter((s) => s.status === 'partial').length,
    gapCount: skills.filter((s) => s.status === 'gap').length,
    notStartedCount: skills.filter((s) => s.status === 'not-started').length,
  };
}
