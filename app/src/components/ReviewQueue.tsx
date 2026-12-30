import { SKILLS } from '../data/skills';
import type { ReviewItem } from '../data/types';
import {
  dueReviewItems,
  formatReviewDate,
  formatReviewDue,
  masteredReviewItems,
  reviewStageLabel,
  upcomingReviewItems,
} from '../lib/review';
import { findAnyTask } from '../lib/tutor';
import { Brand } from './Brand';
import { DifficultyDots } from './Bits';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconRefresh,
  IconSpark,
} from './Icons';

export function ReviewQueue({
  items,
  now,
  backLabel,
  onBack,
  onStartReview,
  onOpenPractice,
}: {
  items: Record<string, ReviewItem>;
  now: number;
  backLabel: string;
  onBack: () => void;
  onStartReview: (ids: string[]) => void;
  onOpenPractice: () => void;
}) {
  const due = dueReviewItems(items, now);
  const upcoming = upcomingReviewItems(items, now);
  const mastered = masteredReviewItems(items);
  const total = Object.keys(items).length;

  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Повторение · интервалы 1–3–7–14–30</span>
          <h1 className="display h2">Не дать забыть то, что уже решал</h1>
          <p className="lead">
            Задачи возвращаются через 1, 3, 7, 14 и 30 дней. Решил(а) верно —
            интервал растёт; ошибся или посмотрел(а) решение — задача вернётся
            завтра. Так знание закрепляется надолго.
          </p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconClock size={16} /> сегодня к повторению: {due.length}
            </span>
            <span className="meta-chip">
              <IconRefresh size={16} /> в очереди: {upcoming.length}
            </span>
            <span className="meta-chip">
              <IconCheck size={16} /> освоено: {mastered.length}
            </span>
          </div>
        </section>

        {due.length > 0 && (
          <section className="card card-pad review-due-card">
            <div className="review-queue-head">
              <div>
                <span className="eyebrow">Пора повторить</span>
                <h2 className="card-title">
                  {due.length}{' '}
                  {plural(due.length, 'задача', 'задачи', 'задач')} на сегодня
                </h2>
              </div>
              <button
                className="btn btn-primary btn-lg"
                onClick={() => onStartReview(due.map((i) => i.taskId))}
              >
                Начать повторение <IconArrowRight size={20} />
              </button>
            </div>
            <div className="review-queue-list">
              {due.map((item) => {
                const t = findAnyTask(item.taskId);
                if (!t) return null;
                const skill = SKILLS[t.skill];
                return (
                  <button
                    key={item.taskId}
                    type="button"
                    className="practice-task review-queue-item"
                    onClick={() => onStartReview([item.taskId])}
                  >
                    <span className="practice-task-check due" aria-hidden="true">
                      <IconClock size={14} />
                    </span>
                    <span className="practice-task-main">
                      <span className="practice-task-title">
                        {t.title ?? t.source}
                      </span>
                      <span className="practice-task-sub">
                        {skill?.title} · {t.source} ·{' '}
                        {formatReviewDue(item.dueAt, now)}
                      </span>
                    </span>
                    <div className="review-queue-right">
                      <DifficultyDots n={t.difficulty} />
                      <span className="pill pill-soft review-stage">
                        {item.lastResult === 'wrong' ? 'после ошибки' : reviewStageLabel(item)}
                      </span>
                    </div>
                    <span className="practice-task-arrow">
                      <IconArrowRight size={18} />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {due.length === 0 && (
          <div className="note note-success">
            <IconCheck size={20} />
            <div>
              <b>На сегодня всё повторено.</b>{' '}
              {upcoming.length > 0
                ? 'Следующие задачи появятся в очереди позже — загляни сюда завтра или реши что-нибудь новое в тренажёре.'
                : 'Очередь пока пуста: реши задачи в тренажёре или в модулях плана — и они появятся здесь.'}
            </div>
          </div>
        )}

        {total === 0 && (
          <section className="card card-pad review-empty-card">
            <div className="tutor-print-icon">
              <IconSpark size={22} />
            </div>
            <div>
              <h2 className="card-title">Как сюда попадают задачи</h2>
              <p className="muted">
                Каждая задача, которую ты проверил(а) в тренажёре или в модуле
                плана, автоматически встаёт в очередь повторения. Первый
                интервал — 1 день. Ошибки и просмотр решения возвращают задачу
                на первый интервал.
              </p>
              <button
                className="btn btn-primary btn-lg"
                onClick={onOpenPractice}
              >
                Открыть тренажёр <IconArrowRight size={20} />
              </button>
            </div>
          </section>
        )}

        {upcoming.length > 0 && (
          <section className="section">
            <div className="section-head">
              <div>
                <span className="eyebrow">Скоро</span>
                <h2 className="section-title">Запланировано</h2>
              </div>
              <p className="section-sub">
                Эти задачи уже в очереди — повторять их раньше срока не нужно.
              </p>
            </div>
            <div className="card review-upcoming">
              {upcoming.map((item) => {
                const t = findAnyTask(item.taskId);
                if (!t) return null;
                const skill = SKILLS[t.skill];
                return (
                  <div className="review-upcoming-row" key={item.taskId}>
                    <span className="review-upcoming-date">
                      {formatReviewDate(item.dueAt)}
                    </span>
                    <span className="review-upcoming-main">
                      <b>{t.title ?? t.source}</b>
                      <span>
                        {skill?.title} · {formatReviewDue(item.dueAt, now)} ·{' '}
                        {reviewStageLabel(item)}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {mastered.length > 0 && (
          <section className="section">
            <div className="section-head">
              <div>
                <span className="eyebrow">Усвоено</span>
                <h2 className="section-title">Пройдены все интервалы</h2>
              </div>
              <p className="section-sub">
                Эти задачи можно изредка повторять для уверенности.
              </p>
            </div>
            <div className="card review-upcoming">
              {mastered.map((item) => {
                const t = findAnyTask(item.taskId);
                if (!t) return null;
                return (
                  <div className="review-upcoming-row" key={item.taskId}>
                    <span className="review-upcoming-date ok">
                      <IconCheck size={15} />
                    </span>
                    <span className="review-upcoming-main">
                      <b>{t.title ?? t.source}</b>
                      <span>
                        {SKILLS[t.skill]?.title} · все интервалы пройдены
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <div className="note note-info review-note">
          <IconRefresh size={20} />
          <div>
            <b>Как это работает.</b> Верно с первой попытки — задача уходит на
            следующий интервал. Ошибка или кнопка «Показать решение» — возврат на
            интервал 1 день. После пяти верных повторений подряд задача
            считается усвоенной.
          </div>
        </div>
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
