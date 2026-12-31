import { ANALOG_TASKS } from '../data/analogs';
import type { MockDef } from '../data/mocks';
import { MOCK_TASKS } from '../data/mocks';
import { PHYSICS_TASKS } from '../data/physics';
import { TASKS } from '../data/tasks';
import type { MockAttempt, Task } from '../data/types';
import type { TaskStatus } from './score';
import { taskScore, taskStatus } from './score';

export function getMockTask(id: string): Task | undefined {
  return (
    TASKS.find((t) => t.id === id) ??
    MOCK_TASKS[id] ??
    PHYSICS_TASKS[id] ??
    ANALOG_TASKS.find((t) => t.id === id)
  );
}

export function getMockTasks(mock: MockDef): Task[] {
  return mock.taskIds
    .map((id) => getMockTask(id))
    .filter((t): t is Task => Boolean(t));
}

export function getOpenMockTasks(mock: MockDef): Task[] {
  return getMockTasks(mock).filter((t) => t.kind === 'open');
}

export interface MockTaskResult {
  task: Task;
  status: TaskStatus;
  score: number;
}

export interface MockResult {
  score: number;
  max: number;
  pct: number;
  level: 'high' | 'medium' | 'low';
  results: MockTaskResult[];
  correct: number;
  timeSpentSec: number;
}

export function scoreMock(mock: MockDef, attempt: MockAttempt): MockResult {
  const results: MockTaskResult[] = getMockTasks(mock).map((task) => ({
    task,
    status: taskStatus(task, attempt.answers[task.id], attempt.selfChecks),
    score: taskScore(task, attempt.answers[task.id], attempt.selfChecks),
  }));
  const max = results.length;
  const score = results.reduce((a, r) => a + r.score, 0);
  const pct = max ? (score / max) * 100 : 0;
  const level: MockResult['level'] = pct >= 70 ? 'high' : pct >= 50 ? 'medium' : 'low';
  return {
    score,
    max,
    pct,
    level,
    results,
    correct: results.filter((r) => r.status === 'correct').length,
    timeSpentSec: attempt.timeSpentSec,
  };
}

export function mockLevelLabel(level: MockResult['level']): string {
  if (level === 'high') return 'уверенно';
  if (level === 'medium') return 'есть база';
  return 'нужно подтянуть';
}

/** Ориентир по школьной шкале: в старом описании 1543 каждая задача ≈ 4 балла (неофициально). */
export const SCHOOL_POINTS_PER_TASK = 4;

export function schoolStyleEstimate(
  score: number,
  max: number,
  tasksCount: number,
): { points: number; maxPoints: number } {
  const maxPoints = tasksCount * SCHOOL_POINTS_PER_TASK;
  if (max <= 0) return { points: 0, maxPoints };
  const points = Math.round((score / max) * maxPoints * 10) / 10;
  return { points, maxPoints };
}
