import { useMemo, useState } from 'react';
import type { AppState } from '../data/types';
import { downloadTextFile } from '../lib/backup';
import { buildReportHtml, buildWeeklyReport } from '../lib/report';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconCheck,
  IconClock,
  IconFlag,
  IconList,
  IconPen,
  IconTarget,
} from './Icons';

function pctStr(v: number): string {
  return `${Math.round(v)}%`;
}

export function Report({
  state,
  backLabel,
  onBack,
}: {
  state: AppState;
  backLabel: string;
  onBack: () => void;
}) {
  const [msg, setMsg] = useState<string | null>(null);
  const report = useMemo(() => buildWeeklyReport(state, Date.now()), [state]);
  const html = useMemo(() => buildReportHtml(report), [report]);

  const fromLabel = new Date(report.from).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
  });
  const toLabel = new Date(report.to).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  function handleDownload() {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const name = `1543-report-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.html`;
    downloadTextFile(name, html, 'text/html;charset=utf-8');
    setMsg(`Отчёт скачан: ${name}. Его можно открыть в браузере, распечатать или отправить родителю.`);
  }

  function handleOpen() {
    const w = window.open('', '_blank');
    if (!w) {
      setMsg('Браузер заблокировал новое окно — скачай отчёт файлом.');
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow report">
        <section className="hero compact">
          <span className="eyebrow">Недельный отчёт родителю</span>
          <h1 className="display h2">
            {report.name ? `${report.name}: ` : ''}итоги недели
          </h1>
          <p className="lead">
            Период: {fromLabel} — {toLabel}. Подготовка:{' '}
            {report.track}. Отчёт собирается на устройстве из реальных данных
            приложения — без облака и регистрации.
          </p>
        </section>

        <div className="report-kpis">
          <div className="card card-pad report-kpi">
            <IconClock size={18} />
            <b>{report.activeDays}</b>
            <span>активных дней из 7</span>
          </div>
          <div className="card card-pad report-kpi">
            <IconCheck size={18} />
            <b>{report.solvedPractice}</b>
            <span>решено аналогов</span>
          </div>
          <div className="card card-pad report-kpi">
            <IconTarget size={18} />
            <b>{pctStr(report.masteryAvg)}</b>
            <span>среднее мастерство</span>
          </div>
          <div className="card card-pad report-kpi">
            <IconPen size={18} />
            <b>{report.streak}</b>
            <span>серия дней (лучшая {report.bestStreak})</span>
          </div>
        </div>

        <section className="card card-pad report-section">
          <h2 className="card-title">
            <IconClock size={18} /> Динамика недели
          </h2>
          <ul className="report-list">
            <li>
              <span>Попыток в тренажёре за 7 дней</span>
              <b>{report.history.attempts}</b>
            </li>
            <li>
              <span>Время за задачами за 7 дней</span>
              <b>{report.history.minutes > 0 ? `${report.history.minutes} мин` : '—'}</b>
            </li>
            <li>
              <span>Решений без подсказок</span>
              <b>{report.history.attempts > 0 ? `${report.history.cleanShare}%` : '—'}</b>
            </li>
            <li>
              <span>Активных дней по истории</span>
              <b>{report.history.activeDays} из 7</b>
            </li>
          </ul>
        </section>

        <section className="card card-pad report-section">
          <h2 className="card-title">
            <IconList size={18} /> Пробники за неделю
          </h2>
          {report.mocks.length === 0 ? (
            <p className="muted">Пробников за неделю не было — стоит написать один с таймером.</p>
          ) : (
            <ul className="report-list">
              {report.mocks.map((m) => (
                <li key={m.id}>
                  <span>{m.title}</span>
                  <b>
                    {String(m.score).replace('.', ',')} из {m.max} · {pctStr(m.pct)}
                  </b>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card card-pad report-section">
          <h2 className="card-title">
            <IconFlag size={18} /> Практика и ошибки
          </h2>
          <ul className="report-list">
            <li>
              <span>Задач тренажёра затронуто за неделю</span>
              <b>{report.practiceTouched}</b>
            </li>
            <li>
              <span>Новых ошибок в журнале</span>
              <b>{report.newErrors}</b>
            </li>
            <li>
              <span>Разобрано ошибок</span>
              <b>{report.resolvedErrors}</b>
            </li>
            <li>
              <span>Осталось в работе</span>
              <b>{report.activeErrors}</b>
            </li>
            <li>
              <span>Устных билетов сдано</span>
              <b>
                {report.oralPassed} из {report.oralTotal}
              </b>
            </li>
            <li>
              <span>Повторений на сегодня</span>
              <b>{report.dueReviews}</b>
            </li>
            <li>
              <span>Среднее время решения задачи</span>
              <b>
                {report.avgTimeSec > 0
                  ? `${Math.floor(report.avgTimeSec / 60)} мин ${report.avgTimeSec % 60} с`
                  : '—'}
              </b>
            </li>
            <li>
              <span>Всего времени в тренажёре</span>
              <b>{report.timeTotalSec > 0 ? `${Math.round(report.timeTotalSec / 60)} мин` : '—'}</b>
            </li>
            <li>
              <span>Аудио-диктантов проверено</span>
              <b>{report.dictationsDone}</b>
            </li>
            <li>
              <span>Карточек теории усвоено</span>
              <b>{report.theoryMastered}</b>
            </li>
          </ul>
        </section>

        <div className="report-two">
          <section className="card card-pad report-section">
            <h2 className="card-title">Слабые темы</h2>
            {report.weak.length === 0 ? (
              <p className="muted">Все навыки ≥ 80% — слабых тем нет.</p>
            ) : (
              <ul className="report-list">
                {report.weak.map((w) => (
                  <li key={w.skillId}>
                    <span>{w.title}</span>
                    <b>{w.mastery}%</b>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card card-pad report-section">
            <h2 className="card-title">Сильные стороны</h2>
            {report.strong.length === 0 ? (
              <p className="muted">Пока нет данных.</p>
            ) : (
              <ul className="report-list">
                {report.strong.map((s) => (
                  <li key={s.skillId}>
                    <span>{s.title}</span>
                    <b>{s.mastery}%</b>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="card card-pad report-section">
          <h2 className="card-title">Что делать дальше</h2>
          <ul className="report-recs">
            {report.recommendations.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </section>

        <div className="btn-row report-actions">
          <button className="btn btn-primary" onClick={handleDownload}>
            Скачать отчёт (HTML)
          </button>
          <button className="btn btn-secondary" onClick={handleOpen}>
            Открыть для печати
          </button>
        </div>
        {msg && (
          <p className="today-data-msg" role="status">
            {msg}
          </p>
        )}
      </main>
    </div>
  );
}
