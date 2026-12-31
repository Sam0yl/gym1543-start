import { dayKey } from './activity';

/** Дни недели в ISO-нумерации: 1 — понедельник, 7 — воскресенье. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface ReminderConfig {
  enabled: boolean;
  days: Weekday[];
  /** Местное время в формате HH:MM */
  time: string;
}

export const REMINDER_KEY = 'gym1543-start:reminders';
export const REMINDER_LAST_KEY = 'gym1543-start:reminder-last';

export const WEEKDAYS: { id: Weekday; short: string; label: string }[] = [
  { id: 1, short: 'Пн', label: 'понедельник' },
  { id: 2, short: 'Вт', label: 'вторник' },
  { id: 3, short: 'Ср', label: 'среда' },
  { id: 4, short: 'Чт', label: 'четверг' },
  { id: 5, short: 'Пт', label: 'пятница' },
  { id: 6, short: 'Сб', label: 'суббота' },
  { id: 7, short: 'Вс', label: 'воскресенье' },
];

export const DEFAULT_REMINDER: ReminderConfig = {
  enabled: false,
  days: [1, 3, 5, 6],
  time: '17:00',
};

/** Окно, в течение которого напоминание ещё актуально, если приложение открыли позже. */
export const REMINDER_WINDOW_MS = 3 * 60 * 60 * 1000;

function storage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function normalizeReminderTime(value: unknown): string {
  if (typeof value !== 'string') return DEFAULT_REMINDER.time;
  const m = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return DEFAULT_REMINDER.time;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min) || h < 0 || h > 23 || min < 0 || min > 59) {
    return DEFAULT_REMINDER.time;
  }
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
}

export function normalizeReminderConfig(raw: unknown): ReminderConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_REMINDER, days: [...DEFAULT_REMINDER.days] };
  const o = raw as Record<string, unknown>;
  const days = Array.isArray(o.days)
    ? Array.from(
        new Set(
          o.days
            .map((d) => Number(d))
            .filter((d): d is Weekday => Number.isInteger(d) && d >= 1 && d <= 7),
        ),
      ).sort((a, b) => a - b)
    : [...DEFAULT_REMINDER.days];
  return {
    enabled: o.enabled === true,
    days,
    time: normalizeReminderTime(o.time),
  };
}

export function loadReminderConfig(): ReminderConfig {
  const ls = storage();
  if (!ls) return { ...DEFAULT_REMINDER, days: [...DEFAULT_REMINDER.days] };
  try {
    const raw = ls.getItem(REMINDER_KEY);
    if (!raw) return { ...DEFAULT_REMINDER, days: [...DEFAULT_REMINDER.days] };
    return normalizeReminderConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_REMINDER, days: [...DEFAULT_REMINDER.days] };
  }
}

export function saveReminderConfig(config: ReminderConfig): void {
  const ls = storage();
  if (!ls) return;
  try {
    ls.setItem(REMINDER_KEY, JSON.stringify(normalizeReminderConfig(config)));
  } catch {
    // ignore
  }
}

export function loadLastReminderDate(): string | null {
  const ls = storage();
  if (!ls) return null;
  try {
    return ls.getItem(REMINDER_LAST_KEY);
  } catch {
    return null;
  }
}

export function markReminderShown(now: number = Date.now()): void {
  const ls = storage();
  if (!ls) return;
  try {
    ls.setItem(REMINDER_LAST_KEY, dayKey(now));
  } catch {
    // ignore
  }
}

/** «пн, ср, пт, сб» — компактная подпись дней. */
export function formatReminderDays(days: number[]): string {
  const set = new Set(days);
  const short = WEEKDAYS.filter((d) => set.has(d.id)).map((d) => d.short.toLowerCase());
  return short.length > 0 ? short.join(', ') : 'дни не выбраны';
}

export function formatReminderSchedule(config: ReminderConfig): string {
  return `${formatReminderDays(config.days)} в ${config.time}`;
}

/** ISO-день недели: 1 — понедельник, 7 — воскресенье. */
export function isoWeekday(now: number): Weekday {
  const d = new Date(now).getDay();
  return (d === 0 ? 7 : d) as Weekday;
}

/**
 * Пора ли показать напоминание: включено, сегодня выбранный день,
 * время наступило (в пределах окна 3 часа) и сегодня ещё не показывали.
 */
export function isReminderDue(
  config: ReminderConfig,
  now: number = Date.now(),
  lastDate: string | null = null,
): boolean {
  if (!config.enabled || config.days.length === 0) return false;
  const day = isoWeekday(now);
  if (!config.days.includes(day)) return false;
  const today = dayKey(now);
  if (lastDate === today) return false;
  const [h, m] = normalizeReminderTime(config.time).split(':').map(Number);
  const d = new Date(now);
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0).getTime();
  const diff = now - target;
  return diff >= 0 && diff <= REMINDER_WINDOW_MS;
}
