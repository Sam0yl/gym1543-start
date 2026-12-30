function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Локальное время для iCalendar (без Z — «плавающее» время устройства) */
function fmtLocal(d: Date): string {
  return (
    `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}` +
    `T${pad2(d.getHours())}${pad2(d.getMinutes())}00`
  );
}

function fmtUtc(d: Date): string {
  return (
    `${d.getUTCFullYear()}${pad2(d.getUTCMonth() + 1)}${pad2(d.getUTCDate())}` +
    `T${pad2(d.getUTCHours())}${pad2(d.getUTCMinutes())}${pad2(d.getUTCSeconds())}Z`
  );
}

/**
 * Напоминание для календаря: 4 занятия в неделю (пн, ср, пт, сб) по 45 минут,
 * 16 повторений (4 недели). Начало — ближайший подходящий день после сегодняшнего.
 */
export function buildReminderIcs(now: number = Date.now()): string {
  const days = [1, 3, 5, 6]; // пн, ср, пт, сб
  const start = new Date(now);
  start.setDate(start.getDate() + 1);
  start.setHours(17, 0, 0, 0);
  for (let i = 0; i < 7; i++) {
    if (days.includes(start.getDay())) break;
    start.setDate(start.getDate() + 1);
  }
  const end = new Date(start.getTime() + 45 * 60 * 1000);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//1543 Start//Preparation Plan//RU',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:gym1543-reminder-${now}@local`,
    `DTSTAMP:${fmtUtc(new Date(now))}`,
    `DTSTART:${fmtLocal(start)}`,
    `DTEND:${fmtLocal(end)}`,
    'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR,SA;COUNT=16',
    'SUMMARY:Занятие: подготовка к экзамену в 1543',
    'DESCRIPTION:45–60 минут: повторение, урок, практика, разбор ошибок. Приложение: https://sam0yl.github.io/gym1543-start/',
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Пора заниматься (1543 Старт)',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}
