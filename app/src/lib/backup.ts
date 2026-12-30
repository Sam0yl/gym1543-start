import type { AppState } from '../data/types';
import { normalizeState } from './storage';

/** Сериализует всё состояние приложения в JSON для резервной копии */
export function serializeBackup(state: AppState, now: number = Date.now()): string {
  return JSON.stringify(
    {
      app: 'gym1543-start',
      exportedAt: new Date(now).toISOString(),
      state,
    },
    null,
    2,
  );
}

/** Читает резервную копию (как с обёрткой, так и «сырой» AppState). Возвращает null при ошибке. */
export function parseBackup(text: string): AppState | null {
  try {
    const obj = JSON.parse(text) as { state?: unknown } | unknown;
    const raw =
      obj && typeof obj === 'object' && 'state' in (obj as Record<string, unknown>)
        ? (obj as { state?: unknown }).state
        : obj;
    return normalizeState(raw);
  } catch {
    return null;
  }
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
