import { ANALOG_TASKS } from '../data/analogs';
import type { AppState } from '../data/types';
import { currentStreak } from '../lib/activity';
import { daysUntilExam } from '../lib/examPlan';
import { computeMastery } from '../lib/mastery';
import { dueReviewItems } from '../lib/review';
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
 * Главный экран после диагностики: один фокус — «что делать сегодня».
 * Служебные блоки (облако, бэкап, достижения, настройки) вынесены в другие вкладки.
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
  const dueCount = dueReviewItems(state.review.items, Date.now()).length;
  const masteryAvg = computeMastery(state).average;
  const solvedAnalogs = ANALOG_TASKS.filter((t) => state.practice.attempts[t.id]?.solved).length;
  const streak = currentStreak(state.activity);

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
              ? 'Делай шаги по порядку — начни с первого. Занимайся 4 раза в неделю по 45–60 минут.'
              : 'Сначала — входная диагностика: она проверит 17 навыков и построит персональный план обучения.'}
          </p>
          {completed && (
            <div className="meta-row">
              <span className="meta-chip">
                <IconSpark size={16} /> серия: {streak}{' '}
                {plural(streak, 'день', 'дня', 'дней')}
              </span>
              <span className="meta-chip">
                <IconRefresh size={16} /> повторить: {dueCount}
              </span>
              <span className="meta-chip">
                <IconTarget size={16} /> мастерство: {masteryAvg}%
              </span>
              <span className="meta-chip">
                <IconClock size={16} /> до экзамена: {examDays}{' '}
                {plural(examDays, 'день', 'дня', 'дней')}
              </span>
              <span className="meta-chip">
                <IconBook size={16} /> тренажёр: {solvedAnalogs}/{ANALOG_TASKS.length}
              </span>
            </div>
          )}
        </section>

        <section className="card card-pad today-progress-card">
          <div className="progress-head">
            <span className="progress-title">
              Шаги на сегодня: {plan.doneCount} из {plan.total}
            </span>
            <span className="muted">{Math.round(pct)}%</span>
          </div>
          <div className="progress">
            <div className="progress-bar" style={{ width: `${pct}%` }} />
          </div>
          <p className="field-hint today-progress-hint">
            Шаги отмечаются автоматически: решил(а) задачу, изучил(а) урок или
            разобрал(а) ошибку — и пункт плана закрывается.
          </p>
        </section>

        <div className="today-steps">
          {plan.steps.map((step, i) => {
            const isNext = !step.done && plan.steps.findIndex((s) => !s.done) === i;
            return (
              <article
                className={`card card-pad today-step ${step.done ? 'done' : ''} ${isNext ? 'is-next' : ''}`}
                key={step.id}
              >
                <div className="today-step-head">
                  <div className="today-step-icon">{stepIcon(step)}</div>
                  <div className="today-step-body">
                    <span className="eyebrow">
                      Шаг {i + 1} · {stepLabel(step.kind)}
                    </span>
                    <h2>{step.title}</h2>
                    <p>{step.detail}</p>
                  </div>
                  {step.done && (
                    <span className="status-badge status-correct today-step-done">
                      <IconCheck size={15} /> Готово
                    </span>
                  )}
                </div>
                {step.action && (
                  <div className="today-step-actions">
                    <button
                      className={`btn ${isNext ? 'btn-primary btn-lg' : 'btn-secondary'} today-step-btn`}
                      onClick={() => onAction(step.action as TodayAction)}
                    >
                      {step.button} {isNext && <IconArrowRight size={20} />}
                    </button>
                  </div>
                )}
              </article>
            );
          })}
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
