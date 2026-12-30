import type { AppState, PracticeAttempt, SelfScore } from '../data/types';

export const STORAGE_KEY = 'gym1543-start:v1';

export function createInitialState(): AppState {
  return {
    version: 1,
    profile: {
      name: '',
      track: 'both',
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
  };
}

function isSelfScore(v: unknown): v is SelfScore {
  return v === 0 || v === 0.5 || v === 1;
}

/** Аккуратно загружаем состояние: если что-то повреждено — начинаем заново. */
export function loadState(): AppState {
  const base = createInitialState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || parsed.version !== 1) return base;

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

    // Прогресс в тренажёре аналогов (может отсутствовать в старых сохранениях)
    const attempts: Record<string, PracticeAttempt> = {};
    const practiceIn = (parsed as Partial<AppState>).practice;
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

    // Прогресс режима репетитора (может отсутствовать в старых сохранениях)
    const tutorIn = (parsed as Partial<AppState>).tutor;
    const boolMap = (obj: unknown): Record<string, boolean> => {
      const out: Record<string, boolean> = {};
      if (obj && typeof obj === 'object') {
        for (const [k, v] of Object.entries(obj)) {
          if (v === true) out[k] = true;
        }
      }
      return out;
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
      },
      tutor: {
        lessonDone: boolMap(tutorIn?.lessonDone),
        oralDone: boolMap(tutorIn?.oralDone),
        startedAt:
          typeof tutorIn?.startedAt === 'number' ? tutorIn.startedAt : null,
      },
      diagnostic: {
        startedAt: typeof diagIn.startedAt === 'number' ? diagIn.startedAt : null,
        finishedAt:
          typeof diagIn.finishedAt === 'number' ? diagIn.finishedAt : null,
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
    };
  } catch {
    return base;
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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
