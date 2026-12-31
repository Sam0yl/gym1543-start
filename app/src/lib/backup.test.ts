import { describe, expect, it, vi } from 'vitest';
import { createInitialState } from './storage';
import { applyBackupExtras, parseBackup, parseBackupFull, serializeBackup } from './backup';
import type { BackupExtras } from './backup';

function makeStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
  } as Storage;
}

describe('резервная копия с дополнительными данными', () => {
  const extras: BackupExtras = {
    russian: JSON.stringify({ solved: { 'gap-1': true }, dictations: {} }),
    theory: JSON.stringify({ 'th-pow-mul': { intervalIndex: 1, dueAt: 123, mastered: false } }),
    timing: JSON.stringify({ totalSec: 120, count: 2, bySkill: {}, byTask: {} }),
    history: JSON.stringify({ version: 1, days: { '2027-01-01': { date: '2027-01-01', attempts: 3, correct: 2, clean: 1, hints: 2, timeSec: 120 } }, mocks: [] }),
    reminders: JSON.stringify({ enabled: true, days: [1, 3, 5, 6], time: '17:00' }),
    parent: { goal: 'Написать пробник', notes: [{ id: 'n1', text: 'Занимались', date: 1 }] },
    prefs: { theme: 'dark', font: 'large' },
    profiles: {
      list: [
        { id: 'default', name: '', createdAt: 0 },
        { id: 'p2', name: 'Второй', createdAt: 10 },
      ],
      activeId: 'p2',
      states: {
        default: { ...createInitialState(), profile: { name: 'Иван', track: 'both', examDate: '2026-04-08' } },
        p2: { ...createInitialState(), profile: { name: 'Второй', track: 'math', examDate: '2026-04-08' } },
      },
    },
  };

  it('serializeBackup → parseBackupFull сохраняет extras', () => {
    const state = createInitialState();
    state.profile.name = 'Иван';
    const text = serializeBackup(state, 1_760_000_000_000, extras);
    const parsed = parseBackupFull(text);
    expect(parsed).not.toBeNull();
    expect(parsed!.state.profile.name).toBe('Иван');
    expect(parsed!.extras).not.toBeNull();
    expect(parsed!.extras!.russian).toBe(extras.russian);
    expect(parsed!.extras!.theory).toBe(extras.theory);
    expect(parsed!.extras!.timing).toBe(extras.timing);
    expect(parsed!.extras!.history).toBe(extras.history);
    expect(parsed!.extras!.reminders).toBe(extras.reminders);
    expect(parsed!.extras!.parent?.goal).toBe('Написать пробник');
    expect(parsed!.extras!.parent?.notes).toHaveLength(1);
    expect(parsed!.extras!.prefs).toEqual({ theme: 'dark', font: 'large' });
    expect(parsed!.extras!.profiles?.activeId).toBe('p2');
    expect(Object.keys(parsed!.extras!.profiles?.states ?? {})).toEqual(['default', 'p2']);
    expect(parsed!.extras!.profiles?.states.p2.profile.name).toBe('Второй');
  });

  it('старый формат без extras читается, extras = null', () => {
    const state = createInitialState();
    const old = JSON.stringify({ app: 'gym1543-start', exportedAt: '2026-01-01', state });
    const parsed = parseBackupFull(old);
    expect(parsed).not.toBeNull();
    expect(parsed!.extras).toBeNull();
    expect(parseBackup(old)?.profile.track).toBe('both');
  });

  it('«сырой» AppState и повреждённый файл обрабатываются как раньше', () => {
    const raw = JSON.stringify(createInitialState());
    expect(parseBackupFull(raw)?.extras).toBeNull();
    expect(parseBackup('{"state":{"version":99}}')).toBeNull();
    expect(parseBackupFull('not json')).toBeNull();
  });

  it('applyBackupExtras восстанавливает русский, теорию, время, заметки, настройки и все профили', () => {
    const mock = makeStorage({
      'gym1543-start:parent': JSON.stringify({ pin: '4321', goal: 'старая', notes: [] }),
    });
    vi.stubGlobal('localStorage', mock);
    try {
      applyBackupExtras(extras);
      expect(mock.getItem('gym1543-start:russian')).toBe(extras.russian);
      expect(mock.getItem('gym1543-start:theory')).toBe(extras.theory);
      expect(mock.getItem('gym1543-start:timing')).toBe(extras.timing);
      expect(mock.getItem('gym1543-start:history')).toBe(extras.history);
      expect(mock.getItem('gym1543-start:reminders')).toBe(extras.reminders);
      const parent = JSON.parse(mock.getItem('gym1543-start:parent') || '{}');
      expect(parent.pin).toBe('4321');
      expect(parent.goal).toBe('Написать пробник');
      expect(parent.notes).toHaveLength(1);
      const prefs = JSON.parse(mock.getItem('gym1543-start:prefs') || '{}');
      expect(prefs).toEqual({ theme: 'dark', font: 'large' });
      expect(mock.getItem('gym1543-start:active-profile')).toBe('p2');
      const list = JSON.parse(mock.getItem('gym1543-start:profiles') || '[]');
      expect(list.map((p: { id: string }) => p.id)).toEqual(['default', 'p2']);
      const defaultState = JSON.parse(mock.getItem('gym1543-start:v1') || '{}');
      const childState = JSON.parse(mock.getItem('gym1543-start:v1:profile:p2') || '{}');
      expect(defaultState.profile.name).toBe('Иван');
      expect(childState.profile.name).toBe('Второй');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('applyBackupExtras устойчив к пустым и повреждённым extras', () => {
    const mock = makeStorage();
    vi.stubGlobal('localStorage', mock);
    try {
      applyBackupExtras(null);
      applyBackupExtras({ russian: 'not json', profiles: { list: [], activeId: 'x', states: {} } });
      expect(mock.getItem('gym1543-start:russian')).toBeNull();
      const list = JSON.parse(mock.getItem('gym1543-start:profiles') || '[]');
      expect(list.some((p: { id: string }) => p.id === 'default')).toBe(true);
      expect(mock.getItem('gym1543-start:active-profile')).toBe('default');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
