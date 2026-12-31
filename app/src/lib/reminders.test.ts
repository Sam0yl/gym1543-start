import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReminderConfig } from './reminders';
import {
  DEFAULT_REMINDER,
  formatReminderDays,
  formatReminderSchedule,
  isReminderDue,
  loadReminderConfig,
  normalizeReminderConfig,
  normalizeReminderTime,
  REMINDER_KEY,
  saveReminderConfig,
} from './reminders';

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

describe('напоминания о занятиях', () => {
  // 15 марта 2027 — понедельник
  const MON_17 = new Date(2027, 2, 15, 17, 0, 0).getTime();

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('нормализует время, дни и конфиг из мусора', () => {
    expect(normalizeReminderTime('9:05')).toBe('09:05');
    expect(normalizeReminderTime('25:00')).toBe(DEFAULT_REMINDER.time);
    expect(normalizeReminderTime('abc')).toBe(DEFAULT_REMINDER.time);
    const cfg = normalizeReminderConfig({ enabled: true, days: [6, 1, 1, 9, '3'], time: '8:30' });
    expect(cfg).toEqual({ enabled: true, days: [1, 3, 6], time: '08:30' });
    expect(normalizeReminderConfig(null).enabled).toBe(false);
  });

  it('форматирует расписание по-русски', () => {
    expect(formatReminderDays([1, 3, 5, 6])).toBe('пн, ср, пт, сб');
    expect(formatReminderDays([])).toBe('дни не выбраны');
    expect(formatReminderSchedule({ enabled: true, days: [1, 3, 5, 6], time: '17:00' })).toBe(
      'пн, ср, пт, сб в 17:00',
    );
  });

  it('пора ли напоминать: день, время, окно 3 часа и отметка «сегодня уже было»', () => {
    const cfg: ReminderConfig = { enabled: true, days: [1, 3, 5, 6], time: '17:00' };
    expect(isReminderDue(cfg, MON_17, null)).toBe(true);
    expect(isReminderDue(cfg, MON_17 - 60_000, null)).toBe(false); // 16:59
    expect(isReminderDue(cfg, MON_17 + 2 * 3600_000, null)).toBe(true); // 19:00
    expect(isReminderDue(cfg, MON_17 + 3 * 3600_000, null)).toBe(true); // ровно 3 часа
    expect(isReminderDue(cfg, MON_17 + 3 * 3600_000 + 1000, null)).toBe(false);
    expect(isReminderDue(cfg, MON_17, '2027-03-15')).toBe(false); // уже показали сегодня
    expect(isReminderDue(cfg, MON_17, '2027-03-14')).toBe(true);
    expect(isReminderDue(cfg, MON_17, null)).toBe(true);
    // вторник — не выбран
    expect(isReminderDue(cfg, new Date(2027, 2, 16, 17, 0).getTime(), null)).toBe(false);
    // выключено или дни пустые
    expect(isReminderDue({ ...cfg, enabled: false }, MON_17, null)).toBe(false);
    expect(isReminderDue({ ...cfg, days: [] }, MON_17, null)).toBe(false);
  });

  it('сохраняет и загружает настройку, устойчив к повреждённому JSON', () => {
    const mock = makeStorage();
    vi.stubGlobal('localStorage', mock);
    expect(loadReminderConfig()).toEqual(DEFAULT_REMINDER);
    saveReminderConfig({ enabled: true, days: [2, 4], time: '18:30' });
    expect(JSON.parse(mock.getItem(REMINDER_KEY) || '{}')).toEqual({
      enabled: true,
      days: [2, 4],
      time: '18:30',
    });
    expect(loadReminderConfig()).toEqual({ enabled: true, days: [2, 4], time: '18:30' });
    mock.setItem(REMINDER_KEY, 'not json');
    expect(loadReminderConfig()).toEqual(DEFAULT_REMINDER);
  });
});
