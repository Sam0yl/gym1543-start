import type { AppState } from '../data/types';
import { computeAchievements } from '../lib/achievements';
import { buildDynamics } from '../lib/history';
import { activeJournalEntries } from '../lib/journal';
import { dueReviewItems } from '../lib/review';
import { HubHeader, TabBar } from './TabBar';
import type { TabId } from './TabBar';
import { IconArrowRight, IconCheck, IconFlag, IconList, IconPen, IconTarget, IconX } from './Icons';

export function ProgressHub({
  state,
  masteryAvg,
  onOpenDynamics,
  onOpenMastery,
  onOpenReviewQueue,
  onOpenJournal,
  onOpenReport,
  onOpenResults,
  onOpenReview,
  onOpenSettings,
  onNavigate,
}: {
  state: AppState;
  masteryAvg: number;
  onOpenDynamics: () => void;
  onOpenMastery: () => void;
  onOpenReviewQueue: () => void;
  onOpenJournal: () => void;
  onOpenReport: () => void;
  onOpenResults: () => void;
  onOpenReview: () => void;
  onOpenSettings: () => void;
  onNavigate: (tab: TabId) => void;
}) {
  const now = Date.now();
  const dyn = buildDynamics(state, now);
  const due = dueReviewItems(state.review.items, now).length;
  const activeErrors = activeJournalEntries(state.journal.entries).length;
  const achievements = computeAchievements(state, now);
  const unlocked = achievements.filter((a) => a.unlocked).length;
  const streak = state.activity.streak;

  return (
    <div className="screen with-tabbar hub">
      <HubHeader>
        <button className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
          Настройки
        </button>
      </HubHeader>
      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Прогресс</span>
          <h1 className="display h2">Видно, что уже получается</h1>
          <p className="lead">
            Среднее мастерство — <b>{masteryAvg}%</b>. Серия занятий —{' '}
            {streak} {plural(streak, 'день', 'дня', 'дней')}. Здесь же навыки,
            повторение, ошибки, отчёт родителю и достижения.
          </p>
        </section>

        <div className="hub-grid">
          <article className="card card-pad hub-card hub-card-main">
            <div className="hub-card-icon">
              <IconPen size={22} />
            </div>
            <span className="eyebrow">Динамика</span>
            <h2>Что растёт за неделю</h2>
            <p>
              Активность по дням, время за задачами, решения без подсказок, тренд
              пробников и фокус на следующую неделю.
            </p>
            <div className="hub-meta">
              <span className="pill pill-soft">
                {dyn.attempts7} попыток · {dyn.minutes7} мин за 7 дней
              </span>
              {dyn.mockTrend.length > 0 && (
                <span className="pill pill-soft">
                  пробник {Math.round(dyn.mockTrend[dyn.mockTrend.length - 1].pct)}%
                </span>
              )}
            </div>
            <button className="btn btn-primary btn-block" onClick={onOpenDynamics}>
              Открыть динамику <IconArrowRight size={18} />
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconTarget size={22} />
            </div>
            <span className="eyebrow">Навыки</span>
            <h2>Карта мастерства · {masteryAvg}%</h2>
            <p>25 навыков: диагностика, практика, повторение и статусы «освоено / закрепляется / пробел».</p>
            <button className="btn btn-secondary btn-block" onClick={onOpenMastery}>
              Открыть карту навыков
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconCheck size={22} />
            </div>
            <span className="eyebrow">Повторение</span>
            <h2>Повторить · {due} на сегодня</h2>
            <p>Интервалы 1–3–7–14–30 дней: задачи возвращаются ровно тогда, когда пора освежить.</p>
            <button className="btn btn-secondary btn-block" onClick={onOpenReviewQueue}>
              Повторение: интервалы 1–3–7–14–30
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconX size={22} />
            </div>
            <span className="eyebrow">Ошибки</span>
            <h2>Журнал ошибок · {activeErrors} в работе</h2>
            <p>Причины, разбор, повторное решение и отметка «разобрался(ась)».</p>
            <button className="btn btn-secondary btn-block" onClick={onOpenJournal}>
              Журнал ошибок
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconPen size={22} />
            </div>
            <span className="eyebrow">Родителю</span>
            <h2>Недельный отчёт</h2>
            <p>Активные дни, пробники, ошибки, русский и теория, рекомендации. Скачивается HTML для печати.</p>
            <button className="btn btn-secondary btn-block" onClick={onOpenReport}>
              Недельный отчёт родителю
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconList size={22} />
            </div>
            <span className="eyebrow">Диагностика</span>
            <h2>Результаты и разбор</h2>
            <p>Баллы по двум вертикалям, полный разбор каждой задачи и план на 2 недели.</p>
            <div className="btn-row">
              <button className="btn btn-secondary btn-sm" onClick={onOpenResults}>
                Результаты и треки
              </button>
              <button className="btn btn-ghost btn-sm" onClick={onOpenReview}>
                Разобрать задачи
              </button>
            </div>
          </article>
        </div>

        <details className="card card-pad motivation-card data-disclosure">
          <summary className="data-summary">
            <span className="today-side-icon">
              <IconFlag size={20} />
            </span>
            <span className="data-summary-text">
              <span className="eyebrow">Мотивация</span>
              <span className="data-summary-title">
                Достижения {unlocked} из {achievements.length}
              </span>
              <span className="data-summary-hint">
                Маленькие победы каждый день: задачи, серия, пробники, устные, теория и диктанты
              </span>
            </span>
            <span className="data-chevron" aria-hidden="true" />
          </summary>
          <div className="data-body">
            <div className="achievements-grid">
              {achievements.map((a) => (
                <div
                  key={a.id}
                  className={`achievement ${a.unlocked ? 'unlocked' : 'locked'}`}
                  title={a.description}
                >
                  <span className="achievement-icon" aria-hidden="true">
                    {a.unlocked ? a.icon : '🔒'}
                  </span>
                  <b>{a.title}</b>
                  <span className="achievement-progress">{a.unlocked ? 'получено' : a.progress}</span>
                </div>
              ))}
            </div>
          </div>
        </details>
      </main>
      <TabBar active="progress" onNavigate={onNavigate} />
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
