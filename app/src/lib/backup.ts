import type { AppState } from '../data/types';
import { savePrefs } from './preferences';
import type { ProfileMeta } from './profiles';
import {
  getActiveProfileId,
  listProfiles,
  profileStorageKey,
  setActiveProfileId,
} from './profiles';
import { normalizeState, saveState } from './storage';

export interface BackupExtras {
  /** Прогресс русского языка (JSON-строка) */
  russian?: string;
  /** Прогресс карточек теории (JSON-строка) */
  theory?: string;
  /** Статистика времени (JSON-строка) */
  timing?: string;
  /** Дневная история активности и тренд пробников (JSON-строка) */
  history?: string;
  /** Настройка напоминаний о занятиях (JSON-строка) */
  reminders?: string;
  /** Цели и заметки родителя (PIN не экспортируется) */
  parent?: { goal?: string; notes?: unknown[] };
  /** Тема и размер шрифта */
  prefs?: { theme?: string; font?: string };
  /** Все профили детей и их состояния */
  profiles?: { list: ProfileMeta[]; activeId: string; states: Record<string, AppState> };
}

const EXTRA_KEYS = {
  russian: 'gym1543-start:russian',
  theory: 'gym1543-start:theory',
  timing: 'gym1543-start:timing',
  history: 'gym1543-start:history',
  reminders: 'gym1543-start:reminders',
} as const;

const PARENT_KEY = 'gym1543-start:parent';
const PREFS_KEY = 'gym1543-start:prefs';
const PROFILES_KEY = 'gym1543-start:profiles';

function safeStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

/** Собирает дополнительные данные (русский, теория, время, родитель, настройки, профили). */
export function collectBackupExtras(): BackupExtras {
  const ls = safeStorage();
  if (!ls) return {};
  const extras: BackupExtras = {};
  for (const [name, key] of Object.entries(EXTRA_KEYS) as [keyof typeof EXTRA_KEYS, string][]) {
    try {
      const raw = ls.getItem(key);
      if (raw) {
        JSON.parse(raw);
        extras[name] = raw;
      }
    } catch {
      // повреждённые данные не включаем
    }
  }
  try {
    const raw = ls.getItem(PARENT_KEY);
    if (raw) {
      const p = JSON.parse(raw) as { goal?: unknown; notes?: unknown };
      extras.parent = {
        goal: typeof p.goal === 'string' ? p.goal : '',
        notes: Array.isArray(p.notes) ? p.notes : [],
      };
    }
  } catch {
    // ignore
  }
  try {
    const raw = ls.getItem(PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as { theme?: unknown; font?: unknown };
      extras.prefs = {
        theme: p.theme === 'dark' ? 'dark' : 'light',
        font: p.font === 'large' ? 'large' : 'normal',
      };
    }
  } catch {
    // ignore
  }
  try {
    const list = listProfiles();
    const states: Record<string, AppState> = {};
    for (const p of list) {
      const raw = ls.getItem(profileStorageKey(p.id));
      if (!raw) continue;
      const st = normalizeState(JSON.parse(raw));
      if (st) states[p.id] = st;
    }
    extras.profiles = { list, activeId: getActiveProfileId(), states };
  } catch {
    // ignore
  }
  return extras;
}

/** Применяет дополнительные данные из резервной копии/облака. */
export function applyBackupExtras(extras: BackupExtras | null | undefined): void {
  const ls = safeStorage();
  if (!ls || !extras || typeof extras !== 'object') return;
  for (const [name, key] of Object.entries(EXTRA_KEYS) as [keyof typeof EXTRA_KEYS, string][]) {
    const raw = extras[name];
    if (typeof raw !== 'string') continue;
    try {
      JSON.parse(raw);
      ls.setItem(key, raw);
    } catch {
      // ignore
    }
  }
  if (extras.parent && typeof extras.parent === 'object') {
    try {
      const prevRaw = ls.getItem(PARENT_KEY);
      const prev = prevRaw ? (JSON.parse(prevRaw) as Record<string, unknown>) : {};
      const notes = Array.isArray(extras.parent.notes) ? extras.parent.notes : [];
      ls.setItem(
        PARENT_KEY,
        JSON.stringify({
          ...prev,
          pin: typeof prev.pin === 'string' ? prev.pin : '',
          goal: typeof extras.parent.goal === 'string' ? extras.parent.goal : '',
          notes,
        }),
      );
    } catch {
      // ignore
    }
  }
  if (extras.prefs && typeof extras.prefs === 'object') {
    savePrefs({
      theme: extras.prefs.theme === 'dark' ? 'dark' : 'light',
      font: extras.prefs.font === 'large' ? 'large' : 'normal',
    });
  }
  if (extras.profiles && Array.isArray(extras.profiles.list)) {
    try {
      const list = extras.profiles.list.filter(
        (p): p is ProfileMeta =>
          Boolean(p) && typeof p.id === 'string' && typeof p.name === 'string',
      );
      if (!list.some((p) => p.id === 'default')) {
        list.unshift({ id: 'default', name: '', createdAt: 0 });
      }
      ls.setItem(PROFILES_KEY, JSON.stringify(list));
      const states = extras.profiles.states ?? {};
      for (const [id, rawState] of Object.entries(states)) {
        const st = normalizeState(rawState);
        if (st) saveState(st, id);
      }
      const active = list.some((p) => p.id === extras.profiles!.activeId)
        ? extras.profiles.activeId
        : 'default';
      setActiveProfileId(active);
    } catch {
      // ignore
    }
  }
}

/** Сериализует состояние и дополнительные данные приложения в JSON для резервной копии. */
export function serializeBackup(
  state: AppState,
  now: number = Date.now(),
  extras?: BackupExtras,
): string {
  return JSON.stringify(
    {
      app: 'gym1543-start',
      exportedAt: new Date(now).toISOString(),
      state,
      extras: extras ?? collectBackupExtras(),
    },
    null,
    2,
  );
}

export interface ParsedBackup {
  state: AppState;
  extras: BackupExtras | null;
}

/** Читает резервную копию вместе с дополнительными данными. */
export function parseBackupFull(text: string): ParsedBackup | null {
  try {
    const obj = JSON.parse(text) as unknown;
    const isWrapped = obj && typeof obj === 'object' && 'state' in (obj as Record<string, unknown>);
    const raw = isWrapped ? (obj as { state?: unknown }).state : obj;
    const state = normalizeState(raw);
    if (!state) return null;
    let extras: BackupExtras | null = null;
    if (isWrapped) {
      const ex = (obj as { extras?: unknown }).extras;
      if (ex && typeof ex === 'object') extras = ex as BackupExtras;
    }
    return { state, extras };
  } catch {
    return null;
  }
}

/** Читает резервную копию (как с обёрткой, так и «сырой» AppState). Возвращает null при ошибке. */
export function parseBackup(text: string): AppState | null {
  return parseBackupFull(text)?.state ?? null;
}

export function downloadTextFile(
  filename: string,
  text: string,
  mime: string = 'text/plain;charset=utf-8',
): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function backupFileName(now: number = Date.now()): string {
  const d = new Date(now);
  const p = (n: number) => String(n).padStart(2, '0');
  return `1543-progress-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`;
}
