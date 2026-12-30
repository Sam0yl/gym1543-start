import { useMemo } from 'react';
import {
  ANALOG_SKILL_ORDER,
  ANALOG_TASKS,
  countAnalogsByBlock,
  filterAnalogs,
} from '../data/analogs';
import type { PracticeFilter } from '../data/analogs';
import { BLOCKS, BLOCK_ORDER, SKILLS } from '../data/skills';
import type { BlockId, PracticeAttempt } from '../data/types';
import { Brand } from './Brand';
import { DifficultyDots } from './Bits';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconSpark,
  IconTarget,
} from './Icons';

export function Practice({
  attempts,
  filter,
  onFilterChange,
  onOpenTask,
  onBack,
  backLabel,
}: {
  attempts: Record<string, PracticeAttempt>;
  filter: PracticeFilter;
  onFilterChange: (patch: Partial<PracticeFilter>) => void;
  onOpenTask: (taskId: string) => void;
  onBack: () => void;
  backLabel: string;
}) {
  const tasks = useMemo(() => filterAnalogs(filter), [filter]);
  const groups = useMemo(
    () =>
      ANALOG_SKILL_ORDER.map((skillId) => ({
        skillId,
        tasks: tasks.filter((t) => t.skill === skillId),
      })).filter((g) => g.tasks.length > 0),
    [tasks],
  );

  const total = ANALOG_TASKS.length;
  const solvedTotal = ANALOG_TASKS.filter((t) => attempts[t.id]?.solved).length;
  const pct = total ? (solvedTotal / total) * 100 : 0;
  const activeSkill = filter.skill ? SKILLS[filter.skill] : null;

  const chips: { id: BlockId | 'all'; label: string }[] = [
    { id: 'all', label: 'Все темы' },
    ...BLOCK_ORDER.map((b) => ({ id: b, label: BLOCKS[b].short })),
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
          <span className="eyebrow">Тренажёр · задачи-аналоги</span>
          <h1 className="display h2">Готовиться не к задачам, а к экзамену</h1>
          <p className="lead">
            {total} тренировочных задач, которых не было на экзаменах 1543.
            Каждая составлена по мотивам реального прототипа и учит узнавать
            метод в незнакомой формулировке. Сначала попробуй сам — потом
            подсказка и разбор.
          </p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconTarget size={16} /> {total} задач-аналогов
            </span>
            <span className="meta-chip">
              <IconSpark size={16} /> {ANALOG_SKILL_ORDER.length} навыков
            </span>
            <span className="meta-chip">3 подсказки к каждой</span>
          </div>
        </section>

        <section className="card card-pad practice-progress">
          <div className="progress-head">
            <span className="progress-title">
              Решено {solvedTotal} из {total}
            </span>
            <span className="muted">{Math.round(pct)}%</span>
          </div>
          <div className="progress">
            <div className="progress-bar" style={{ width: `${pct}%` }} />
          </div>
          <p className="field-hint practice-hint">
            Задача засчитывается, когда ты проверил верный ответ. Подсказки
            помогают, но старайся обходиться без них — так навык закрепляется
            надёжнее.
          </p>
        </section>

        <div className="chips practice-chips" role="tablist" aria-label="Разделы тренажёра">
          {chips.map((c) => {
            const active = !activeSkill && filter.block === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`chip ${active ? 'active' : ''}`}
                onClick={() => onFilterChange({ block: c.id, skill: null })}
              >
                {c.label}{' '}
                <span className="chip-count">{countAnalogsByBlock(c.id)}</span>
              </button>
            );
          })}
        </div>

        {activeSkill && (
          <div className="practice-skill-banner card card-pad">
            <div>
              <span className="eyebrow">Тема для тренировки</span>
              <h2 className="card-title">{activeSkill.title}</h2>
              <p className="muted">
                Урок «{activeSkill.lesson.title}» · {activeSkill.lesson.what}
              </p>
            </div>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => onFilterChange({ block: 'all', skill: null })}
            >
              Показать все темы
            </button>
          </div>
        )}

        <div className="practice-groups">
          {groups.map((g) => {
            const skill = SKILLS[g.skillId];
            const solved = g.tasks.filter((t) => attempts[t.id]?.solved).length;
            return (
              <section className="card practice-group" key={g.skillId}>
                <div className="practice-group-head">
                  <div className="practice-group-titles">
                    <h2>{skill?.title ?? g.skillId}</h2>
                    <p>
                      {skill?.lesson.title} · {skill?.lesson.what}
                    </p>
                  </div>
                  <span
                    className={`practice-group-count ${
                      solved === g.tasks.length ? 'done' : ''
                    }`}
                  >
                    {solved === g.tasks.length && <IconCheck size={14} />}
                    {solved}/{g.tasks.length}
                  </span>
                </div>
                <div className="practice-task-list">
                  {g.tasks.map((t) => {
                    const att = attempts[t.id];
                    const solvedTask = Boolean(att?.solved);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        className={`practice-task ${solvedTask ? 'solved' : ''}`}
                        onClick={() => onOpenTask(t.id)}
                      >
                        <span
                          className={`practice-task-check ${
                            solvedTask ? 'done' : ''
                          }`}
                          aria-hidden="true"
                        >
                          {solvedTask ? <IconCheck size={15} /> : null}
                        </span>
                        <span className="practice-task-main">
                          <span className="practice-task-title">
                            {t.title}
                          </span>
                          <span className="practice-task-sub">
                            {t.source}
                            {att && !solvedTask && att.tries > 0
                              ? ' · была попытка'
                              : ''}
                          </span>
                        </span>
                        <DifficultyDots n={t.difficulty} />
                        <span className="practice-task-arrow">
                          <IconArrowRight size={18} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {groups.length === 0 && (
          <div className="note note-info">
            <IconSpark size={20} />
            <div>В этом разделе пока нет задач — выбери другую тему.</div>
          </div>
        )}

        <p className="micro center practice-foot">
          Задачи-аналоги не входят в диагностику и не меняют её баллы. Это
          свободный тренажёр: возвращайся к нему после уроков и разборов.
        </p>
      </main>
    </div>
  );
}
