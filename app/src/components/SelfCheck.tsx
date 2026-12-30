import { useState } from 'react';
import type { ReactNode } from 'react';
import { SKILLS } from '../data/skills';
import type { AppState, SelfScore, Task } from '../data/types';
import { Brand } from './Brand';
import { IconArrowRight, IconCheck, IconInfo, IconMinus, IconX } from './Icons';
import { MathText } from './MathText';
import { PhotoView } from './PhotoView';

const OPTIONS: { value: SelfScore; label: string; hint: string; icon: ReactNode }[] = [
  {
    value: 1,
    label: 'Решил полностью',
    hint: 'Получилось, все ключевые шаги на месте',
    icon: <IconCheck size={18} />,
  },
  {
    value: 0.5,
    label: 'Частично',
    hint: 'Идея верная, но не всё доказано или есть пробелы',
    icon: <IconMinus size={18} />,
  },
  {
    value: 0,
    label: 'Не решил',
    hint: 'Не получилось или не знал, с чего начать',
    icon: <IconX size={18} />,
  },
];

export function SelfCheck({
  state,
  openTasks,
  onRate,
  onFinish,
}: {
  state: AppState;
  openTasks: Task[];
  onRate: (taskId: string, value: SelfScore) => void;
  onFinish: () => void;
}) {
  const [ratings, setRatings] = useState<Record<string, SelfScore | undefined>>(
    () => {
      const init: Record<string, SelfScore | undefined> = {};
      for (const t of openTasks) init[t.id] = state.diagnostic.selfChecks[t.id];
      return init;
    },
  );

  const allRated = openTasks.every((t) => ratings[t.id] !== undefined);

  function setRating(taskId: string, value: SelfScore) {
    setRatings((prev) => ({ ...prev, [taskId]: value }));
    onRate(taskId, value);
  }

  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
      </header>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Последний шаг · самопроверка</span>
          <h1 className="display h2">Сверь развёрнутые ответы с эталоном</h1>
          <p className="lead">
            Ты дошёл до конца — отлично! Осталось честно оценить два ответа, где
            нет автоматической проверки. От этого зависит точность разбора и
            маршрута.
          </p>
        </section>

        <div className="note note-info">
          <IconInfo size={20} />
          <div>
            <b>Как оценивать.</b> «Полностью» — если все ключевые шаги на месте.
            «Частично» — если идея верная, но не хватает обоснования или
            доказательство не доведено до конца. «Не решил» — если не получилось.
            Это не оценка в дневник, а настройка маршрута.
          </div>
        </div>

        {openTasks.map((task, i) => {
          const ans = state.diagnostic.answers[task.id];
          const current = ratings[task.id];
          return (
            <section className="card card-pad selfcheck-card" key={task.id}>
              <div className="selfcheck-head">
                <div>
                  <span className="eyebrow">
                    Развёрнутый ответ {i + 1} из {openTasks.length} ·{' '}
                    {task.subject === 'math' ? 'математика' : 'физика'}
                  </span>
                  <h2 className="card-title">
                    {SKILLS[task.skill]?.title} · {task.source}
                  </h2>
                </div>
              </div>

              <div className="prompt prompt-small">
                <MathText text={task.prompt} />
              </div>

              <div className="selfcheck-block">
                <h3 className="block-label">Твой ответ</h3>
                {ans?.raw?.trim() ? (
                  <div className="your-answer">{ans.raw}</div>
                ) : ans?.skipped ? (
                  <p className="muted">Пропущено.</p>
                ) : (
                  <p className="muted">
                    Текстовый ответ не записан. Если решал на бумаге — оцени по
                    своему листку.
                  </p>
                )}
                <PhotoView taskId={task.id} hasPhoto={ans?.hasPhoto} />
              </div>

              {task.open?.criteria && (
                <div className="selfcheck-block">
                  <h3 className="block-label">Критерии эталона</h3>
                  <ul className="criteria-list">
                    {task.open.criteria.map((c, idx) => (
                      <li key={idx}>
                        <span className="criteria-num">{idx + 1}</span>
                        <span>
                          <MathText text={c} />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="selfcheck-block">
                <h3 className="block-label">Эталонное решение</h3>
                <ol className="solution-list">
                  {task.solution.map((s, idx) => (
                    <li className="solution-step" key={idx}>
                      <div className="step-action">
                        <MathText text={s.action} />
                      </div>
                      <div className="step-why">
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

              <div className="selfcheck-rate">
                <h3 className="block-label">Насколько твоё решение совпало с эталоном?</h3>
                <div className="rate-row" role="group" aria-label="Самооценка решения">
                  {OPTIONS.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      className={`rate-btn ${current === o.value ? 'selected' : ''}`}
                      aria-pressed={current === o.value}
                      onClick={() => setRating(task.id, o.value)}
                    >
                      <span className="rate-icon">{o.icon}</span>
                      <span className="rate-text">
                        <b>{o.label}</b>
                        <span>{o.hint}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          );
        })}

        <div className="finish-bar">
          <div className="finish-text">
            {allRated
              ? 'Готово — можно смотреть результаты и разбор.'
              : 'Оцени оба развёрнутых ответа, чтобы продолжить.'}
          </div>
          <button
            className="btn btn-primary btn-lg"
            disabled={!allRated}
            onClick={onFinish}
          >
            Показать результаты <IconArrowRight size={20} />
          </button>
        </div>
      </main>
    </div>
  );
}
