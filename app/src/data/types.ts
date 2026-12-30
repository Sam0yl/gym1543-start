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

export interface AppState {
  version: 1;
  profile: {
    name: string;
    track: TrackId;
  };
  diagnostic: DiagnosticState;
  practice: PracticeState;
  tutor: TutorState;
}
