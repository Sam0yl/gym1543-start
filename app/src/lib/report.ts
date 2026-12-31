import { MOCKS } from '../data/mocks';
import type { AppState } from '../data/types';
import { dayKey } from './activity';
import { buildDynamics } from './history';
import { activeJournalEntries, resolvedJournalEntries } from './journal';
import { computeMastery } from './mastery';
import { scoreMock } from './mock';
import { dueReviewItems } from './review';
import { loadTiming } from './timing';

export interface WeeklyReport {
  from: number;
  to: number;
  name: string;
  track: string;
  activeDays: number;
  totalActiveDays: number;
  streak: number;
  bestStreak: number;
  solvedPractice: number;
  practiceTouched: number;
  newErrors: number;
  resolvedErrors: number;
  activeErrors: number;
  dueReviews: number;
  mocks: { id: string; title: string; score: number; max: number; pct: number; date: number }[];
  oralPassed: number;
  oralTotal: number;
  timeTotalSec: number;
  timeCount: number;
  avgTimeSec: number;
  dictationsDone: number;
  theoryMastered: number;
  masteryAvg: number;
  history: {
    attempts: number;
    minutes: number;
    cleanShare: number;
    activeDays: number;
  };
  weak: { skillId: string; title: string; mastery: number }[];
  strong: { skillId: string; title: string; mastery: number }[];
  recommendations: string[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

function keyToTs(key: string): number | null {
  const m = key.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

/** Недельный отчёт родителю: что сделано за 7 дней, где проседает, что дальше. */
export function buildWeeklyReport(state: AppState, now: number = Date.now()): WeeklyReport {
  const to = now;
  const from = now - 7 * DAY_MS;
  const inWindow = (ts: number | null | undefined): ts is number =>
    typeof ts === 'number' && ts >= from && ts <= to + 60_000;

  const days = new Set<string>();
  const addDay = (ts: number | null | undefined) => {
    if (inWindow(ts)) days.add(dayKey(ts));
  };

  for (const a of Object.values(state.practice.attempts)) addDay(a.updatedAt);
  for (const e of Object.values(state.journal.entries)) {
    addDay(e.lastWrongAt);
    addDay(e.resolvedAt);
    addDay(e.createdAt);
  }
  for (const a of Object.values(state.mocks.attempts)) {
    addDay(a.finishedAt);
    addDay(a.startedAt);
  }
  for (const a of state.oral.history) addDay(a.date);
  addDay(state.diagnostic.finishedAt);
  addDay(state.tutor.startedAt);
  if (state.activity.lastDate) addDay(keyToTs(state.activity.lastDate));

  const attempts = Object.values(state.practice.attempts);
  const solvedPractice = attempts.filter((a) => a.solved && inWindow(a.updatedAt)).length;
  const practiceTouched = attempts.filter((a) => inWindow(a.updatedAt)).length;

  const entries = Object.values(state.journal.entries);
  const newErrors = entries.filter((e) => inWindow(e.createdAt) || inWindow(e.lastWrongAt)).length;
  const resolvedErrors = resolvedJournalEntries(state.journal.entries).filter((e) =>
    inWindow(e.resolvedAt),
  ).length;
  const activeErrors = activeJournalEntries(state.journal.entries).length;

  const mocks = MOCKS.flatMap((m) => {
    const a = state.mocks.attempts[m.id];
    if (!a || a.phase !== 'done') return [];
    const when = a.finishedAt ?? a.startedAt;
    if (!inWindow(when)) return [];
    const res = scoreMock(m, a);
    return [
      {
        id: m.id,
        title: m.title,
        score: res.score,
        max: res.max,
        pct: res.pct,
        date: when,
      },
    ];
  }).sort((a, b) => a.date - b.date);

  const oralInWindow = state.oral.history.filter((o) => inWindow(o.date));
  const oralPassed = oralInWindow.filter((o) => o.passed).length;

  const mastery = computeMastery(state, now);
  const sorted = [...mastery.skills].sort((a, b) => a.mastery - b.mastery);
  const weak = sorted
    .filter((s) => s.mastery < 80)
    .slice(0, 3)
    .map((s) => ({ skillId: s.skillId, title: s.title, mastery: s.mastery }));
  const strong = [...sorted]
    .reverse()
    .filter((s) => s.mastery > 0)
    .slice(0, 3)
    .map((s) => ({ skillId: s.skillId, title: s.title, mastery: s.mastery }));

  const dueReviews = dueReviewItems(state.review.items, now).length;
  const dynamics = buildDynamics(state, now);
  const timing = loadTiming();
  const avgTimeSec = timing.count > 0 ? Math.round(timing.totalSec / timing.count) : 0;
  let dictationsDone = 0;
  let theoryMastered = 0;
  try {
    if (typeof localStorage !== 'undefined') {
      const r = JSON.parse(localStorage.getItem('gym1543-start:russian') || '{}') as {
        dictations?: Record<string, unknown>;
      };
      dictationsDone = r.dictations ? Object.keys(r.dictations).length : 0;
      const t = JSON.parse(localStorage.getItem('gym1543-start:theory') || '{}') as Record<
        string,
        { mastered?: boolean }
      >;
      theoryMastered = Object.values(t).filter((v) => v && v.mastered).length;
    }
  } catch {
    // ignore
  }

  const recommendations: string[] = [];
  if (weak.length > 0) {
    recommendations.push(
      `Слабые темы недели: ${weak.map((w) => `${w.title} (${w.mastery}%)`).join(', ')}. Начни с модуля «${weak[0].title}» в режиме репетитора.`,
    );
  } else {
    recommendations.push('Все темы не ниже 80% — поддерживай форму пробниками и повторением.');
  }
  if (activeErrors > 0) {
    recommendations.push(`В журнале ошибок ${activeErrors} неразобранных задач — закрой их через «Журнал ошибок».`);
  }
  if (mocks.length === 0) {
    recommendations.push('За неделю не было пробника — напиши один вариант с таймером (120 минут) и разбери ошибки.');
  } else {
    const best = mocks.reduce((a, b) => (b.pct > a.pct ? b : a));
    if (best.pct < 70) {
      recommendations.push(`Лучший пробник недели — ${Math.round(best.pct)}% (${best.title}). Разбери каждую ошибку и пересдай.`);
    } else {
      recommendations.push(`Пробники идут уверенно: лучший результат недели — ${Math.round(best.pct)}%.`);
    }
  }
  if (oralInWindow.length === 0) {
    recommendations.push('Запланируй устный экзамен с записью: рассказ вслух находит пробелы в понимании.');
  } else if (oralPassed < oralInWindow.length) {
    recommendations.push('Есть несданный устный билет — повтори эталон и пересдай.');
  }
  if (dueReviews > 0) {
    recommendations.push(`Сегодня пора повторить ${dueReviews} задач(и) — интервальное повторение не даст забыть материал.`);
  }

  return {
    from,
    to,
    name: state.profile.name.trim(),
    track:
      state.profile.track === 'math'
        ? 'математический класс'
        : state.profile.track === 'physchem'
          ? 'физико-химический класс'
          : 'математический и физико-химический классы',
    activeDays: days.size,
    totalActiveDays: state.activity.totalDays,
    streak: state.activity.streak,
    bestStreak: state.activity.bestStreak,
    solvedPractice,
    practiceTouched,
    newErrors,
    resolvedErrors,
    activeErrors,
    dueReviews,
    mocks,
    oralPassed,
    oralTotal: oralInWindow.length,
    timeTotalSec: timing.totalSec,
    timeCount: timing.count,
    avgTimeSec,
    dictationsDone,
    theoryMastered,
    masteryAvg: mastery.average,
    history: {
      attempts: dynamics.attempts7,
      minutes: dynamics.minutes7,
      cleanShare: dynamics.cleanShare,
      activeDays: dynamics.activeDays7,
    },
    weak,
    strong,
    recommendations,
  };
}

function esc(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Автономный HTML-отчёт для печати/PDF и отправки родителю. */
export function buildReportHtml(r: WeeklyReport): string {
  const mockRows =
    r.mocks.length > 0
      ? r.mocks
          .map(
            (m) =>
              `<tr><td>${esc(m.title)}</td><td>${esc(fmtDate(m.date))}</td><td><b>${String(m.score).replace('.', ',')} из ${m.max}</b></td><td>${Math.round(m.pct)}%</td></tr>`,
          )
          .join('')
      : '<tr><td colspan="4">Пробников за неделю не было</td></tr>';
  const weakRows =
    r.weak.length > 0
      ? r.weak
          .map((w) => `<tr><td>${esc(w.title)}</td><td>${w.mastery}%</td></tr>`)
          .join('')
      : '<tr><td colspan="2">Слабых тем нет — все навыки ≥ 80%</td></tr>';
  const strongRows =
    r.strong.length > 0
      ? r.strong
          .map((s) => `<tr><td>${esc(s.title)}</td><td>${s.mastery}%</td></tr>`)
          .join('')
      : '<tr><td colspan="2">Пока нет данных</td></tr>';
  const recs = r.recommendations.map((x) => `<li>${esc(x)}</li>`).join('');

  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Недельный отчёт · 1543 · Старт</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; color: #1c2333; margin: 0; padding: 28px; background: #fff; line-height: 1.45; }
  .wrap { max-width: 820px; margin: 0 auto; }
  .eyebrow { text-transform: uppercase; letter-spacing: .08em; font-size: 11px; color: #6b7280; font-weight: 700; }
  h1 { font-size: 26px; margin: 6px 0 4px; }
  h2 { font-size: 17px; margin: 26px 0 8px; border-bottom: 2px solid #e5e7eb; padding-bottom: 4px; }
  .meta { color: #4b5563; font-size: 13px; margin-bottom: 18px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 14px 0; }
  .kpi { border: 1px solid #e5e7eb; border-radius: 10px; padding: 10px 12px; background: #f9fafb; }
  .kpi b { display: block; font-size: 22px; }
  .kpi span { font-size: 11px; color: #6b7280; text-transform: uppercase; letter-spacing: .04em; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; margin-top: 6px; }
  th, td { text-align: left; border-bottom: 1px solid #e5e7eb; padding: 6px 8px; }
  th { background: #f3f4f6; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: #374151; }
  ul { margin: 6px 0 0; padding-left: 20px; }
  li { margin-bottom: 6px; }
  .foot { margin-top: 28px; font-size: 11px; color: #6b7280; border-top: 1px solid #e5e7eb; padding-top: 8px; }
  @media print { body { padding: 0; } .kpi { background: #fff; } }
</style>
</head>
<body>
<div class="wrap">
  <div class="eyebrow">1543 · Старт · недельный отчёт родителю</div>
  <h1>${r.name ? `${esc(r.name)}: ` : ''}итоги недели</h1>
  <div class="meta">Период: ${esc(fmtDate(r.from))} — ${esc(fmtDate(r.to))} · Подготовка: ${esc(r.track)}</div>
  <div class="grid">
    <div class="kpi"><b>${r.activeDays}</b><span>активных дней из 7</span></div>
    <div class="kpi"><b>${r.solvedPractice}</b><span>решено аналогов</span></div>
    <div class="kpi"><b>${r.masteryAvg}%</b><span>среднее мастерство</span></div>
    <div class="kpi"><b>${r.streak}</b><span>серия дней</span></div>
  </div>
  <h2>Динамика недели</h2>
  <table><tbody>
    <tr><td>Попыток в тренажёре за 7 дней</td><td><b>${r.history.attempts}</b></td></tr>
    <tr><td>Время за задачами за 7 дней</td><td><b>${r.history.minutes > 0 ? `${r.history.minutes} мин` : '—'}</b></td></tr>
    <tr><td>Решений без подсказок</td><td><b>${r.history.attempts > 0 ? `${r.history.cleanShare}%` : '—'}</b></td></tr>
    <tr><td>Активных дней по истории</td><td><b>${r.history.activeDays} из 7</b></td></tr>
  </tbody></table>
  <h2>Пробники за неделю</h2>
  <table><thead><tr><th>Вариант</th><th>Дата</th><th>Результат</th><th>Процент</th></tr></thead><tbody>${mockRows}</tbody></table>
  <h2>Практика и ошибки</h2>
  <table><tbody>
    <tr><td>Задач тренажёра затронуто за неделю</td><td><b>${r.practiceTouched}</b></td></tr>
    <tr><td>Новых ошибок в журнале</td><td><b>${r.newErrors}</b></td></tr>
    <tr><td>Разобрано ошибок</td><td><b>${r.resolvedErrors}</b></td></tr>
    <tr><td>Осталось в работе</td><td><b>${r.activeErrors}</b></td></tr>
    <tr><td>Устных билетов сдано</td><td><b>${r.oralPassed} из ${r.oralTotal}</b></td></tr>
    <tr><td>Повторений на сегодня</td><td><b>${r.dueReviews}</b></td></tr>
    <tr><td>Среднее время решения задачи</td><td><b>${r.avgTimeSec > 0 ? `${Math.floor(r.avgTimeSec / 60)} мин ${r.avgTimeSec % 60} с` : '—'}</b></td></tr>
    <tr><td>Всего времени в тренажёре</td><td><b>${r.timeTotalSec > 0 ? `${Math.round(r.timeTotalSec / 60)} мин` : '—'}</b></td></tr>
    <tr><td>Аудио-диктантов проверено</td><td><b>${r.dictationsDone}</b></td></tr>
    <tr><td>Карточек теории усвоено</td><td><b>${r.theoryMastered}</b></td></tr>
  </tbody></table>
  <h2>Слабые темы</h2>
  <table><thead><tr><th>Навык</th><th>Мастерство</th></tr></thead><tbody>${weakRows}</tbody></table>
  <h2>Сильные стороны</h2>
  <table><thead><tr><th>Навык</th><th>Мастерство</th></tr></thead><tbody>${strongRows}</tbody></table>
  <h2>Что делать дальше</h2>
  <ul>${recs}</ul>
  <div class="foot">Отчёт сформирован автоматически приложением «1543 · Старт» на устройстве ученика. Данные не передаются в интернет.</div>
</div>
</body>
</html>`;
}
