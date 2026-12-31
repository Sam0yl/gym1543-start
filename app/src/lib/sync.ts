import type { AppState } from '../data/types';
import type { BackupExtras } from './backup';
import { parseBackupFull, serializeBackup } from './backup';

/**
 * Облачная синхронизация через приватный GitHub Gist.
 * Токен и id гиста хранятся только на устройстве (localStorage).
 * Бэкенд не нужен: используется GitHub API напрямую из браузера.
 */

const SYNC_KEY = 'gym1543-start:sync';
const SYNC_SESSION_KEY = 'gym1543-start:sync-session';
const API = 'https://api.github.com';
export const LOCAL_CHANGE_KEY = 'gym1543-start:local-change';
export const GIST_FILENAME = 'gym1543-progress.json';

export interface SyncConfig {
  token: string;
  gistId: string;
  lastSyncAt: number | null;
  login?: string;
}

export const DEFAULT_SYNC_CONFIG: SyncConfig = {
  token: '',
  gistId: '',
  lastSyncAt: null,
};

function parseSync(raw: string | null): SyncConfig | null {
  if (!raw) return null;
  try {
    const obj = JSON.parse(raw) as Partial<SyncConfig>;
    return {
      token: typeof obj.token === 'string' ? obj.token : '',
      gistId: typeof obj.gistId === 'string' ? obj.gistId : '',
      lastSyncAt: typeof obj.lastSyncAt === 'number' ? obj.lastSyncAt : null,
      login: typeof obj.login === 'string' ? obj.login : undefined,
    };
  } catch {
    return null;
  }
}

export function isSessionOnlySync(): boolean {
  try {
    const c = parseSync(sessionStorage.getItem(SYNC_SESSION_KEY));
    return Boolean(c && c.token);
  } catch {
    return false;
  }
}

export function loadSyncConfig(): SyncConfig {
  try {
    const session = parseSync(sessionStorage.getItem(SYNC_SESSION_KEY));
    if (session && session.token) return session;
    return parseSync(localStorage.getItem(SYNC_KEY)) ?? { ...DEFAULT_SYNC_CONFIG };
  } catch {
    return { ...DEFAULT_SYNC_CONFIG };
  }
}

/** sessionOnly=true — токен живёт только до закрытия вкладки (sessionStorage). */
export function saveSyncConfig(cfg: SyncConfig, sessionOnly = false): void {
  try {
    if (sessionOnly) {
      sessionStorage.setItem(SYNC_SESSION_KEY, JSON.stringify(cfg));
      localStorage.setItem(SYNC_KEY, JSON.stringify({ ...cfg, token: '' }));
    } else {
      localStorage.setItem(SYNC_KEY, JSON.stringify(cfg));
      sessionStorage.removeItem(SYNC_SESSION_KEY);
    }
  } catch {
    // приватный режим — настройки не сохранятся
  }
}

export function clearSyncConfig(): void {
  try {
    localStorage.removeItem(SYNC_KEY);
    sessionStorage.removeItem(SYNC_SESSION_KEY);
  } catch {
    // ignore
  }
}

function headers(token: string): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
  };
  if (token.trim()) h.Authorization = `Bearer ${token.trim()}`;
  return h;
}

async function readError(res: Response): Promise<string> {
  let detail = '';
  try {
    const j = (await res.json()) as { message?: string };
    if (j.message) detail = ` (${j.message})`;
  } catch {
    // ignore
  }
  if (res.status === 401) {
    return 'GitHub не принял токен (401). Проверь, что токен скопирован полностью и не истёк.';
  }
  if (res.status === 403) {
    return `GitHub запретил действие (403)${detail}. У токена должен быть доступ к gist.`;
  }
  if (res.status === 404) {
    return `Гист не найден (404)${detail}. Проверь id гиста и права токена.`;
  }
  return `GitHub ответил ошибкой ${res.status}${detail}.`;
}

/** Проверяет токен и возвращает имя пользователя GitHub. */
export async function verifyToken(
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (!token.trim()) throw new Error('Вставь токен GitHub — без него облако недоступно.');
  let res: Response;
  try {
    res = await fetchImpl(`${API}/user`, { headers: headers(token) });
  } catch {
    throw new Error('Не удалось связаться с GitHub. Проверь интернет.');
  }
  if (!res.ok) throw await readError(res);
  const user = (await res.json()) as { login?: string };
  return user.login ?? 'github-user';
}

export interface PushResult {
  gistId: string;
  updatedAt: number;
}

/** Сохраняет прогресс в приватный гист (создаёт его при первом запуске). */
export async function pushToCloud(
  cfg: SyncConfig,
  state: AppState,
  now: number = Date.now(),
  fetchImpl: typeof fetch = fetch,
): Promise<PushResult> {
  if (!cfg.token.trim()) throw new Error('Вставь токен GitHub — без него облако недоступно.');
  const content = serializeBackup(state, now);
  const body = JSON.stringify({
    description: '1543 · Старт — прогресс ученика',
    public: false,
    files: { [GIST_FILENAME]: { content } },
  });
  const url = cfg.gistId.trim() ? `${API}/gists/${cfg.gistId.trim()}` : `${API}/gists`;
  let res: Response;
  try {
    res = await fetchImpl(url, {
      method: cfg.gistId.trim() ? 'PATCH' : 'POST',
      headers: headers(cfg.token),
      body,
    });
  } catch {
    throw new Error('Не удалось связаться с GitHub. Проверь интернет и попробуй ещё раз.');
  }
  if (!res.ok) throw await readError(res);
  const data = (await res.json()) as { id?: string; updated_at?: string };
  const gistId = data.id ?? cfg.gistId;
  if (!gistId) throw new Error('GitHub не вернул id гиста. Попробуй ещё раз.');
  const updatedAt = data.updated_at ? Date.parse(data.updated_at) || now : now;
  return { gistId, updatedAt };
}

export interface PullResult {
  state: AppState;
  extras: BackupExtras | null;
  updatedAt: number;
}

/** Загружает прогресс из гиста и проверяет формат резервной копии. */
export async function pullFromCloud(
  cfg: SyncConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<PullResult> {
  if (!cfg.gistId.trim()) {
    throw new Error('Сначала сохрани прогресс в облако на первом устройстве — появится id гиста.');
  }
  let res: Response;
  try {
    res = await fetchImpl(`${API}/gists/${cfg.gistId.trim()}`, {
      headers: headers(cfg.token),
    });
  } catch {
    throw new Error('Не удалось связаться с GitHub. Проверь интернет и попробуй ещё раз.');
  }
  if (!res.ok) throw await readError(res);
  const data = (await res.json()) as {
    updated_at?: string;
    files?: Record<string, { content?: string; truncated?: boolean; raw_url?: string }>;
  };
  const file = data.files?.[GIST_FILENAME];
  if (!file) {
    throw new Error(`В гисте нет файла ${GIST_FILENAME}. Проверь id гиста.`);
  }
  let content = file.content ?? '';
  if (file.truncated && file.raw_url) {
    const rawRes = await fetchImpl(file.raw_url, { headers: headers(cfg.token) });
    if (!rawRes.ok) throw new Error('Не удалось скачать полный файл прогресса из гиста.');
    content = await rawRes.text();
  }
  const parsed = parseBackupFull(content);
  if (!parsed) {
    throw new Error('Файл в гисте повреждён или это не резервная копия «1543 · Старт».');
  }
  const updatedAt = data.updated_at ? Date.parse(data.updated_at) || Date.now() : Date.now();
  return { state: parsed.state, extras: parsed.extras, updatedAt };
}

/** Отметка «локальный прогресс менялся» — для предупреждения о конфликте при загрузке из облака. */
export function markLocalChange(now: number = Date.now()): void {
  try {
    localStorage.setItem(LOCAL_CHANGE_KEY, String(now));
  } catch {
    // ignore
  }
}

export function loadLocalChange(): number | null {
  try {
    const raw = localStorage.getItem(LOCAL_CHANGE_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

export type CloudPullRisk = 'none' | 'local-unsynced' | 'conflict';

/**
 * Оценивает риск перезаписи при загрузке из облака:
 * - conflict: локально и в облаке есть изменения после последней синхронизации;
 * - local-unsynced: локальные изменения после последней синхронизации (или её не было).
 */
export function analyzeCloudPull(
  localChangedAt: number | null,
  lastSyncAt: number | null,
  remoteUpdatedAt: number,
): CloudPullRisk {
  if (typeof localChangedAt !== 'number' || localChangedAt <= 0) return 'none';
  const TOLERANCE_MS = 3000;
  if (lastSyncAt === null || lastSyncAt <= 0) return 'local-unsynced';
  const localChanged = localChangedAt > lastSyncAt + TOLERANCE_MS;
  const remoteChanged = remoteUpdatedAt > lastSyncAt + TOLERANCE_MS;
  if (localChanged && remoteChanged) return 'conflict';
  if (localChanged) return 'local-unsynced';
  return 'none';
}
