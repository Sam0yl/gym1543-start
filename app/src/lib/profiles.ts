/**
 * Несколько профилей детей на одном устройстве. Состояние каждого профиля
 * хранится в localStorage под своим ключом; профиль «default» использует
 * основной ключ gym1543-start:v1 (обратная совместимость).
 */

export const STORAGE_KEY = 'gym1543-start:v1';
const LIST_KEY = 'gym1543-start:profiles';
const ACTIVE_KEY = 'gym1543-start:active-profile';

export interface ProfileMeta {
  id: string;
  name: string;
  createdAt: number;
}

export const DEFAULT_PROFILE: ProfileMeta = { id: 'default', name: '', createdAt: 0 };

export function profileStorageKey(id: string): string {
  return id === 'default' ? STORAGE_KEY : `${STORAGE_KEY}:profile:${id}`;
}

export function listProfiles(): ProfileMeta[] {
  try {
    const raw = localStorage.getItem(LIST_KEY);
    const parsed = raw ? (JSON.parse(raw) as ProfileMeta[]) : [];
    const list = Array.isArray(parsed)
      ? parsed.filter((p) => p && typeof p.id === 'string' && typeof p.name === 'string')
      : [];
    if (!list.some((p) => p.id === 'default')) list.unshift({ ...DEFAULT_PROFILE });
    return list;
  } catch {
    return [{ ...DEFAULT_PROFILE }];
  }
}

function saveProfiles(list: ProfileMeta[]): void {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function getActiveProfileId(): string {
  try {
    const id = localStorage.getItem(ACTIVE_KEY);
    if (id && listProfiles().some((p) => p.id === id)) return id;
    return 'default';
  } catch {
    return 'default';
  }
}

export function setActiveProfileId(id: string): void {
  try {
    localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    // ignore
  }
}

export function createProfileMeta(name: string): ProfileMeta {
  const id = `p${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const meta: ProfileMeta = { id, name: name.trim() || 'Ученик', createdAt: Date.now() };
  saveProfiles([...listProfiles(), meta]);
  return meta;
}

export function renameProfileMeta(id: string, name: string): void {
  const list = listProfiles().map((p) => (p.id === id ? { ...p, name } : p));
  saveProfiles(list);
}

export function removeProfileMeta(id: string): void {
  if (id === 'default') return;
  saveProfiles(listProfiles().filter((p) => p.id !== id));
  try {
    localStorage.removeItem(profileStorageKey(id));
  } catch {
    // ignore
  }
  if (getActiveProfileId() === id) setActiveProfileId('default');
}
