import type {
  ActivityState,
  AppState,
  MockAttempt,
  OralAttempt,
  PracticeAttempt,
  ReviewItem,
  SelfScore,
} from '../data/types';
import { getActiveProfileId, profileStorageKey, STORAGE_KEY } from './profiles';

export { STORAGE_KEY };

export function createInitialState(): AppState {
  return {
    version: 1,
    profile: {
      name: '',
      track: 'both',
      examDate: '2027-04-08',
    },
    diagnostic: {
      startedAt: null,
      finishedAt: null,
      currentIndex: 0,
      answers: {},
      selfChecks: {},
      timeSpentSec: 0,
      completed: false,
    },
    practice: {
      attempts: {},
    },
    tutor: {
      lessonDone: {},
      oralDone: {},
      startedAt: null,
    },
    review: { items: {} },
    journal: { entries: {} },
    mocks: { attempts: {} },
    oral: { history: [] },
    activity: {
      lastDate: null,
      streak: 0,
      bestStreak: 0,
      totalDays: 0,
    },
  };
}

function isSelfScore(v: unknown): v is SelfScore {
  return v === 0 || v === 0.5 || v === 1;
}

function boolMap(obj: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      if (v === true) out[k] = true;
    }
  }
  return out;
}

/**
 * Приводит произвольный объект (из localStorage или файла резервной копии)
 * к валидному AppState. Недостающие/повреждённые поля заменяются значениями
 * по умолчанию; версия должна быть 1. Возвращает null, если это не наш формат.
 */
export function normalizeState(raw: unknown): AppState | null {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<AppState>;
  if (parsed.version !== 1) return null;

  const profile = parsed.profile ?? base.profile;
  const diagIn = parsed.diagnostic ?? base.diagnostic;

  const answers =
    diagIn.answers && typeof diagIn.answers === 'object' ? diagIn.answers : {};
  const selfChecks: Record<string, SelfScore> = {};
  if (diagIn.selfChecks && typeof diagIn.selfChecks === 'object') {
    for (const [k, v] of Object.entries(diagIn.selfChecks)) {
      if (isSelfScore(v)) selfChecks[k] = v;
    }
  }

  const attempts: Record<string, PracticeAttempt> = {};
  const practiceIn = parsed.practice;
  if (practiceIn?.attempts && typeof practiceIn.attempts === 'object') {
    for (const [id, a] of Object.entries(practiceIn.attempts)) {
      if (!a || typeof a !== 'object') continue;
      attempts[id] = {
        tries: typeof a.tries === 'number' && a.tries >= 0 ? Math.floor(a.tries) : 0,
        solved: Boolean(a.solved),
        hintsUsed:
          typeof a.hintsUsed === 'number' && a.hintsUsed >= 0
            ? Math.floor(a.hintsUsed)
            : 0,
        updatedAt: typeof a.updatedAt === 'number' ? a.updatedAt : 0,
      };
    }
  }

  const tutorIn = parsed.tutor;

  const reviewItems: AppState['review']['items'] = {};
  const rIn = parsed.review?.items;
  if (rIn && typeof rIn === 'object') {
    for (const [id, item] of Object.entries(rIn)) {
      if (!item || typeof item !== 'object') continue;
      if (typeof item.dueAt !== 'number' || typeof item.intervalIndex !== 'number') continue;
      const rec: ReviewItem = {
        taskId: id,
        intervalIndex: Math.max(0, Math.min(4, Math.floor(item.intervalIndex))),
        dueAt: item.dueAt,
        lastResult: item.lastResult === 'correct' ? 'correct' : 'wrong',
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : item.dueAt,
        mastered: Boolean(item.mastered),
      };
      reviewItems[id] = rec;
    }
  }

  const entries: AppState['journal']['entries'] = {};
  const jIn = parsed.journal?.entries;
  if (jIn && typeof jIn === 'object') {
    for (const [id, e] of Object.entries(jIn)) {
      if (!e || typeof e !== 'object') continue;
      entries[id] = {
        taskId: id,
        context:
          e.context === 'diagnostic' || e.context === 'mock' || e.context === 'practice'
            ? e.context
            : 'practice',
        mockId: typeof e.mockId === 'string' ? e.mockId : undefined,
        reason: typeof e.reason === 'string' ? e.reason : undefined,
        createdAt: typeof e.createdAt === 'number' ? e.createdAt : 0,
        lastWrongAt: typeof e.lastWrongAt === 'number' ? e.lastWrongAt : 0,
        wrongCount: typeof e.wrongCount === 'number' ? e.wrongCount : 1,
        resolvedAt: typeof e.resolvedAt === 'number' ? e.resolvedAt : null,
      };
    }
  }

  const mockAttempts: Record<string, MockAttempt> = {};
  const mIn = parsed.mocks?.attempts;
  if (mIn && typeof mIn === 'object') {
    for (const [id, a] of Object.entries(mIn)) {
      if (!a || typeof a !== 'object') continue;
      if (
        typeof a.startedAt !== 'number' ||
        typeof a.deadlineAt !== 'number' ||
        (a.phase !== 'exam' && a.phase !== 'selfcheck' && a.phase !== 'done')
      ) {
        continue;
      }
      const sc: Record<string, SelfScore> = {};
      if (a.selfChecks && typeof a.selfChecks === 'object') {
        for (const [k, v] of Object.entries(a.selfChecks)) {
          if (isSelfScore(v)) sc[k] = v;
        }
      }
      mockAttempts[id] = {
        mockId: id,
        startedAt: a.startedAt,
        deadlineAt: a.deadlineAt,
        phase: a.phase,
        currentIndex:
          typeof a.currentIndex === 'number'
            ? Math.max(0, Math.floor(a.currentIndex))
            : 0,
        answers: a.answers && typeof a.answers === 'object' ? a.answers : {},
        selfChecks: sc,
        finishedAt: typeof a.finishedAt === 'number' ? a.finishedAt : null,
        timeSpentSec: typeof a.timeSpentSec === 'number' ? a.timeSpentSec : 0,
      };
    }
  }

  const history: OralAttempt[] = [];
  if (Array.isArray(parsed.oral?.history)) {
    for (const a of parsed.oral.history) {
      if (!a || typeof a !== 'object' || typeof a.ticketId !== 'string') continue;
      const ratings: Record<string, SelfScore> = {};
      if (a.ratings && typeof a.ratings === 'object') {
        for (const [k, v] of Object.entries(a.ratings)) {
          if (isSelfScore(v)) ratings[k] = v;
        }
      }
      history.push({
        id: typeof a.id === 'string' ? a.id : String(a.date ?? Date.now()),
        ticketId: a.ticketId,
        date: typeof a.date === 'number' ? a.date : 0,
        ratings,
        durationSec: typeof a.durationSec === 'number' ? a.durationSec : 0,
        passed: Boolean(a.passed),
      });
    }
  }

  const aIn = parsed.activity;
  const activity: ActivityState = {
    lastDate: typeof aIn?.lastDate === 'string' ? aIn.lastDate : null,
    streak: typeof aIn?.streak === 'number' && aIn.streak >= 0 ? Math.floor(aIn.streak) : 0,
    bestStreak:
      typeof aIn?.bestStreak === 'number' && aIn.bestStreak >= 0
        ? Math.floor(aIn.bestStreak)
        : 0,
    totalDays:
      typeof aIn?.totalDays === 'number' && aIn.totalDays >= 0
        ? Math.floor(aIn.totalDays)
        : 0,
  };

  return {
    version: 1,
    profile: {
      name: typeof profile.name === 'string' ? profile.name : '',
      track:
        profile.track === 'math' ||
        profile.track === 'physchem' ||
        profile.track === 'both'
          ? profile.track
          : 'both',
      examDate:
        typeof profile.examDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(profile.examDate)
          ? profile.examDate
          : '2027-04-08',
    },
    diagnostic: {
      startedAt: typeof diagIn.startedAt === 'number' ? diagIn.startedAt : null,
      finishedAt: typeof diagIn.finishedAt === 'number' ? diagIn.finishedAt : null,
      currentIndex:
        typeof diagIn.currentIndex === 'number'
          ? Math.max(0, Math.min(16, Math.floor(diagIn.currentIndex)))
          : 0,
      answers,
      selfChecks,
      timeSpentSec:
        typeof diagIn.timeSpentSec === 'number' && diagIn.timeSpentSec >= 0
          ? diagIn.timeSpentSec
          : 0,
      completed: Boolean(diagIn.completed),
    },
    practice: { attempts },
    tutor: {
      lessonDone: boolMap(tutorIn?.lessonDone),
      oralDone: boolMap(tutorIn?.oralDone),
      startedAt: typeof tutorIn?.startedAt === 'number' ? tutorIn.startedAt : null,
    },
    review: { items: reviewItems },
    journal: { entries },
    mocks: { attempts: mockAttempts },
    oral: { history },
    activity,
  };
}

/** Аккуратно загружаем состояние профиля из localStorage; при повреждении — начинаем заново. */
export function loadStateForProfile(id: string): AppState {
  try {
    const raw = localStorage.getItem(profileStorageKey(id));
    if (!raw) return createInitialState();
    return normalizeState(JSON.parse(raw)) ?? createInitialState();
  } catch {
    return createInitialState();
  }
}

/** Загружает состояние активного профиля. */
export function loadState(): AppState {
  return loadStateForProfile(getActiveProfileId());
}

export function saveState(state: AppState, profileId?: string): void {
  try {
    localStorage.setItem(profileStorageKey(profileId ?? getActiveProfileId()), JSON.stringify(state));
  } catch {
    // Хранилище может быть недоступно (приватный режим) — приложение продолжит работать в памяти
  }
}

export function formatDate(ts: number | null): string {
  if (!ts) return '';
  try {
    return new Date(ts).toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h} ч ${m} мин`;
  if (m > 0) return `${m} мин`;
  return `${r} с`;
}

export function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}
