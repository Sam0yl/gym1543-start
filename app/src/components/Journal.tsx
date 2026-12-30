import { useState } from 'react';
import { ANALOG_TASKS } from '../data/analogs';
import { SKILLS } from '../data/skills';
import type { ErrorReason, JournalEntry } from '../data/types';
import { formatDate } from '../lib/storage';
import {
  ERROR_REASONS,
  JOURNAL_CONTEXT_LABEL,
  activeJournalEntries,
  resolvedJournalEntries,
} from '../lib/journal';
import { findAnyTask } from '../lib/tutor';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBook,
  IconCheck,
  IconRefresh,
  IconTarget,
  IconX,
} from './Icons';
import { MathText } from './MathText';

type Filter = 'active' | 'resolved' | 'all';

export function Journal({
  entries,
  backLabel,
  onBack,
  onSetReason,
  onToggleResolved,
  onOpenDiagnosticTask,
  onOpenAnalogTask,
  onOpenMock,
  onOpenPractice,
}: {
  entries: Record<string, JournalEntry>;
  backLabel: string;
  onBack: () => void;
  onSetReason: (taskId: string, reason: ErrorReason) => void;
  onToggleResolved: (taskId: string) => void;
  onOpenDiagnosticTask: (taskId: string) => void;
  onOpenAnalogTask: (taskId: string) => void;
  onOpenMock: (mockId: string) => void;
  onOpenPractice: () => void;
}) {
  const [filter, setFilter] = useState<Filter>(
    activeJournalEntries(entries).length > 0 ? 'active' : 'all',
  );
  const active = activeJournalEntries(entries);
  const resolved = resolvedJournalEntries(entries);
  const list = filter === 'active' ? active : filter === 'resolved' ? resolved : [...active, ...resolved];

  const tabs: { id: Filter; label: string; count: number }[] = [
    { id: 'active', label: 'В работе', count: active.length },
    { id: 'resolved', label: 'Исправлено', count: resolved.length },
    { id: 'all', label: 'Все', count: active.length + resolved.length },
  ];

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
          <span className="eyebrow">Журнал ошибок</span>
          <h1 className="display h2">Ошибка — это данные, а не приговор</h1>
          <p className="lead">
            Сюда автоматически попадают ошибки из диагностики, тренажёра и
            пробников. Отметь(те) причину — «не знал формулу», «вычислительная
            ошибка», «не понял условие» — и вернись к задаче, когда будешь готов.
          </p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconTarget size={16} /> в работе: {active.length}
            </span>
            <span className="meta-chip">
              <IconCheck size={16} /> исправлено: {resolved.length}
            </span>
            <span className="meta-chip">
              <IconRefresh size={16} /> всего записей: {active.length + resolved.length}
            </span>
          </div>
        </section>

        <div className="review-toolbar">
          <div className="chips" role="tablist" aria-label="Фильтр журнала">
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
        </div>

        {list.length === 0 ? (
          <div className="note note-success">
            <IconCheck size={20} />
            <div>
              {filter === 'active'
                ? 'Активных ошибок нет — отличная работа! Загляни во вкладку «Исправлено» или продолжай занятия в режиме репетитора.'
                : 'Записей пока нет. Они появятся автоматически после ошибок в диагностике, тренажёре или пробнике.'}
            </div>
          </div>
        ) : (
          <div className="journal-list">
            {list.map((e) => {
              const task = findAnyTask(e.taskId);
              if (!task) return null;
              const skill = SKILLS[task.skill];
              const isResolved = Boolean(e.resolvedAt);
              return (
                <article
                  className={`card card-pad journal-card ${isResolved ? 'resolved' : ''}`}
                  key={e.taskId}
                >
                  <div className="journal-head">
                    <div className="journal-head-left">
                      <span className={`context-pill ctx-${e.context}`}>
                        {JOURNAL_CONTEXT_LABEL[e.context]}
                      </span>
                      <span className="journal-source">
                        {task.source} · {skill?.title}
                      </span>
                    </div>
                    <span
                      className={`status-badge ${
                        isResolved ? 'status-correct' : 'status-wrong'
                      }`}
                    >
                      {isResolved ? (
                        <>
                          <IconCheck size={15} /> Исправлено
                        </>
                      ) : (
                        <>
                          <IconX size={15} /> В работе
                        </>
                      )}
                    </span>
                  </div>

                  {task.title && <h2 className="journal-title">{task.title}</h2>}
                  <div className="journal-prompt">
                    <MathText text={task.prompt} />
                  </div>

                  <div className="journal-answer">
                    <b>Верный ответ:</b> <MathText text={task.answerDisplay} />
                  </div>
                  <div className="journal-idea">
                    <b>Главная идея:</b> <MathText text={task.takeaway} />
                  </div>

                  <div className="journal-meta">
                    Ошибок: {e.wrongCount} · последняя:{' '}
                    {formatDate(e.lastWrongAt)}
                    {isResolved && e.resolvedAt
                      ? ` · исправлено: ${formatDate(e.resolvedAt)}`
                      : ''}
                    {isResolved && e.resolvedAt && Date.now() - e.resolvedAt > 3 * 24 * 3600 * 1000 && (
                      <span className="pill pill-warn journal-recheck-pill">пора перепроверить</span>
                    )}
                  </div>

                  <div className="journal-reasons">
                    <span className="block-label">Почему не получилось?</span>
                    <div className="reason-chips" role="group" aria-label="Причина ошибки">
                      {ERROR_REASONS.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          className={`reason-chip ${e.reason === r.id ? 'selected' : ''}`}
                          aria-pressed={e.reason === r.id}
                          onClick={() => onSetReason(e.taskId, r.id)}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="journal-actions">
                    {e.context === 'practice' && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => onOpenAnalogTask(e.taskId)}
                      >
                        Решить ещё раз <IconArrowRight size={16} />
                      </button>
                    )}
                    {isResolved && e.context !== 'practice' && (() => {
                      const analog = ANALOG_TASKS.find((a) => a.skill === task.skill);
                      if (!analog) return null;
                      return (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => onOpenAnalogTask(analog.id)}
                        >
                          Перепроверить: решить аналог <IconArrowRight size={16} />
                        </button>
                      );
                    })()}
                    {e.context === 'diagnostic' && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => onOpenDiagnosticTask(e.taskId)}
                      >
                        <IconBook size={16} /> Открыть разбор
                      </button>
                    )}
                    {e.context === 'mock' && e.mockId && (
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => e.mockId && onOpenMock(e.mockId)}
                      >
                        <IconBook size={16} /> Открыть пробник
                      </button>
                    )}
                    <button
                      className={`btn btn-sm ${
                        isResolved ? 'btn-ghost' : 'btn-secondary'
                      }`}
                      onClick={() => onToggleResolved(e.taskId)}
                    >
                      {isResolved
                        ? 'Вернуть в работу'
                        : 'Отметить «разобрался(ась)»'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="note note-info review-note">
          <IconRefresh size={20} />
          <div>
            <b>Что делать с журналом.</b> Раз в неделю просматривай активные
            ошибки: выбери причину, перечитай разбор или реши задачу заново.
            Задачи из тренажёра сами возвращаются в очередь повторения; ошибки
            диагностики и пробников можно отмечать «разобрался(ась)» вручную.
          </div>
        </div>

        <div className="results-actions">
          <button className="btn btn-primary btn-lg" onClick={onOpenPractice}>
            Открыть тренажёр <IconArrowRight size={20} />
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onBack}>
            <IconArrowLeft size={18} /> {backLabel}
          </button>
        </div>
      </main>
    </div>
  );
}
