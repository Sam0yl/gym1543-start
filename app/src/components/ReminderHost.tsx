import { useEffect, useState } from 'react';
import {
  isReminderDue,
  loadLastReminderDate,
  loadReminderConfig,
  markReminderShown,
} from '../lib/reminders';
import { IconClock, IconX } from './Icons';

/**
 * Глобальный показ напоминаний о занятиях:
 * — по расписанию (пока приложение открыто), с записью «сегодня уже показали»;
 * — по кнопке «Проверить напоминание» из настроек.
 * Браузерное уведомление показываем, если разрешено; иначе — баннер внутри приложения.
 */
export function ReminderHost() {
  const [visible, setVisible] = useState(false);
  const [test, setTest] = useState(false);

  useEffect(() => {
    function show(kind: 'scheduled' | 'test') {
      setTest(kind === 'test');
      setVisible(true);
      try {
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('1543 · Старт', {
            body: 'Пора заниматься: 45 минут по плану. Один шаг — и день засчитан.',
            tag: 'gym1543-reminder',
          });
        }
      } catch {
        // уведомление в браузере недоступно — останется баннер в приложении
      }
    }

    function check() {
      const cfg = loadReminderConfig();
      const now = Date.now();
      if (isReminderDue(cfg, now, loadLastReminderDate())) {
        markReminderShown(now);
        show('scheduled');
      }
    }

    check();
    const timer = window.setInterval(check, 20000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') check();
    };
    const onTest = () => show('test');
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('gym1543:reminder-test', onTest);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('gym1543:reminder-test', onTest);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="reminder-banner" role="status" aria-live="polite">
      <span className="reminder-icon" aria-hidden="true">
        <IconClock size={20} />
      </span>
      <div className="reminder-text">
        <b>Пора заниматься</b>
        <span>
          {test
            ? 'Так будет выглядеть напоминание в выбранные дни и время.'
            : '45 минут по плану: открой «Сегодня» и сделай первый шаг.'}
        </span>
      </div>
      <button
        className="btn btn-primary btn-sm"
        onClick={() => {
          setVisible(false);
          window.location.hash = '#/today';
        }}
      >
        Открыть «Сегодня»
      </button>
      <button
        className="btn btn-ghost btn-sm reminder-close"
        aria-label="Закрыть напоминание"
        onClick={() => setVisible(false)}
      >
        <IconX size={17} />
      </button>
    </div>
  );
}
