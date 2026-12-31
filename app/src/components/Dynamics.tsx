import { useMemo } from 'react';
import type { AppState } from '../data/types';
import { buildDynamics } from '../lib/history';
import { buildTutorPlan } from '../lib/tutor';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconFlag,
  IconList,
  IconPen,
  IconSpark,
  IconTarget,
} from './Icons';

function fmtDate(ts: number): string {
  return new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
}

/** Экран «Динамика»: неделя, минуты, самостоятельность, тренд пробников и фокус. */
export function Dynamics({
  state,
  backLabel,
  onBack,
  onOpenTutor,
  onOpenReport,
}: {
  state: AppState;
  backLabel: string;
  onBack: () => void;
  onOpenTutor: () => void;
  onOpenReport: () => void;
}) {
  const now = Date.now();
  const dyn = useMemo(() => buildDynamics(state, now), [state, now]);
  const tutorPlan = useMemo(() => buildTutorPlan(state), [state]);
  const nextModule = tutorPlan.current;
  const maxAttempts = Math.max(1, ...dyn.week.map((d) => d.attempts));
  const lastMock = dyn.mockTrend[dyn.mockTrend.length - 1];
  const deltaLabel =
    dyn.mockDelta === null
      ? null
      : dyn.mockDelta > 0
        ? `+${dyn.mockDelta}% к первому пробнику`
        : dyn.mockDelta < 0
          ? `${dyn.mockDelta}% к первому пробнику`
          : 'без изменений';

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow dynamics">
        <section className="hero compact">
          <span className="eyebrow">Динамика · последние 7 дней</span>
          <h1 className="display h2">Видно, что растёт</h1>
          <p className="lead">
            Короткая сводка для ученика и родителя: сколько занимались, насколько
            самостоятельно решали и как меняются пробники. Данные хранятся только
            на этом устройстве.
          </p>
        </section>

        <div className="dyn-kpis">
          <section className="card card-pad dyn-kpi">
            <span className="dyn-kpi-icon">
              <IconCheck size={19} />
            </span>
            <b>{dyn.attempts7}</b>
            <span>попыток за 7 дней</span>
            <small>
              {dyn.activeDays7} {plural(dyn.activeDays7, 'активный день', 'активных дня', 'активных дней')} из 7
            </small>
          </section>
          <section className="card card-pad dyn-kpi">
            <span className="dyn-kpi-icon">
              <IconClock size={19} />
            </span>
            <b>{dyn.minutes7} мин</b>
            <span>время за задачами</span>
            <small>
              {dyn.attempts7 === 0
                ? 'начни с одной задачи'
                : dyn.minutes7 > 0
                  ? `≈ ${Math.max(1, Math.round(dyn.minutes7 / Math.max(1, dyn.activeDays7)))} мин в активный день`
                  : 'меньше минуты за неделю'}
            </small>
          </section>
          <section className="card card-pad dyn-kpi">
            <span className="dyn-kpi-icon">
              <IconSpark size={19} />
            </span>
            <b>{dyn.attempts7 > 0 ? `${dyn.cleanShare}%` : '—'}</b>
            <span>решено без подсказок</span>
            <small>
              {dyn.attempts7 > 0 ? `${dyn.clean7} из ${dyn.attempts7} попыток` : 'пока нет попыток'}
            </small>
          </section>
          <section className="card card-pad dyn-kpi">
            <span className="dyn-kpi-icon">
              <IconPen size={19} />
            </span>
            <b>{lastMock ? `${String(lastMock.score).replace('.', ',')} из ${lastMock.max}` : '—'}</b>
            <span>последний пробник</span>
            <small>
              {lastMock
                ? `${Math.round(lastMock.pct)}%${deltaLabel ? ` · ${deltaLabel}` : ''}`
                : 'пробник ещё не написан'}
            </small>
          </section>
        </div>

        <section className="card card-pad dyn-section">
          <div className="dyn-section-head">
            <h2 className="card-title">
              <IconList size={18} /> Активность по дням
            </h2>
            <span className="muted small">высота столбика — число попыток</span>
          </div>
          <div className="dyn-chart" role="img" aria-label="Активность по дням за неделю">
            {dyn.week.map((d) => {
              const h = d.attempts === 0 ? 0 : Math.max(10, Math.round((d.attempts / maxAttempts) * 100));
              return (
                <div className="dyn-day" key={d.date} title={`${d.date}: ${d.attempts} попыток, ${d.minutes} мин`}>
                  <span className="dyn-day-value">{d.attempts > 0 ? d.attempts : ''}</span>
                  <div className="dyn-bar-track">
                    <div className="dyn-bar" style={{ height: `${h}%` }} />
                  </div>
                  <span className="dyn-day-label">{d.label}</span>
                  <span className="dyn-day-min">{d.minutes > 0 ? `${d.minutes} мин` : '—'}</span>
                </div>
              );
            })}
          </div>
        </section>

        <div className="dyn-two">
          <section className="card card-pad dyn-section">
            <h2 className="card-title">
              <IconTarget size={18} /> Слабые темы
            </h2>
            {dyn.weak.length === 0 ? (
              <p className="muted">Все навыки не ниже 80% — поддерживай форму пробниками и повторением.</p>
            ) : (
              <ul className="dyn-weak">
                {dyn.weak.map((w) => (
                  <li key={w.skillId}>
                    <div className="dyn-weak-head">
                      <span>{w.title}</span>
                      <b>{w.mastery}%</b>
                    </div>
                    <div className="progress">
                      <div className="progress-bar" style={{ width: `${w.mastery}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card card-pad dyn-section">
            <h2 className="card-title">
              <IconPen size={18} /> Пробники в динамике
            </h2>
            {dyn.mockTrend.length === 0 ? (
              <p className="muted">Пробников пока нет. Напиши один вариант с таймером — результат появится здесь.</p>
            ) : (
              <ul className="dyn-mocks">
                {dyn.mockTrend.map((m) => (
                  <li key={`${m.mockId}-${m.at}`}>
                    <div className="dyn-mock-head">
                      <span>{m.title}</span>
                      <b>{Math.round(m.pct)}%</b>
                    </div>
                    <div className="progress">
                      <div className="progress-bar" style={{ width: `${Math.max(2, m.pct)}%` }} />
                    </div>
                    <span className="muted small">
                      {fmtDate(m.at)} · {String(m.score).replace('.', ',')} из {m.max}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <section className="card card-pad dyn-focus">
          <div className="today-data-head">
            <div className="today-side-icon">
              <IconFlag size={20} />
            </div>
            <div>
              <span className="eyebrow">Фокус на следующую неделю</span>
              <h2>
                {nextModule
                  ? `Модуль «${nextModule.lesson.title}»`
                  : 'Поддерживать форму и закрывать ошибки'}
              </h2>
              <p>
                {dyn.weak.length > 0
                  ? `Сначала подтяни: ${dyn.weak.map((w) => w.title).join(', ')}. Затем — один полный пробник с таймером и разбор ошибок.`
                  : 'Слабых тем нет: один полный пробник с таймером, повторение ошибок и устный билет.'}
              </p>
            </div>
          </div>
          <div className="btn-row">
            <button className="btn btn-primary" onClick={onOpenTutor}>
              {nextModule ? 'Открыть мой план' : 'Мой план'} <IconArrowRight size={18} />
            </button>
            <button className="btn btn-secondary" onClick={onOpenReport}>
              Недельный отчёт родителю
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
