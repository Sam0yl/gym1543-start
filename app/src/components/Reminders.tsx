import { useState } from 'react';
import {
  formatReminderSchedule,
  loadReminderConfig,
  saveReminderConfig,
  WEEKDAYS,
} from '../lib/reminders';
import type { ReminderConfig, Weekday } from '../lib/reminders';
import { IconClock } from './Icons';

type Perm = NotificationPermission | 'unsupported';

function currentPerm(): Perm {
  try {
    if (typeof Notification === 'undefined') return 'unsupported';
    return Notification.permission;
  } catch {
    return 'unsupported';
  }
}

function permLabel(perm: Perm): string {
  if (perm === 'granted') return 'разрешены';
  if (perm === 'denied') return 'запрещены в настройках браузера';
  if (perm === 'unsupported') return 'не поддерживаются браузером — покажем напоминание внутри приложения';
  return 'не запрошены';
}

/** Настройка локальных напоминаний: дни, время, разрешение и проверка. */
export function Reminders() {
  const [cfg, setCfg] = useState<ReminderConfig>(() => loadReminderConfig());
  const [perm, setPerm] = useState<Perm>(() => currentPerm());

  function update(patch: Partial<ReminderConfig>) {
    const next: ReminderConfig = { ...cfg, ...patch };
    setCfg(next);
    saveReminderConfig(next);
  }

  function toggleDay(day: Weekday) {
    const days = cfg.days.includes(day)
      ? cfg.days.filter((d) => d !== day)
      : [...cfg.days, day].sort((a, b) => a - b);
    update({ days });
  }

  async function requestPermission() {
    try {
      if (typeof Notification === 'undefined') {
        setPerm('unsupported');
        return;
      }
      const res = await Notification.requestPermission();
      setPerm(res);
    } catch {
      setPerm('unsupported');
    }
  }

  function testReminder() {
    window.dispatchEvent(new Event('gym1543:reminder-test'));
  }

  return (
    <details className="card card-pad today-data-card data-disclosure reminders">
      <summary className="data-summary">
        <span className="today-side-icon">
          <IconClock size={20} />
        </span>
        <span className="data-summary-text">
          <span className="eyebrow">Режим и привычка</span>
          <span className="data-summary-title">Напоминания о занятиях</span>
          <span className="data-summary-hint">
            {cfg.enabled ? formatReminderSchedule(cfg) : 'Выбери дни и время — напомним, пока приложение открыто'}
          </span>
        </span>
        <span className="data-chevron" aria-hidden="true" />
      </summary>
      <div className="data-body">
        <p className="data-lead">
          Занимайся 4 раза в неделю по 45–60 минут. Напоминание приходит в выбранные
          дни, пока приложение открыто в браузере или установлено как PWA; если
          приложение закрыто, браузер не сможет отправить его без сервера — для
          фоновых напоминаний добавь файл .ics в календарь (кнопка в «Данных и
          облаке»). На iPhone надёжнее именно календарь.
        </p>

        <label className="rem-check">
          <input
            type="checkbox"
            checked={cfg.enabled}
            onChange={(e) => update({ enabled: e.target.checked })}
          />
          <span>Включить напоминания</span>
        </label>

        <div className="rem-days" role="group" aria-label="Дни напоминаний">
          {WEEKDAYS.map((d) => {
            const active = cfg.days.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                className={`btn btn-sm rem-day ${active ? 'btn-primary' : 'btn-secondary'}`}
                aria-pressed={active}
                aria-label={`${d.label}${active ? ' — включено' : ''}`}
                onClick={() => toggleDay(d.id)}
              >
                {d.short}
              </button>
            );
          })}
        </div>

        <label className="field rem-time">
          <span className="field-label">Время напоминания</span>
          <input
            className="input"
            type="time"
            value={cfg.time}
            onChange={(e) => update({ time: e.target.value || '17:00' })}
          />
        </label>

        <p className="rem-status">
          <b>Уведомления:</b> {permLabel(perm)}
        </p>

        <div className="btn-row">
          <button
            className="btn btn-primary btn-sm"
            onClick={() => void requestPermission()}
            disabled={perm === 'granted' || perm === 'unsupported'}
          >
            {perm === 'granted' ? 'Уведомления разрешены' : 'Разрешить уведомления'}
          </button>
          <button className="btn btn-secondary btn-sm" onClick={testReminder}>
            Проверить напоминание
          </button>
        </div>
      </div>
    </details>
  );
}
