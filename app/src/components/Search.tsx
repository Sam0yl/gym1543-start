import { useMemo, useState } from 'react';
import { ANALOG_TASKS } from '../data/analogs';
import { LESSONS } from '../data/lessons';
import { MOCK_TASKS } from '../data/mocks';
import { PHYSICS_TASKS } from '../data/physics';
import { GAP_TASKS, RUSSIAN_RULES } from '../data/russian';
import { SKILLS } from '../data/skills';
import { TASKS } from '../data/tasks';
import { THEORY_CARDS } from '../data/theory';
import type { Task } from '../data/types';
import { Brand } from './Brand';
import { IconArrowLeft, IconArrowRight, IconBook, IconInfo, IconList, IconSpark, IconTarget } from './Icons';
import { MathText } from './MathText';

type Kind = 'task' | 'lesson' | 'theory' | 'rule' | 'dict';

interface Item {
  id: string;
  kind: Kind;
  title: string;
  subtitle: string;
  haystack: string;
  skill?: string;
  task?: Task;
}

function norm(s: string): string {
  return s.toLowerCase().replace(/ё/g, 'е');
}

export function Search({
  onOpenTask,
  onOpenLesson,
  onOpenTheory,
  onOpenRussian,
  backLabel,
  onBack,
}: {
  onOpenTask: (taskId: string) => void;
  onOpenLesson: (skillId: string) => void;
  onOpenTheory: () => void;
  onOpenRussian: () => void;
  backLabel: string;
  onBack: () => void;
}) {
  const [query, setQuery] = useState('');

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    const seen = new Set<string>();
    const taskList: Task[] = [...TASKS, ...ANALOG_TASKS, ...Object.values(MOCK_TASKS), ...Object.values(PHYSICS_TASKS)];
    for (const t of taskList) {
      if (seen.has(t.id)) continue;
      seen.add(t.id);
      const title = t.title ?? t.source;
      out.push({
        id: `task:${t.id}`,
        kind: 'task',
        title,
        subtitle: `${SKILLS[t.skill]?.title ?? t.skill} · ${t.source} · ${t.kind === 'open' ? 'развёрнутая' : t.kind === 'choice' ? 'выбор' : 'числовой ответ'}`,
        haystack: norm([title, t.prompt, t.source, t.takeaway, t.answerDisplay].join(' ')),
        skill: t.skill,
        task: t,
      });
    }
    for (const [skillId, lesson] of Object.entries(LESSONS)) {
      out.push({
        id: `lesson:${skillId}`,
        kind: 'lesson',
        title: lesson.title,
        subtitle: `Урок · ${SKILLS[skillId]?.title ?? skillId}`,
        haystack: norm(
          [lesson.title, lesson.goal, ...lesson.recognize, ...lesson.theory, ...lesson.summary].join(' '),
        ),
        skill: skillId,
      });
    }
    for (const c of THEORY_CARDS) {
      out.push({
        id: `theory:${c.id}`,
        kind: 'theory',
        title: c.question,
        subtitle: 'Устная теория · карточка',
        haystack: norm([c.question, c.answer].join(' ')),
        skill: c.skill,
      });
    }
    for (const r of RUSSIAN_RULES) {
      out.push({
        id: `rule:${r.id}`,
        kind: 'rule',
        title: r.title,
        subtitle: 'Русский язык · правило',
        haystack: norm([r.title, r.rule, ...r.examples].join(' ')),
      });
    }
    for (const g of GAP_TASKS) {
      out.push({
        id: `gap:${g.id}`,
        kind: 'dict',
        title: g.sentence,
        subtitle: 'Русский язык · задание с пропуском',
        haystack: norm([g.sentence, g.explanation, ...g.options].join(' ')),
      });
    }
    return out;
  }, []);

  const q = norm(query.trim());
  const results = useMemo(() => {
    if (q.length < 2) return [];
    const words = q.split(/\s+/).filter(Boolean);
    return items
      .filter((it) => words.every((w) => it.haystack.includes(w)))
      .slice(0, 60);
  }, [items, q]);

  function open(it: Item) {
    if (it.kind === 'task' && it.task) {
      onOpenTask(it.task.id);
    } else if (it.kind === 'lesson' && it.skill) {
      onOpenLesson(it.skill);
    } else if (it.kind === 'theory') {
      onOpenTheory();
    } else if (it.kind === 'rule' || it.kind === 'dict') {
      onOpenRussian();
    }
  }

  function iconFor(kind: Kind) {
    if (kind === 'lesson') return <IconBook size={18} />;
    if (kind === 'theory') return <IconInfo size={18} />;
    if (kind === 'rule' || kind === 'dict') return <IconList size={18} />;
    return <IconTarget size={18} />;
  }

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow search-page">
        <section className="hero compact">
          <span className="eyebrow">Поиск по всему курсу</span>
          <h1 className="display h2">Найди задачу, урок или правило</h1>
          <p className="lead">
            Поиск идёт по условиям задач, похожим задачам, пробникам, физике, урокам,
            устной теории и правилам русского языка. Нажми на результат, чтобы
            открыть его.
          </p>
        </section>

        <section className="card card-pad search-box">
          <label className="field">
            <span className="field-label">Что ищем?</span>
            <input
              className="input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Например: проценты, Архимед, биссектриса, НН, средняя скорость"
              autoFocus
              autoComplete="off"
            />
          </label>
          <p className="field-hint">
            {q.length < 2
              ? `Введите хотя бы 2 буквы — всего в базе ${items.length} материалов.`
              : `Найдено: ${results.length}${results.length === 60 ? ' (показаны первые 60)' : ''}`}
          </p>
        </section>

        <div className="search-results">
          {results.map((it) => (
            <button
              key={it.id}
              type="button"
              className="card card-pad search-result"
              onClick={() => open(it)}
            >
              <span className="search-result-icon">{iconFor(it.kind)}</span>
              <span className="search-result-body">
                <b>
                  <MathText text={it.title} />
                </b>
                <span className="muted small">{it.subtitle}</span>
                {it.task && (
                  <span className="search-result-prompt">
                    <MathText text={it.task.prompt.slice(0, 160) + (it.task.prompt.length > 160 ? '…' : '')} />
                  </span>
                )}
              </span>
              <IconArrowRight size={18} />
            </button>
          ))}
          {q.length >= 2 && results.length === 0 && (
            <section className="card card-pad">
              <p className="muted">
                <IconSpark size={16} /> Ничего не нашлось. Попробуй другое слово:
                например, «проценты», «Архимед», «углы», «диффузия», «запятая».
              </p>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
