import { useMemo, useState } from 'react';
import type { AppState } from '../data/types';
import type { ExamPlan as ExamPlanData } from '../lib/examPlan';
import { buildExamPlan } from '../lib/examPlan';
import { Brand } from './Brand';
import { IconArrowLeft, IconCheck, IconClock, IconInfo, IconList, IconTarget } from './Icons';

export function ExamPlan({
  state,
  onUpdateProfile,
  onOpenMocks,
  onOpenOral,
  onOpenToday,
  onOpenAdmission,
  backLabel,
  onBack,
}: {
  state: AppState;
  onUpdateProfile: (patch: Partial<AppState['profile']>) => void;
  onOpenMocks: () => void;
  onOpenOral: () => void;
  onOpenToday: () => void;
  onOpenAdmission: () => void;
  backLabel: string;
  onBack: () => void;
}) {
  const [now] = useState(() => Date.now());
  const plan: ExamPlanData = useMemo(() => buildExamPlan(state, now), [state, now]);
  const pct = Math.min(100, Math.round((plan.masteryAvg / 80) * 100));

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow exam-plan">
        <section className="hero compact">
          <span className="eyebrow">План до экзамена</span>
          <h1 className="display h2">
            {plan.daysLeft > 0
              ? `${plan.daysLeft} ${plural(plan.daysLeft, 'день', 'дня', 'дней')} до экзамена`
              : 'Экзаменационный день'}
          </h1>
          <p className="lead">
            Недельный план строится по слабым навыкам и сам подстраивается под
            оставшееся время. Отмечай шаги в «Сегодня» — план сам покажет, что
            делать на этой неделе.
          </p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconClock size={16} /> {plan.weeklyHours}
            </span>
            <span className="meta-chip">
              <IconTarget size={16} /> освоено тем {plan.masteryAvg}% из цели 80%
            </span>
          </div>
        </section>

        <section className="card card-pad exam-countdown-card">
          <div className="exam-countdown">
            <b>{plan.daysLeft}</b>
            <span>{plural(plan.daysLeft, 'день', 'дня', 'дней')} осталось</span>
          </div>
          <div className="exam-date-edit">
            <label className="field">
              <span className="field-label">Дата экзамена</span>
              <input
                className="input"
                type="date"
                value={plan.examDate}
                onChange={(e) => onUpdateProfile({ examDate: e.target.value || '2026-04-08' })}
              />
            </label>
            <div className="progress-head">
              <span className="progress-title">Готовность к цели 80%</span>
              <span className="muted">{pct}%</span>
            </div>
            <div className="progress">
              <div className="progress-bar" style={{ width: `${pct}%` }} />
            </div>
          </div>
        </section>

        <section className="card card-pad exam-weeks-card">
          <h2 className="card-title">
            <IconList size={18} /> План по неделям ({plan.weeksLeft}{' '}
            {plural(plan.weeksLeft, 'неделя', 'недели', 'недель')})
          </h2>
          <div className="exam-weeks">
            {plan.weeks.map((w) => (
              <article className="exam-week" key={w.index}>
                <div className="exam-week-head">
                  <span className="pill">Неделя {w.index}</span>
                  <span className="muted small">{w.dates}</span>
                </div>
                <p className="exam-week-goal">{w.goal}</p>
                <p className="exam-week-milestone">
                  <IconCheck size={15} /> {w.milestone}
                </p>
              </article>
            ))}
          </div>
          <div className="btn-row">
            <button className="btn btn-primary btn-sm" onClick={onOpenMocks}>
              К пробникам
            </button>
            <button className="btn btn-secondary btn-sm" onClick={onOpenOral}>
              К устным билетам
            </button>
            <button className="btn btn-ghost btn-sm" onClick={onOpenToday}>
              План на сегодня
            </button>
            <button className="btn btn-ghost btn-sm" onClick={onOpenAdmission}>
              Поступление в 1543: правила и ссылки
            </button>
          </div>
        </section>

        <section className="card card-pad exam-planb-card">
          <h2 className="card-title">
            <IconInfo size={18} /> План Б: если что-то пошло не так
          </h2>
          <ul className="report-recs">
            {plan.planB.map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </section>

        <section className="card card-pad exam-planb-card">
          <h2 className="card-title">
            <IconCheck size={18} /> Чек-лист дня экзамена
          </h2>
          <ul className="report-recs">
            <li>Заранее собери документы (паспорт/свидетельство о рождении — что требуется школе), ручки, карандаш, линейку и воду.</li>
            <li>Выйди с запасом: лучше прийти за 30–40 минут до начала и спокойно найти аудиторию.</li>
            <li>На письменной работе сначала прочитай все задачи, начни с тех, что точно умеешь, и следи за временем (около 12–15 минут на задачу).</li>
            <li>Записывай решение подробно: даже при ошибке в ответе баллы ставят за верные шаги.</li>
            <li>Оставь 10 минут на проверку вычислений и оформления ответов.</li>
            <li>На устной части говори вслух то, что пишешь: «так как…, следовательно…», и не бойся задавать уточняющие вопросы, если формулировка непонятна.</li>
          </ul>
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
