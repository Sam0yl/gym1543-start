import { describe, expect, it } from 'vitest';
import { createInitialState } from './storage';
import { parseBackup, parseBackupFull, serializeBackup } from './backup';
import type { BackupExtras } from './backup';

describe('резервная копия с дополнительными данными', () => {
  const extras: BackupExtras = {
    russian: JSON.stringify({ solved: { 'gap-1': true }, dictations: {} }),
    theory: JSON.stringify({ 'th-pow-mul': { intervalIndex: 1, dueAt: 123, mastered: false } }),
    timing: JSON.stringify({ totalSec: 120, count: 2, bySkill: {}, byTask: {} }),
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
});
