import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { countAnalogsBySkill } from '../data/analogs';
import { SKILLS } from '../data/skills';
import { TASKS } from '../data/tasks';
import type { Answer, AppState, SelfScore, Task } from '../data/types';
import type { DiagnosticResult } from '../lib/score';
import { taskStatus } from '../lib/score';
import { StatusBadge, DifficultyDots } from './Bits';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconBook,
  IconCheck,
  IconChevron,
  IconInfo,
  IconMinus,
  IconSpark,
  IconTarget,
  IconX,
} from './Icons';
import { MathText } from './MathText';
import { PhotoView } from './PhotoView';

const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

type Filter = 'all' | 'errors' | 'correct';

const RATE_OPTIONS: { value: SelfScore; label: string; icon: ReactNode }[] = [
  { value: 1, label: 'Решил полностью', icon: <IconCheck size={16} /> },
  { value: 0.5, label: 'Частично', icon: <IconMinus size={16} /> },
  { value: 0, label: 'Не решил', icon: <IconX size={16} /> },
];

function YourAnswer({
  task,
  answer,
}: {
  task: Task;
  answer: Answer | undefined;
}) {
  if (!answer || answer.skipped) {
    return <span className="muted">— пропущено</span>;
  }
  if (task.kind === 'numeric') {
    return <span className="answer-mono">{answer.raw}</span>;
  }
  if (task.kind === 'choice') {
    if (typeof answer.choice !== 'number' || !task.options) {
      return <span className="muted">—</span>;
    }
    return (
      <span>
        <b>{LETTERS[answer.choice]}.</b>{' '}
        <MathText text={task.options[answer.choice]} />
      </span>
    );
  }
  return (
    <div>
      {answer.raw?.trim() ? (
        <div className="your-answer small">{answer.raw}</div>
      ) : (
        <span className="muted">Текстовый ответ не записан.</span>
      )}
      <PhotoView taskId={task.id} hasPhoto={answer.hasPhoto} />
    </div>
  );
}

function TaskReview({
  task,
  index,
  state,
  result,
  open,
  onToggle,
  onSelfCheck,
  onPracticeSkill,
}: {
  task: Task;
  index: number;
  state: AppState;
  result: DiagnosticResult;
  open: boolean;
  onToggle: () => void;
  onSelfCheck: (taskId: string, value: SelfScore) => void;
  onPracticeSkill: (skillId: string) => void;
}) {
  const answer = state.diagnostic.answers[task.id];
  const status = taskStatus(task, answer, state.diagnostic.selfChecks);
  const skill = SKILLS[task.skill];
  const inRoute = result.topLessons.some((s) => s.id === task.skill);
  const self = state.diagnostic.selfChecks[task.id];

  return (
    <article
      className={`card task-review status-${status} ${open ? 'open' : ''}`}
      id={`task-${task.id}`}
    >
      <button
        type="button"
        className="review-head"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`task-body-${task.id}`}
      >
        <span className="review-index">{index + 1}</span>
        <span className="review-head-main">
          <span className="review-skill">{skill?.title}</span>
          <span className="review-source">
            {task.source} · {task.subject === 'math' ? 'математика' : 'физика'}
          </span>
        </span>
        <StatusBadge status={status} />
        <span className={`review-chevron ${open ? 'open' : ''}`}>
          <IconChevron size={20} />
        </span>
      </button>

      {open && (
        <div className="review-body" id={`task-body-${task.id}`}>
          <div className="task-meta">
            <span className="pill">{task.source}</span>
            <DifficultyDots n={task.difficulty} />
            <span className="skill-tag">{skill?.title}</span>
            {task.sourceNote && <span className="pill pill-soft">{task.sourceNote}</span>}
          </div>

          <div className="prompt prompt-small">
            <MathText text={task.prompt} />
          </div>

          {task.kind === 'open' && (
            <div className="self-rate-inline">
              <span className="field-label">Твоя оценка решения:</span>
              <div className="rate-row rate-row-small" role="group" aria-label="Оценка решения">
                {RATE_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    className={`rate-btn rate-btn-small ${self === o.value ? 'selected' : ''}`}
                    aria-pressed={self === o.value}
                    onClick={() => onSelfCheck(task.id, o.value)}
                  >
                    {o.icon}
                    {o.label}
                  </button>
                ))}
              </div>
              <span className="muted small">
                Можно изменить — баллы и маршрут пересчитаются.
              </span>
            </div>
          )}

          <div className="answer-compare">
            <div className="compare-box">
              <span className="compare-label">Твой ответ</span>
              <div className="compare-value">
                <YourAnswer task={task} answer={answer} />
              </div>
            </div>
            <div className="compare-box compare-right">
              <span className="compare-label">Верный ответ</span>
              <div className="compare-value">
                <MathText text={task.answerDisplay} />
              </div>
            </div>
          </div>

          <div className="takeaway">
            <div className="takeaway-icon">
              <IconSpark size={18} />
            </div>
            <div>
              <b>Главная идея</b>
              <div>
                <MathText text={task.takeaway} />
              </div>
            </div>
          </div>

          {task.open?.criteria && (
            <div className="review-block">
              <h3 className="block-label">Чек-лист эталона</h3>
              <ul className="criteria-list">
                {task.open.criteria.map((c, i) => (
                  <li key={i}>
                    <span className="criteria-num">{i + 1}</span>
                    <span>
                      <MathText text={c} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="review-block">
            <h3 className="block-label">
              {task.kind === 'open' ? 'Эталонное решение' : 'Разбор по шагам'}
            </h3>
            <ol className="solution-list">
              {task.solution.map((s, i) => (
                <li className="solution-step" key={i}>
                  <div className="step-action">
                    <MathText text={s.action} />
                  </div>
                  <div className="step-why">
                    <span className="step-why-label">Почему:</span>{' '}
                    <MathText text={s.why} />
                  </div>
                  {s.trap && (
                    <div className="step-trap">
                      <b>Ловушка:</b> <MathText text={s.trap} />
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>

          <div className="train-row">
            <div className="train-icon">
              <IconBook size={20} />
            </div>
            <div className="train-body">
              <span className="block-label">Что тренировать</span>
              <div className="train-title">
                {skill?.title}
                {inRoute && <span className="route-tag">в маршруте</span>}
              </div>
              <div className="train-lesson">
                Первый урок: «{skill?.lesson.title}» — {skill?.lesson.what}.
              </div>
              {countAnalogsBySkill(task.skill) > 0 && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm train-practice"
                  onClick={() => onPracticeSkill(task.skill)}
                >
                  <IconTarget size={16} /> Решить похожие задачи:{' '}
                  {countAnalogsBySkill(task.skill)}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export function Review({
  state,
  result,
  onSelfCheck,
  onBack,
  onPlan,
  onPracticeSkill,
  initialTaskId,
}: {
  state: AppState;
  result: DiagnosticResult;
  onSelfCheck: (taskId: string, value: SelfScore) => void;
  onBack: () => void;
  onPlan: () => void;
  onPracticeSkill: (skillId: string) => void;
  initialTaskId?: string | null;
}) {
  const answers = state.diagnostic.answers;
  const checks = state.diagnostic.selfChecks;

  const statuses = useMemo(
    () => TASKS.map((t) => ({ task: t, status: taskStatus(t, answers[t.id], checks) })),
    [answers, checks],
  );

  const errorTasks = statuses.filter((s) => s.status !== 'correct');
  const firstErrorId = errorTasks[0]?.task.id ?? null;
  const [filter, setFilter] = useState<Filter>(
    initialTaskId ? 'all' : errorTasks.length > 0 ? 'errors' : 'all',
  );
  const [openId, setOpenId] = useState<string | null>(
    initialTaskId ?? firstErrorId,
  );

  const visible = statuses.filter(({ status }) => {
    if (filter === 'all') return true;
    if (filter === 'errors') return status !== 'correct';
    return status === 'correct';
  });

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'Все', count: TASKS.length },
    { id: 'errors', label: 'Ошибки и пропуски', count: errorTasks.length },
    { id: 'correct', label: 'Верно', count: TASKS.length - errorTasks.length },
  ];

  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          <button className="btn btn-ghost btn-sm" onClick={onBack}>
            <IconArrowLeft size={17} /> К результатам
          </button>
        </div>
      </header>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Разбор задач · {TASKS.length} задач</span>
          <h1 className="display h2">Каждая ошибка — это следующий шаг</h1>
          <p className="lead">
            Открой задачу, чтобы увидеть свой ответ, верный ответ, главную идею и
            разбор по шагам с ловушками. У развёрнутых задач оценку можно
            изменить — баллы пересчитаются.
          </p>
        </section>

        <div className="review-toolbar">
          <div className="chips" role="tablist" aria-label="Фильтр задач">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={filter === t.id}
                className={`chip ${filter === t.id ? 'active' : ''}`}
                onClick={() => setFilter(t.id)}
              >
                {t.label} <span className="chip-count">{t.count}</span>
              </button>
            ))}
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setOpenId(openId ? null : firstErrorId ?? TASKS[0].id)}
          >
            {openId ? 'Свернуть всё' : 'Раскрыть первую ошибку'}
          </button>
        </div>

        {visible.length === 0 ? (
          <div className="note note-success">
            <IconCheck size={20} />
            <div>
              {filter === 'errors'
                ? 'Ошибок нет — отличный результат! Переключайся на «Все» или «Верно» и проверь ход решений.'
                : 'Пока нет решённых задач в этой категории.'}
            </div>
          </div>
        ) : (
          <div className="review-list">
            {visible.map(({ task }) => (
              <TaskReview
                key={task.id}
                task={task}
                index={TASKS.findIndex((t) => t.id === task.id)}
                state={state}
                result={result}
                open={openId === task.id}
                onToggle={() => setOpenId(openId === task.id ? null : task.id)}
                onSelfCheck={onSelfCheck}
                onPracticeSkill={onPracticeSkill}
              />
            ))}
          </div>
        )}

        <div className="note note-info review-note">
          <IconInfo size={20} />
          <div>
            <b>Что дальше.</b> Разбор показывает, какие темы просели. Следующий
            шаг — короткий план на две недели и первые уроки из маршрута. Если
            задача осталась непонятной, вернись к ней через 1–2 дня: попробуй
            решить заново, не подглядывая.
          </div>
        </div>

        <div className="results-actions">
          <button className="btn btn-primary btn-lg" onClick={onPlan}>
            План на 2 недели
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onBack}>
            <IconArrowLeft size={18} /> К результатам
          </button>
        </div>
      </main>
    </div>
  );
}
