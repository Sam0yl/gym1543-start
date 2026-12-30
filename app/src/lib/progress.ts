import { TASKS } from '../data/tasks';
import type { AppState, PracticeAttempt } from '../data/types';
import { touchActivity } from './activity';
import { addJournalEntry } from './journal';
import { scheduleReview } from './review';
import { taskStatus } from './score';

/**
 * Единая точка обновления прогресса тренажёра:
 * попытка → карточка повторения (1–3–7–14–30) → журнал ошибок.
 */
export function applyPracticeResult(
  prev: AppState,
  taskId: string,
  correct: boolean,
  hintsUsed: number,
  now: number = Date.now(),
): AppState {
  const prevAttempt = prev.practice.attempts[taskId];
  const attempt: PracticeAttempt = {
    tries: (prevAttempt?.tries ?? 0) + 1,
    solved: Boolean(prevAttempt?.solved) || correct,
    hintsUsed: Math.max(prevAttempt?.hintsUsed ?? 0, hintsUsed),
    updatedAt: now,
  };

  const reviewItem = scheduleReview(
    prev.review.items[taskId],
    taskId,
    correct,
    now,
  );

  let entries = prev.journal.entries;
  const existing = entries[taskId];
  if (!correct) {
    entries = addJournalEntry(entries, taskId, 'practice', now);
  } else if (
    existing &&
    existing.context === 'practice' &&
    !existing.resolvedAt
  ) {
    entries = {
      ...entries,
      [taskId]: { ...existing, resolvedAt: now },
    };
  }

  return {
    ...prev,
    practice: {
      attempts: { ...prev.practice.attempts, [taskId]: attempt },
    },
    review: { items: { ...prev.review.items, [taskId]: reviewItem } },
    journal: { entries },
    activity: touchActivity(prev.activity, now),
  };
}

/** После завершения диагностики все ошибки/пропуски/частичные ответы попадают в журнал */
export function applyDiagnosticJournal(
  prev: AppState,
  now: number = Date.now(),
): AppState {
  let entries = prev.journal.entries;
  for (const t of TASKS) {
    const st = taskStatus(
      t,
      prev.diagnostic.answers[t.id],
      prev.diagnostic.selfChecks,
    );
    if (st !== 'correct') {
      entries = addJournalEntry(entries, t.id, 'diagnostic', now);
    }
  }
  return {
    ...prev,
    journal: { entries },
    activity: touchActivity(prev.activity, now),
  };
}

/** После пробника все задачи с результатом меньше 1 попадают в журнал */
export function applyMockJournal(
  prev: AppState,
  results: { taskId: string; ok: boolean }[],
  mockId: string,
  now: number = Date.now(),
): AppState {
  let entries = prev.journal.entries;
  for (const r of results) {
    if (!r.ok) {
      entries = addJournalEntry(entries, r.taskId, 'mock', now, mockId);
    } else {
      const existing = entries[r.taskId];
      if (existing && existing.context === 'mock' && !existing.resolvedAt) {
        entries = { ...entries, [r.taskId]: { ...existing, resolvedAt: now } };
      }
    }
  }
  return { ...prev, journal: { entries } };
}
