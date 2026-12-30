export type Subject = 'math' | 'physics';

export type BlockId = 'algebra' | 'word' | 'geometry' | 'logic' | 'physics';

export type TaskKind = 'numeric' | 'choice' | 'open';

export type TrackId = 'math' | 'physchem' | 'both';

export type SelfScore = 0 | 0.5 | 1;

/**
 * Происхождение задачи:
 * exam — реальная задача экзамена/демоверсии 1543;
 * analog — тренировочная задача-аналог (на экзамене не встречалась, учит тому же приёму).
 */
export type TaskOrigin = 'exam' | 'analog';

export interface SolutionStep {
  /** Что делаем (может содержать формулы в $...$) */
  action: string;
  /** Почему так — правило, идея, обоснование */
  why: string;
  /** Типичная ошибка или ловушка */
  trap?: string;
}

export interface NumericSpec {
  value: number;
  tolerance: number;
}

export interface Task {
  id: string;
  subject: Subject;
  block: BlockId;
  skill: string;
  /** По умолчанию 'exam' (реальная задача экзамена) */
  origin?: TaskOrigin;
  /** Короткое название для тренажёра (у аналогов) */
  title?: string;
  /** Откуда задача: «2025 · № 3» или «Аналог · к 2025 № 2» */
  source: string;
  sourceNote?: string;
  difficulty: 1 | 2 | 3;
  kind: TaskKind;
  /** Условие; формулы — в $...$ или $$...$$ */
  prompt: string;
  note?: string;
  inputHint?: string;
  options?: string[];
  correctIndex?: number;
  /** Как показать верный ответ в разборе */
  answerDisplay: string;
  numeric?: NumericSpec;
  /** Для развёрнутых задач: критерии самопроверки */
  open?: {
    criteria: string[];
  };
  solution: SolutionStep[];
  /** Главная идея задачи */
  takeaway: string;
  /** Лестница подсказок для тренажёра (у аналогов) */
  hints?: string[];
  /** Условие и решение проверены (по умолчанию true; false — черновик) */
  verified?: boolean;
}

export interface Answer {
  raw?: string;
  choice?: number;
  skipped?: boolean;
  hasPhoto?: boolean;
  photoAt?: number;
}

export interface DiagnosticState {
  startedAt: number | null;
  finishedAt: number | null;
  currentIndex: number;
  answers: Record<string, Answer>;
  selfChecks: Record<string, SelfScore>;
  timeSpentSec: number;
  completed: boolean;
}

export interface PracticeAttempt {
  /** Сколько раз проверяли ответ (включая «показать решение») */
  tries: number;
  /** Решена ли задача верно хотя бы раз */
  solved: boolean;
  /** Сколько подсказок было открыто к моменту последней попытки */
  hintsUsed: number;
  updatedAt: number;
}

export interface PracticeState {
  attempts: Record<string, PracticeAttempt>;
}

/** Прогресс в режиме репетитора (уроки и устные ответы по навыкам) */
export interface TutorState {
  lessonDone: Record<string, boolean>;
  oralDone: Record<string, boolean>;
  startedAt: number | null;
}

/** Причина ошибки в журнале */
export type ErrorReason =
  | 'formula'
  | 'calculation'
  | 'condition'
  | 'unfinished'
  | 'time'
  | 'careless';

/** Карточка повторения (интервальное повторение, 1–3–7–14–30 дней) */
export interface ReviewItem {
  taskId: string;
  /** Индекс текущего интервала в REVIEW_INTERVALS */
  intervalIndex: number;
  dueAt: number;
  lastResult: 'correct' | 'wrong';
  updatedAt: number;
  /** Задача «усвоена»: все интервалы пройдены без ошибок */
  mastered?: boolean;
}

/** Запись журнала ошибок */
export interface JournalEntry {
  taskId: string;
  context: 'diagnostic' | 'practice' | 'mock';
  mockId?: string;
  reason?: ErrorReason;
  createdAt: number;
  lastWrongAt: number;
  wrongCount: number;
  resolvedAt?: number | null;
}

/** Попытка пробника с таймером */
export interface MockAttempt {
  mockId: string;
  startedAt: number;
  /** Момент, когда время вышло (timestamp) */
  deadlineAt: number;
  phase: 'exam' | 'selfcheck' | 'done';
  currentIndex: number;
  answers: Record<string, Answer>;
  selfChecks: Record<string, SelfScore>;
  finishedAt: number | null;
  timeSpentSec: number;
}

/** Результат устного экзамена (билета) */
export interface OralAttempt {
  id: string;
  ticketId: string;
  date: number;
  ratings: Record<string, SelfScore>;
  durationSec: number;
  passed: boolean;
}

/** Серия занятий (активные дни) */
export interface ActivityState {
  /** Последний день активности, YYYY-MM-DD (локальная дата) */
  lastDate: string | null;
  streak: number;
  bestStreak: number;
  totalDays: number;
}

export interface AppState {
  version: 1;
  profile: {
    name: string;
    track: TrackId;
    /** Дата экзамена (YYYY-MM-DD), до которой считаем обратный отсчёт */
    examDate?: string;
  };
  diagnostic: DiagnosticState;
  practice: PracticeState;
  tutor: TutorState;
  review: { items: Record<string, ReviewItem> };
  journal: { entries: Record<string, JournalEntry> };
  mocks: { attempts: Record<string, MockAttempt> };
  oral: { history: OralAttempt[] };
  activity: ActivityState;
}
