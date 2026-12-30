import type { ErrorReason, JournalEntry } from '../data/types';

export const ERROR_REASONS: { id: ErrorReason; label: string }[] = [
  { id: 'formula', label: 'Не знал(а) формулу или правило' },
  { id: 'calculation', label: 'Вычислительная ошибка' },
  { id: 'condition', label: 'Не понял(а) условие' },
  { id: 'unfinished', label: 'Не довёл(а) до конца' },
  { id: 'time', label: 'Не хватило времени' },
  { id: 'careless', label: 'Невнимательность' },
];

export function errorReasonLabel(id?: ErrorReason): string {
  return ERROR_REASONS.find((r) => r.id === id)?.label ?? '';
}

export const JOURNAL_CONTEXT_LABEL: Record<JournalEntry['context'], string> = {
  diagnostic: 'Диагностика',
  practice: 'Тренажёр',
  mock: 'Пробник',
};

/** Добавляет ошибку в журнал (или обновляет существующую запись) */
export function addJournalEntry(
  entries: Record<string, JournalEntry>,
  taskId: string,
  context: JournalEntry['context'],
  now: number,
  mockId?: string,
): Record<string, JournalEntry> {
  const prev = entries[taskId];
  if (prev) {
    return {
      ...entries,
      [taskId]: {
        ...prev,
        mockId: prev.mockId ?? mockId,
        lastWrongAt: now,
        wrongCount: prev.wrongCount + 1,
        resolvedAt: null,
      },
    };
  }
  return {
    ...entries,
    [taskId]: {
      taskId,
      context,
      mockId,
      createdAt: now,
      lastWrongAt: now,
      wrongCount: 1,
      resolvedAt: null,
    },
  };
}

export function setJournalReason(
  entries: Record<string, JournalEntry>,
  taskId: string,
  reason: ErrorReason,
): Record<string, JournalEntry> {
  const prev = entries[taskId];
  if (!prev) return entries;
  return {
    ...entries,
    [taskId]: { ...prev, reason: prev.reason === reason ? undefined : reason },
  };
}

export function toggleJournalResolved(
  entries: Record<string, JournalEntry>,
  taskId: string,
  now: number,
): Record<string, JournalEntry> {
  const prev = entries[taskId];
  if (!prev) return entries;
  return {
    ...entries,
    [taskId]: { ...prev, resolvedAt: prev.resolvedAt ? null : now },
  };
}

export function activeJournalEntries(
  entries: Record<string, JournalEntry>,
): JournalEntry[] {
  return Object.values(entries)
    .filter((e) => !e.resolvedAt)
    .sort((a, b) => b.lastWrongAt - a.lastWrongAt);
}

export function resolvedJournalEntries(
  entries: Record<string, JournalEntry>,
): JournalEntry[] {
  return Object.values(entries)
    .filter((e) => Boolean(e.resolvedAt))
    .sort((a, b) => (b.resolvedAt ?? 0) - (a.resolvedAt ?? 0));
}
