import { afterEach, describe, expect, it, vi } from 'vitest';
import { hashPin, isHashedPin, verifyPin } from './parentPin';
import { analyzeCloudPull, LOCAL_CHANGE_KEY, loadLocalChange, markLocalChange } from './sync';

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

describe('PIN родителя: хеш вместо открытого текста', () => {
  it('хеширует PIN SHA-256 и проверяет его', async () => {
    const h = await hashPin('1234');
    expect(isHashedPin(h)).toBe(true);
    expect(h).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(h).not.toContain('1234');
    expect(await hashPin('1234')).toBe(h);
    expect(await hashPin('1234 ')).toBe(h);
    expect(await hashPin('4321')).not.toBe(h);
    expect(await verifyPin('1234', h)).toBe(true);
    expect(await verifyPin('4321', h)).toBe(false);
    expect(await verifyPin('', h)).toBe(false);
  });

  it('поддерживает старый открытый PIN для миграции', async () => {
    expect(isHashedPin('1234')).toBe(false);
    expect(await verifyPin('1234', '1234')).toBe(true);
    expect(await verifyPin('0000', '1234')).toBe(false);
    expect(await verifyPin('1234', '')).toBe(false);
  });
});

describe('конфликт облачной синхронизации', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('различает «нет риска», локальные изменения и конфликт версий', () => {
    const t = 1_760_000_000_000;
    expect(analyzeCloudPull(null, t, t)).toBe('none');
    // после синхронизации локально ничего не менялось
    expect(analyzeCloudPull(t - 10_000, t, t + 60_000)).toBe('none');
    // локальные изменения после синхронизации, облако не менялось
    expect(analyzeCloudPull(t + 60_000, t, t)).toBe('local-unsynced');
    // локальные изменения после синхронизации, синхронизации ещё не было
    expect(analyzeCloudPull(t, null, t)).toBe('local-unsynced');
    // обе стороны менялись после последней синхронизации
    expect(analyzeCloudPull(t + 60_000, t, t + 120_000)).toBe('conflict');
    // небольшой допуск на расхождение часов в 3 секунды не считается изменением
    expect(analyzeCloudPull(t + 2_000, t, t + 2_000)).toBe('none');
  });

  it('сохраняет и читает отметку последнего локального изменения', () => {
    const mock = makeStorage();
    vi.stubGlobal('localStorage', mock);
    expect(loadLocalChange()).toBeNull();
    markLocalChange(1_760_000_123_456);
    expect(mock.getItem(LOCAL_CHANGE_KEY)).toBe('1760000123456');
    expect(loadLocalChange()).toBe(1_760_000_123_456);
    mock.setItem(LOCAL_CHANGE_KEY, 'oops');
    expect(loadLocalChange()).toBeNull();
  });
});
