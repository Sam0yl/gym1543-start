import type { AppState } from '../data/types';
import { currentStreak } from '../lib/activity';
import { daysUntilExam } from '../lib/examPlan';
import type { TodayAction, TodayPlan, TodayStep } from '../lib/today';
import {
  IconArrowRight,
  IconBook,
  IconCheck,
  IconClock,
  IconRefresh,
  IconSpark,
  IconTarget,
  IconX,
} from './Icons';
import { HubHeader, TabBar } from './TabBar';
import type { TabId } from './TabBar';

function stepLabel(kind: TodayStep['kind']): string {
  if (kind === 'review') return 'Повторение';
  if (kind === 'learn') return 'Обучение';
  if (kind === 'extra') return 'Закрепление';
  if (kind === 'errors') return 'Работа над ошибками';
  return 'Недельная цель';
}

function stepIcon(step: TodayStep) {
  if (step.done) return <IconCheck size={18} />;
  if (step.kind === 'review') return <IconRefresh size={18} />;
  if (step.kind === 'learn') return <IconBook size={18} />;
  if (step.kind === 'errors') return <IconX size={18} />;
  if (step.kind === 'exam') return <IconClock size={18} />;
  return <IconTarget size={18} />;
}

/**
 * Главный экран после диагностики: один большой следующий шаг
 * и компактный чек-лист остальных дел. Статистика и служебные блоки — в других вкладках.
 */
export function Today({
  state,
  plan,
  onAction,
  onNavigate,
  onOpenSettings,
}: {
  state: AppState;
  plan: TodayPlan;
  onAction: (action: TodayAction) => void;
  onNavigate: (tab: TabId) => void;
  onOpenSettings: () => void;
}) {
  const name = state.profile.name.trim();
  const todayLabel = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const pct = plan.total ? (plan.doneCount / plan.total) * 100 : 0;
  const completed = state.diagnostic.completed;
  const examDays = daysUntilExam(state.profile.examDate);
  const streak = currentStreak(state.activity);
  const nextIndex = plan.steps.findIndex((s) => !s.done);
  const nextStep = nextIndex >= 0 ? plan.steps[nextIndex] : null;
  const otherSteps = plan.steps.filter((_, i) => i !== nextIndex);

  return (
    <div className="screen with-tabbar hub">
      <HubHeader>
        <button className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
          Настройки
        </button>
      </HubHeader>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Сегодня · {todayLabel}</span>
          <h1 className="display h2">
            {name ? `${name}, план на сегодня` : 'План на сегодня'}
          </h1>
          <p className="lead">
            {completed
              ? 'Сделай следующий шаг — остальное по порядку. 45–60 минут в день.'
              : 'Сначала — входная диагностика: она проверит 17 навыков и построит персональный план обучения.'}
          </p>
          {completed && (
            <div className="meta-row">
              <span className="meta-chip">
                <IconSpark size={16} /> серия: {streak}{' '}
                {plural(streak, 'день', 'дня', 'дней')}
              </span>
              <span className="meta-chip">
                <IconClock size={16} /> до экзамена: {examDays}{' '}
                {plural(examDays, 'день', 'дня', 'дней')}
              </span>
            </div>
          )}
        </section>

        <div className="today-steps">
          {nextStep ? (
            <section className="card card-pad today-step today-focus" key={nextStep.id}>
              <div className="today-step-head">
                <div className="today-step-icon">{stepIcon(nextStep)}</div>
                <div className="today-step-body">
                  <span className="eyebrow">
                    Сейчас · шаг {nextIndex + 1} из {plan.total} · {stepLabel(nextStep.kind)}
                  </span>
                  <h2>{nextStep.title}</h2>
                  <p>{nextStep.detail}</p>
                </div>
              </div>
              {nextStep.action && (
                <div className="today-focus-actions">
                  <button
                    className="btn btn-primary btn-lg btn-block today-focus-btn"
                    onClick={() => onAction(nextStep.action as TodayAction)}
                  >
                    {nextStep.button} <IconArrowRight size={20} />
                  </button>
                </div>
              )}
            </section>
          ) : (
            <section className="card card-pad today-step today-focus today-all-done">
              <span className="eyebrow">На сегодня всё</span>
              <h2>План на сегодня выполнен</h2>
              <p>Можно отдохнуть или выбрать тему в «Учёбе».</p>
              <button
                className="btn btn-primary btn-lg btn-block"
                onClick={() => onNavigate('learn')}
              >
                Перейти к учёбе <IconArrowRight size={20} />
              </button>
            </section>
          )}

          <section className="card card-pad today-list-card">
            <div className="progress-head">
              <span className="progress-title">
                Шаги на сегодня: {plan.doneCount} из {plan.total}
              </span>
              <span className="muted">{Math.round(pct)}%</span>
            </div>
            <div className="progress">
              <div className="progress-bar" style={{ width: `${pct}%` }} />
            </div>
            <ul className="today-checklist">
              {otherSteps.map((step) => (
                <li
                  className={`today-step today-check ${step.done ? 'done' : ''}`}
                  key={step.id}
                >
                  <span className="today-check-icon">
                    {step.done ? <IconCheck size={16} /> : stepIcon(step)}
                  </span>
                  <div className="today-step-body">
                    <span className="today-check-kind">{stepLabel(step.kind)}</span>
                    <b>{step.title}</b>
                    <p>{step.detail}</p>
                  </div>
                  {step.done ? (
                    <span className="today-check-status">Готово</span>
                  ) : step.action ? (
                    <button
                      className="btn btn-secondary btn-sm today-check-btn"
                      onClick={() => onAction(step.action as TodayAction)}
                    >
                      {step.button}
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
            <p className="field-hint today-list-hint">
              Отмечается само: решишь задачу, пройдёшь урок или разберёшь ошибку.
            </p>
          </section>
        </div>
      </main>
      <TabBar active="today" onNavigate={onNavigate} />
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
