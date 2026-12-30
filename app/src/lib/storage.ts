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
    review: { items: {} },
    journal: { entries: {} },
    mocks: { attempts: {} },
    oral: { history: [] },
  };
}

function parseStateExtras(parsed: Partial<AppState>): Pick<
  AppState,
  'review' | 'journal' | 'mocks' | 'oral'
> {
  const reviewItems: AppState['review']['items'] = {};
  const rIn = parsed.review?.items;
  if (rIn && typeof rIn === 'object') {
    for (const [id, item] of Object.entries(rIn)) {
      if (!item || typeof item !== 'object') continue;
      if (typeof item.dueAt !== 'number' || typeof item.intervalIndex !== 'number') continue;
      reviewItems[id] = {
        taskId: id,
        intervalIndex: Math.max(0, Math.min(4, Math.floor(item.intervalIndex))),
        dueAt: item.dueAt,
        lastResult: item.lastResult === 'correct' ? 'correct' : 'wrong',
        updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : item.dueAt,
        mastered: Boolean(item.mastered),
      };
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

  const attempts: AppState['mocks']['attempts'] = {};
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
      attempts[id] = {
        mockId: id,
        startedAt: a.startedAt,
        deadlineAt: a.deadlineAt,
        phase: a.phase,
        currentIndex: typeof a.currentIndex === 'number' ? Math.max(0, Math.floor(a.currentIndex)) : 0,
        answers: a.answers && typeof a.answers === 'object' ? a.answers : {},
        selfChecks: a.selfChecks && typeof a.selfChecks === 'object' ? a.selfChecks : {},
        finishedAt: typeof a.finishedAt === 'number' ? a.finishedAt : null,
        timeSpentSec: typeof a.timeSpentSec === 'number' ? a.timeSpentSec : 0,
      };
    }
  }

  const history: AppState['oral']['history'] = [];
  if (Array.isArray(parsed.oral?.history)) {
    for (const a of parsed.oral.history) {
      if (!a || typeof a !== 'object' || typeof a.ticketId !== 'string') continue;
      history.push({
        id: typeof a.id === 'string' ? a.id : String(a.date ?? Date.now()),
        ticketId: a.ticketId,
        date: typeof a.date === 'number' ? a.date : 0,
        ratings: a.ratings && typeof a.ratings === 'object' ? a.ratings : {},
        durationSec: typeof a.durationSec === 'number' ? a.durationSec : 0,
        passed: Boolean(a.passed),
      });
    }
  }

  return {
    review: { items: reviewItems },
    journal: { entries },
    mocks: { attempts },
    oral: { history },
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
      ...parseStateExtras(parsed),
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
