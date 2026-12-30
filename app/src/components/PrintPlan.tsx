import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BLOCKS, SKILLS, TRACKS } from '../data/skills';
import { TASKS } from '../data/tasks';
import type { Answer, AppState, Task } from '../data/types';
import { buildStandaloneHtml, downloadHtmlFile } from '../lib/exportHtml';
import { computeResult, taskStatus } from '../lib/score';
import { formatDate } from '../lib/storage';
import type { TutorPlan } from '../lib/tutor';
import { IconArrowLeft, IconPen } from './Icons';
import { MathText } from './MathText';

const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

function YourAnswer({
  task,
  answer,
}: {
  task: Task;
  answer?: Answer;
}): ReactNode {
  if (!answer || answer.skipped) return <span>— пропущено</span>;
  if (task.kind === 'numeric') return <b>{answer.raw}</b>;
  if (task.kind === 'choice') {
    if (typeof answer.choice !== 'number' || !task.options) return <span>—</span>;
    return (
      <span>
        <b>{LETTERS[answer.choice]}.</b>{' '}
        <MathText text={task.options[answer.choice]} />
      </span>
    );
  }
  return answer.raw?.trim() ? (
    <span>{answer.raw}</span>
  ) : (
    <span>— (решал(а) на бумаге)</span>
  );
}

export function PrintPlan({
  state,
  plan,
  onBack,
}: {
  state: AppState;
  plan: TutorPlan;
  onBack: () => void;
}) {
  const docRef = useRef<HTMLDivElement>(null);
  const [busy, setBusy] = useState<'idle' | 'downloading' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);

  const diag = state.diagnostic;
  const result = useMemo(() => computeResult(diag), [diag]);
  const name = state.profile.name.trim();
  const trackLabel = TRACKS[state.profile.track]?.title ?? '';

  const mistakes = useMemo(
    () =>
      TASKS.filter(
        (t) =>
          taskStatus(t, diag.answers[t.id], diag.selfChecks) !== 'correct',
      ),
    [diag.answers, diag.selfChecks],
  );

  const finalTasks = useMemo(
    () =>
      plan.modules
        .map((m) => TASKS.find((t) => t.skill === m.skillId))
        .filter((t): t is Task => Boolean(t)),
    [plan.modules],
  );

  const sessions = useMemo(() => {
    const rows: { title: string; detail: string }[] = [];
    for (const m of plan.modules) {
      const first = m.practiceTasks
        .slice(0, 2)
        .map((_, k) => `${m.index}.${k + 1}`)
        .join(', ');
      const rest = m.practiceTasks
        .slice(2)
        .map((_, k) => `${m.index}.${k + 3}`)
        .join(', ');
      rows.push({
        title: `Модуль ${m.index} · Занятие 1`,
        detail: `Урок «${m.lesson.title}» (≈ ${m.lesson.minutes} мин) + первые задачи практики${first ? ` (${first})` : ''}.`,
      });
      rows.push({
        title: `Модуль ${m.index} · Занятие 2`,
        detail: `Оставшиеся задачи практики${rest ? ` (${rest})` : ''} + устный вопрос + самопроверка по чек-листу.`,
      });
      if (m.index % 2 === 0) {
        rows.push({
          title: `Мини-срез после модулей ${m.index - 1}–${m.index}`,
          detail:
            'Реши без подсказок по одной задаче из каждого модуля и сверься с Приложением А.',
        });
      }
    }
    return rows;
  }, [plan.modules]);

  async function handleDownload() {
    if (!docRef.current) return;
    setBusy('downloading');
    setError(null);
    try {
      const html = await buildStandaloneHtml(
        docRef.current,
        'План подготовки в 8 класс · 1543',
      );
      downloadHtmlFile(html, '1543-plan.html');
      setBusy('done');
      window.setTimeout(() => setBusy('idle'), 3000);
    } catch {
      setBusy('idle');
      setError(
        'Не удалось собрать файл. Попробуй ещё раз или используй «Печать / Сохранить в PDF».',
      );
    }
  }

  if (!plan.basedOnDiagnostic) {
    return (
      <div className="screen">
        <header className="topbar">
          <div />
          <button className="btn btn-ghost btn-sm" onClick={onBack}>
            <IconArrowLeft size={17} /> К плану
          </button>
        </header>
        <main className="container narrow">
          <div className="note note-info">
            Сначала пройди диагностику — без неё персональный план не строится.
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="screen print-screen">
      <div className="print-toolbar no-print">
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> К плану
        </button>
        <div className="print-toolbar-title">
          Рабочая тетрадь · {plan.total}{' '}
          {plural(plan.total, 'модуль', 'модуля', 'модулей')}
        </div>
        <div className="print-toolbar-actions">
          <button
            className="btn btn-primary btn-sm"
            onClick={() => window.print()}
          >
            <IconPen size={16} /> Печать / Сохранить в PDF
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={handleDownload}
            disabled={busy === 'downloading'}
          >
            {busy === 'downloading'
              ? 'Готовлю файл…'
              : busy === 'done'
                ? 'Файл скачан ✓'
                : 'Скачать HTML'}
          </button>
        </div>
      </div>
      <div className="print-toolbar-hint no-print">
        «Печать / Сохранить в PDF» откроет системное окно печати. «Скачать
        HTML» сохранит автономный файл со стилями, формулами и шрифтами — его
        можно открыть без интернета и распечатать.
      </div>
      {error && (
        <div className="print-toolbar-hint print-error no-print" role="alert">
          {error}
        </div>
      )}

      <div className="print-doc" ref={docRef}>
        {/* ───────────── Обложка ───────────── */}
        <section className="p-page p-cover">
          <div className="p-cover-brand">1543 · Старт — рабочая тетрадь</div>
          <h1 className="p-cover-title">План подготовки в 8 класс</h1>
          <p className="p-cover-sub">
            Гимназия № 1543 · математический и физико-химический профили
          </p>

          <table className="p-meta-table">
            <tbody>
              <tr>
                <th>Ученик</th>
                <td>{name || '—'}</td>
              </tr>
              <tr>
                <th>Трек</th>
                <td>{trackLabel}</td>
              </tr>
              <tr>
                <th>Диагностика</th>
                <td>
                  {formatDate(diag.finishedAt)} · {fmtScore(result.totalScore)} из{' '}
                  {result.totalMax} баллов
                </td>
              </tr>
              <tr>
                <th>Модулей в плане</th>
                <td>
                  {plan.total} {plural(plan.total, 'модуль', 'модуля', 'модулей')} ·{' '}
                  {plan.totalPractice}{' '}
                  {plural(plan.totalPractice, 'задача', 'задачи', 'задач')} практики
                </td>
              </tr>
              <tr>
                <th>Примерное время</th>
                <td>≈ {plan.estimatedMinutes} минут самостоятельной работы</td>
              </tr>
            </tbody>
          </table>

          <div className="p-note">
            <b>Как пользоваться тетрадью.</b> Это не шпаргалка и не сборник
            ответов. Сначала разбери урок и разобранный пример, затем реши
            задачи практики на отдельном листе (или в отведённом месте), и
            только потом сверяйся с ответами и решениями в конце. Ошибка — не
            провал, а подсказка, какой шаг нужно перечитать.
          </div>

          <h2 className="p-h2">Состав плана</h2>
          <ol className="p-plan-list">
            {plan.modules.map((m) => (
              <li key={m.skillId}>
                <b>
                  Модуль {m.index}. {m.lesson.title}
                </b>{' '}
                — {m.skillTitle}
                <span className="p-muted">
                  {' '}
                  · {m.diagnosticLabel} · практика: {m.practiceTasks.length}{' '}
                  {plural(m.practiceTasks.length, 'задача', 'задачи', 'задач')}
                </span>
              </li>
            ))}
          </ol>

          <h2 className="p-h2">Как заниматься</h2>
          <ul className="p-rules">
            <li>
              <b>4 занятия в неделю по 45–60 минут.</b> Одно занятие — примерно
              один блок «урок + 2–3 задачи».
            </li>
            <li>
              <b>Порядок модулей — не случайный.</b> Сначала идут темы, где
              диагностика показала пробел или частичный результат; устное
              доказательство (C2) — в приоритете для математического класса.
            </li>
            <li>
              <b>Сначала попытка, потом подсказка.</b> Если не получается —
              открой подсказку №1, затем №2, затем №3; полное решение — в
              Приложении А после честной попытки.
            </li>
            <li>
              <b>Проверяй себя.</b> После решения сверь ответ и найди первый
              шаг, где ты отклонился от эталона.
            </li>
            <li>
              <b>Возвращайся к ошибкам.</b> Через 1–2 дня реши ошибочную задачу
              заново, не подглядывая.
            </li>
          </ul>

          <h2 className="p-h2">Расписание занятий</h2>
          <table className="p-schedule">
            <thead>
              <tr>
                <th>№</th>
                <th>Что делать</th>
                <th>Отметка</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>
                    <b>{s.title}.</b> {s.detail}
                  </td>
                  <td className="p-check-cell">☐</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* ───────────── Ошибки диагностики ───────────── */}
        {mistakes.length > 0 && (
          <section className="p-page">
            <h2 className="p-h2">Разбор ошибок диагностики</h2>
            <p className="p-lead">
              Начни с этих задач: каждая ошибка — это место, где план
              «зацепился». Прочитай условие, вспомни свой ход, затем сверься с
              эталоном. Полные уроки по этим темам — в модулях плана.
            </p>
            {mistakes.map((t, i) => {
              const skill = SKILLS[t.skill];
              return (
                <div className="p-task p-mistake" key={t.id}>
                  <div className="p-task-head">
                    <span className="p-task-num">Ошибка {i + 1}</span>
                    <span className="p-source">
                      {t.source} · {skill?.title}
                    </span>
                  </div>
                  <div className="p-prompt">
                    <MathText text={t.prompt} />
                  </div>
                  <div className="p-answer-compare">
                    <div>
                      <b>Твой ответ:</b>{' '}
                      <YourAnswer task={t} answer={diag.answers[t.id]} />
                      {t.kind === 'open' &&
                        diag.selfChecks[t.id] !== undefined && (
                          <span className="p-muted">
                            {' '}
                            · самооценка:{' '}
                            {diag.selfChecks[t.id] === 1
                              ? 'полностью'
                              : diag.selfChecks[t.id] === 0.5
                                ? 'частично'
                                : 'не решил'}
                          </span>
                        )}
                    </div>
                    <div>
                      <b>Верный ответ:</b>{' '}
                      <MathText text={t.answerDisplay} />
                    </div>
                  </div>
                  <div className="p-takeaway">
                    <b>Главная идея:</b> <MathText text={t.takeaway} />
                  </div>
                  <ol className="p-steps">
                    {t.solution.map((s, k) => (
                      <li key={k}>
                        <div className="p-step-action">
                          <MathText text={s.action} />
                        </div>
                        <div className="p-why">
                          <b>Почему:</b> <MathText text={s.why} />
                        </div>
                        {s.trap && (
                          <div className="p-trap">
                            <b>Ловушка:</b> <MathText text={s.trap} />
                          </div>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </section>
        )}

        {/* ───────────── Модули ───────────── */}
        {plan.modules.map((m) => (
          <section className="p-page" key={m.skillId}>
            <div className="p-module-head">
              <div className="p-module-num">Модуль {m.index}</div>
              <h2 className="p-h2">{m.lesson.title}</h2>
              <div className="p-module-meta">
                {m.skillTitle} · {BLOCKS[m.block].title} · урок ≈{' '}
                {m.lesson.minutes} мин · диагностика: {m.diagnosticLabel}
              </div>
            </div>

            <p className="p-lead">
              <b>Цель.</b> <MathText text={m.lesson.goal} />
            </p>

            <div className="p-block">
              <h3 className="p-h3">Как узнать этот тип задач</h3>
              <ul className="p-bullets">
                {m.lesson.recognize.map((r, i) => (
                  <li key={i}>
                    <MathText text={r} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-block">
              <h3 className="p-h3">Теория</h3>
              {m.lesson.theory.map((p, i) => (
                <p className="p-text" key={i}>
                  <MathText text={p} />
                </p>
              ))}
            </div>

            <div className="p-block">
              <h3 className="p-h3">Алгоритм</h3>
              <ol className="p-algo">
                {m.lesson.steps.map((s, i) => (
                  <li key={i}>
                    <b>{s.title}.</b> <MathText text={s.text} />
                  </li>
                ))}
              </ol>
            </div>

            <div className="p-block">
              <h3 className="p-h3">Разобранный пример</h3>
              <p className="p-text">
                <MathText text={m.lesson.exampleIntro} />
              </p>
              <div className="p-task">
                <div className="p-task-head">
                  <span className="p-source">
                    {m.exampleTask.source} · задача-прототип
                  </span>
                </div>
                <div className="p-prompt">
                  <MathText text={m.exampleTask.prompt} />
                </div>
                <ol className="p-steps">
                  {m.exampleTask.solution.map((s, k) => (
                    <li key={k}>
                      <div className="p-step-action">
                        <MathText text={s.action} />
                      </div>
                      <div className="p-why">
                        <b>Почему:</b> <MathText text={s.why} />
                      </div>
                      {s.trap && (
                        <div className="p-trap">
                          <b>Ловушка:</b> <MathText text={s.trap} />
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
                <div className="p-takeaway">
                  <b>Главная идея:</b>{' '}
                  <MathText text={m.exampleTask.takeaway} />
                </div>
              </div>
            </div>

            <div className="p-block">
              <h3 className="p-h3">Типичные ошибки</h3>
              <ul className="p-mistakes">
                {m.lesson.mistakes.map((t, i) => (
                  <li key={i}>
                    <MathText text={t} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-block">
              <h3 className="p-h3">Вопросы для самопроверки</h3>
              <ol className="p-algo">
                {m.lesson.oralQuestions.map((q, i) => (
                  <li key={i}>
                    <MathText text={q} />
                  </li>
                ))}
              </ol>
              <p className="p-hint-line">
                Ответь вслух, не подглядывая. Один из этих вопросов — устное
                задание модуля.
              </p>
            </div>

            <div className="p-block p-summary">
              <h3 className="p-h3">Запомни</h3>
              <ul className="p-bullets p-check-bullets">
                {m.lesson.summary.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>

            <div className="p-block p-practice-block">
              <h2 className="p-h2">
                Практика · {m.practiceTasks.length}{' '}
                {plural(m.practiceTasks.length, 'задача', 'задачи', 'задач')}
              </h2>
              <p className="p-hint-line">
                Реши задачи на отдельном листе или в отведённом месте. Сначала
                попытка, потом подсказки; ответы, подсказки и полные решения —
                в Приложении А.
              </p>
              {m.practiceTasks.map((t, k) => (
                <div className="p-task p-practice-task" key={t.id}>
                  <div className="p-task-head">
                    <span className="p-task-num">
                      {m.index}.{k + 1}
                    </span>
                    <span className="p-source">
                      {t.title} · {t.source}
                    </span>
                  </div>
                  <div className="p-prompt">
                    <MathText text={t.prompt} />
                  </div>
                  <div className="p-write" aria-hidden="true">
                    <span>Решение:</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-block p-oral">
              <h3 className="p-h3">Устное задание</h3>
              <p className="p-text">
                Расскажи вслух решение одной из задач модуля или ответь на
                вопросы для самопроверки так, как будто отвечаешь комиссии.
                Попроси родителя задать один уточняющий вопрос «почему?».
              </p>
              <div className="p-checks">
                <span>☐ урок разобран</span>
                <span>☐ все задачи решены и проверены</span>
                <span>☐ устный ответ рассказан</span>
              </div>
            </div>
          </section>
        ))}

        {/* ───────────── Итоговый срез ───────────── */}
        {finalTasks.length > 0 && (
          <section className="p-page">
            <h2 className="p-h2">Итоговый срез</h2>
            <p className="p-lead">
              Когда все модули пройдены, реши эти задачи без подсказок и без
              компьютера. Ответы и главные идеи — в конце Приложения А.
            </p>
            {finalTasks.map((t, i) => {
              const skill = SKILLS[t.skill];
              return (
                <div className="p-task p-practice-task" key={t.id}>
                  <div className="p-task-head">
                    <span className="p-task-num">Задача {i + 1}</span>
                    <span className="p-source">
                      {t.source} · {skill?.title}
                    </span>
                  </div>
                  <div className="p-prompt">
                    <MathText text={t.prompt} />
                  </div>
                  <div className="p-write" aria-hidden="true">
                    <span>Решение:</span>
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* ───────────── Приложение А ───────────── */}
        {plan.modules.length > 0 && (
          <section className="p-page">
            <h2 className="p-h2">Приложение А. Ответы, подсказки и решения</h2>
            <p className="p-lead">
              Сначала реши задачу сам, потом сверяйся. Если ответ не сошёлся —
              прочитай подсказки и найди первый шаг, где ты отклонился от
              решения.
            </p>

            {plan.modules.map((m) => (
              <div className="p-appendix-module" key={m.skillId}>
                <h3 className="p-h3">
                  Модуль {m.index}. {m.lesson.title}
                </h3>
                {m.practiceTasks.map((t, k) => (
                  <div className="p-answer-block" key={t.id}>
                    <div className="p-answer-head">
                      <span className="p-task-num">
                        {m.index}.{k + 1}
                      </span>{' '}
                      <b>{t.title}</b>{' '}
                      <span className="p-answer-value">
                        · Ответ: <MathText text={t.answerDisplay} />
                      </span>
                    </div>
                    {t.hints && t.hints.length > 0 && (
                      <div className="p-hints">
                        <b>Подсказки:</b>
                        <ol>
                          {t.hints.map((h, i) => (
                            <li key={i}>
                              <MathText text={h} />
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}
                    <div className="p-solution">
                      <b>Решение:</b>
                      <ol className="p-steps">
                        {t.solution.map((s, i) => (
                          <li key={i}>
                            <div className="p-step-action">
                              <MathText text={s.action} />
                            </div>
                            <div className="p-why">
                              <b>Почему:</b> <MathText text={s.why} />
                            </div>
                            {s.trap && (
                              <div className="p-trap">
                                <b>Ловушка:</b> <MathText text={s.trap} />
                              </div>
                            )}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                ))}
              </div>
            ))}

            {finalTasks.length > 0 && (
              <div className="p-appendix-module">
                <h3 className="p-h3">Ответы к итоговому срезу</h3>
                <ol className="p-algo">
                  {finalTasks.map((t) => (
                    <li key={t.id}>
                      <b>{t.source}:</b>{' '}
                      <MathText text={t.answerDisplay} /> —{' '}
                      <MathText text={t.takeaway} />
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

function fmtScore(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}
