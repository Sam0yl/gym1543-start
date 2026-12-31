import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { LESSONS } from '../data/lessons';
import { COMMITTEE_QUESTIONS, ORAL_TICKETS } from '../data/oral';
import type { OralTicket } from '../data/oral';
import { SKILLS } from '../data/skills';
import type { OralAttempt, SelfScore } from '../data/types';
import { formatClock, formatDate, formatDuration } from '../lib/storage';
import { findAnyTask } from '../lib/tutor';
import { Brand } from './Brand';
import { DifficultyDots } from './Bits';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCamera,
  IconCheck,
  IconClock,
  IconFlag,
  IconMinus,
  IconTarget,
  IconX,
} from './Icons';
import { MathText } from './MathText';

type Stage = 'select' | 'prep' | 'defend' | 'result';

const RATING_OPTIONS: { value: SelfScore; label: string; icon: ReactNode }[] = [
  { value: 1, label: 'Рассказал(а) полностью', icon: <IconCheck size={16} /> },
  { value: 0.5, label: 'С подсказками / не всё', icon: <IconMinus size={16} /> },
  { value: 0, label: 'Не смог(ла)', icon: <IconX size={16} /> },
];

function fmtScore(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}

export function Oral({
  history,
  backLabel,
  onBack,
  onSaveAttempt,
}: {
  history: OralAttempt[];
  backLabel: string;
  onBack: () => void;
  onSaveAttempt: (attempt: OralAttempt) => void;
}) {
  const [stage, setStage] = useState<Stage>('select');
  const [ticket, setTicket] = useState<OralTicket | null>(null);
  const [prepLeft, setPrepLeft] = useState(0);
  const [prepElapsed, setPrepElapsed] = useState(0);
  const prepStartRef = useRef(0);
  const [taskIndex, setTaskIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, SelfScore>>({});
  const [revealed, setRevealed] = useState(false);
  const [attemptStart, setAttemptStart] = useState(0);
  const [lastAttempt, setLastAttempt] = useState<OralAttempt | null>(null);

  const tasks = useMemo(
    () =>
      (ticket?.taskIds ?? [])
        .map((id) => findAnyTask(id))
        .filter((t): t is NonNullable<typeof t> => Boolean(t)),
    [ticket],
  );

  // Таймер подготовки (40 минут)
  useEffect(() => {
    if (stage !== 'prep' || !ticket) return;
    const total = ticket.minutes * 60;
    const tick = () => {
      const elapsed = Math.floor((Date.now() - prepStartRef.current) / 1000);
      setPrepElapsed(elapsed);
      setPrepLeft(Math.max(0, total - elapsed));
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, [stage, ticket]);

  function chooseTicket(t: OralTicket) {
    setTicket(t);
    setTaskIndex(0);
    setRatings({});
    setRevealed(false);
    setLastAttempt(null);
    prepStartRef.current = Date.now();
    setPrepLeft(t.minutes * 60);
    setPrepElapsed(0);
    setAttemptStart(Date.now());
    setStage('prep');
    window.scrollTo(0, 0);
  }

  function startDefend() {
    setTaskIndex(0);
    setRevealed(false);
    setStage('defend');
    window.scrollTo(0, 0);
  }

  function finishDefend() {
    if (!ticket) return;
    const taskIds = ticket.taskIds;
    const score: number = taskIds.reduce<number>(
      (a, id) => a + (ratings[id] ?? 0),
      0,
    );
    const max = taskIds.length;
    const passed = max > 0 && score >= max * 0.75;
    const attempt: OralAttempt = {
      id: `oral-${Date.now()}`,
      ticketId: ticket.id,
      date: Date.now(),
      ratings: { ...ratings },
      durationSec: Math.max(0, Math.round((Date.now() - attemptStart) / 1000)),
      passed,
    };
    onSaveAttempt(attempt);
    setLastAttempt(attempt);
    setStage('result');
    window.scrollTo(0, 0);
  }

  function nextTask() {
    if (taskIndex + 1 >= tasks.length) {
      finishDefend();
    } else {
      setTaskIndex((i) => i + 1);
      setRevealed(false);
      window.scrollTo(0, 0);
    }
  }

  function backToTickets() {
    setStage('select');
    setTicket(null);
    window.scrollTo(0, 0);
  }

  // ───────────────────────────── Выбор билета ─────────────────────────────
  if (stage === 'select' || !ticket) {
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
            <span className="eyebrow">Устный экзамен · с записью рассказа</span>
            <h1 className="display h2">У доски: объясни решение словами</h1>
            <p className="lead">
              На устном экзамене в 1543 важно не только решить, но и рассказать
              решение комиссии. Выбери билет: 40 минут на подготовку на бумаге,
              затем — рассказ вслух с записью, эталон, вопросы комиссии и
              честная самооценка.
            </p>
            <div className="meta-row">
              <span className="meta-chip">
                <IconClock size={16} /> 40 минут на подготовку
              </span>
              <span className="meta-chip">
                <IconTarget size={16} /> 2 задачи + вопросы комиссии
              </span>
              <span className="meta-chip">
                <IconCamera size={16} /> запись ответа
              </span>
            </div>
          </section>

          <div className="oral-tickets">
            {(() => {
              const passedIds = new Set(history.filter((a) => a.passed).map((a) => a.ticketId));
              const recommendedTicket =
                ORAL_TICKETS.find((t) => !passedIds.has(t.id)) ?? ORAL_TICKETS[0];
              return (
                <section className="card card-pad oral-next" aria-label="Рекомендуемый билет">
                  <span className="eyebrow">Рекомендуемый следующий</span>
                  <h2>{recommendedTicket.title}</h2>
                  <p className="oral-ticket-sub">{recommendedTicket.subtitle}</p>
                  <div className="oral-ticket-foot">
                    <span className="muted small">
                      {recommendedTicket.minutes} мин · 2 задачи + вопросы комиссии
                    </span>
                    <button
                      className="btn btn-primary btn-lg"
                      onClick={() => chooseTicket(recommendedTicket)}
                    >
                      Взять билет <IconArrowRight size={20} />
                    </button>
                  </div>
                </section>
              );
            })()}

            {[
              { from: 0, to: 10, label: 'Билеты 1–10', hint: 'Основные темы' },
              { from: 10, to: 20, label: 'Билеты 11–20', hint: 'Геометрия, физика и числа' },
            ].map((group) => (
              <details className="card card-pad oral-group" key={group.label}>
                <summary className="oral-group-summary">
                  <span className="oral-group-text">
                    <span className="eyebrow">{group.label}</span>
                    <b>{group.hint}</b>
                    <small>{group.to - group.from} билетов</small>
                  </span>
                  <span className="data-chevron" aria-hidden="true" />
                </summary>
                <div className="oral-tickets-inner">
                  {ORAL_TICKETS.slice(group.from, group.to).map((t) => {
                    const tTickets = t.taskIds
                      .map((id) => findAnyTask(id))
                      .filter((x): x is NonNullable<typeof x> => Boolean(x));
                    return (
                      <article className="card card-pad oral-ticket" key={t.id}>
                        <div className="oral-ticket-head">
                          <div>
                            <span className="eyebrow">Билет</span>
                            <h2>{t.title}</h2>
                            <p className="oral-ticket-sub">{t.subtitle}</p>
                          </div>
                          <div className="oral-ticket-time">
                            <IconClock size={15} /> {t.minutes} мин
                          </div>
                        </div>
                        <ul className="oral-ticket-tasks">
                          {tTickets.map((task) => (
                            <li key={task.id}>
                              <span className="pill pill-soft">{task.source}</span>
                              <span>{task.title ?? SKILLS[task.skill]?.title}</span>
                              <DifficultyDots n={task.difficulty} />
                            </li>
                          ))}
                        </ul>
                        <div className="oral-ticket-foot">
                          <span className="muted small">
                            Вопросы комиссии: {t.questions.length}
                          </span>
                          <button
                            className="btn btn-primary btn-lg"
                            onClick={() => chooseTicket(t)}
                          >
                            Взять билет <IconArrowRight size={20} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </details>
            ))}
          </div>

          <div className="note note-info review-note">
            <IconFlag size={20} />
            <div>
              <b>Как проходит устный экзамен.</b> 1) Подготовка: решаешь задачи
              на бумаге, 40 минут. 2) Ответ: рассказываешь решение вслух — можно
              записать себя на микрофон и послушать. 3) Сверка: открываешь
              эталон, чек-лист и вопросы комиссии. 4) Самооценка: полностью /
              с подсказками / не смог(ла). Экзамен сдан, если набрано не меньше
              75% баллов.
            </div>
          </div>

          {history.length > 0 && (
            <section className="section">
              <div className="section-head">
                <div>
                  <span className="eyebrow">История</span>
                  <h2 className="section-title">Прошлые попытки</h2>
                </div>
              </div>
              <div className="card oral-history">
                {history
                  .slice()
                  .reverse()
                  .map((a) => {
                    const t = ORAL_TICKETS.find((x) => x.id === a.ticketId);
                    const max = t?.taskIds.length ?? 0;
                    const score: number = Object.values(a.ratings).reduce<number>(
                      (x, y) => x + y,
                      0,
                    );
                    return (
                      <div className="oral-history-row" key={a.id}>
                        <span
                          className={`status-badge ${
                            a.passed ? 'status-correct' : 'status-wrong'
                          }`}
                        >
                          {a.passed ? (
                            <>
                              <IconCheck size={15} /> Сдано
                            </>
                          ) : (
                            <>
                              <IconX size={15} /> Не сдано
                            </>
                          )}
                        </span>
                        <span className="oral-history-main">
                          <b>{t?.title ?? a.ticketId}</b>
                          <span>
                            {formatDate(a.date)} · {fmtScore(score)} из {max} ·{' '}
                            {formatDuration(a.durationSec)}
                          </span>
                        </span>
                      </div>
                    );
                  })}
              </div>
            </section>
          )}
        </main>
      </div>
    );
  }

  // ───────────────────────────── Подготовка ─────────────────────────────
  if (stage === 'prep') {
    return (
      <div className="screen">
        <header className="topbar">
          <Brand />
          <button className="btn btn-ghost btn-sm" onClick={backToTickets}>
            <IconArrowLeft size={17} /> Сменить билет
          </button>
        </header>

        <main className="container narrow">
          <section className="hero compact">
            <span className="eyebrow">Подготовка · {ticket.minutes} минут</span>
            <h1 className="display h2">{ticket.title}</h1>
            <p className="lead">
              Реши задачи на бумаге и подготовь рассказ: что дано, что нужно
              найти или доказать, каждый шаг с обоснованием. Ответы и решения
              откроются на следующем этапе.
            </p>
            <div className="meta-row">
              <span className={`meta-chip timer-chip ${prepLeft <= 300 ? 'warn' : ''}`}>
                <IconClock size={16} /> Осталось: {formatClock(prepLeft)}
              </span>
              <span className="meta-chip">
                Подготовка идёт: {formatDuration(prepElapsed)}
              </span>
            </div>
          </section>

          {tasks.map((task, i) => (
            <section className="card card-pad oral-task-prep" key={task.id}>
              <div className="task-meta">
                <span className="pill">Задача {i + 1}</span>
                <span className="pill pill-soft">{task.source}</span>
                <span className="skill-tag">{SKILLS[task.skill]?.title}</span>
              </div>
              <div className="prompt">
                <MathText text={task.prompt} />
              </div>
              <p className="task-note">
                Реши на бумаге. На экзамене решение записывают, а затем
                рассказывают преподавателям.
              </p>
            </section>
          ))}

          <section className="card card-pad oral-questions-card">
            <span className="eyebrow">Вопросы комиссии</span>
            <h2 className="card-title">К чему быть готовым(ой)</h2>
            <ol className="lesson-questions">
              {[...ticket.questions, COMMITTEE_QUESTIONS[0]].map((q, i) => (
                <li key={i}>
                  <MathText text={q} />
                </li>
              ))}
            </ol>
            <p className="field-hint">
              На эти вопросы не нужно отвечать письменно — подготовь ответ
              вслух.
            </p>
          </section>

          <div className="oral-prep-actions">
            <button className="btn btn-secondary btn-lg" onClick={backToTickets}>
              <IconArrowLeft size={18} /> Другой билет
            </button>
            <button className="btn btn-primary btn-lg" onClick={startDefend}>
              Я готов(а) отвечать <IconArrowRight size={20} />
            </button>
          </div>
        </main>
      </div>
    );
  }

  // ───────────────────────────── Ответ у доски ─────────────────────────────
  if (stage === 'defend') {
    const task = tasks[taskIndex];
    if (!task) {
      // защита от пустого билета
      return (
        <div className="screen">
          <main className="container narrow">
            <button className="btn btn-secondary" onClick={backToTickets}>
              К билетам
            </button>
          </main>
        </div>
      );
    }
    const lesson = LESSONS[task.skill];
    const rating = ratings[task.id];
    const isLast = taskIndex + 1 >= tasks.length;
    const questions = [
      COMMITTEE_QUESTIONS[0],
      COMMITTEE_QUESTIONS[1],
      ...(lesson?.oralQuestions.slice(0, 1) ?? []),
    ];

    return (
      <div className="screen">
        <header className="topbar">
          <Brand />
          <button className="btn btn-ghost btn-sm" onClick={backToTickets}>
            <IconArrowLeft size={17} /> К билетам
          </button>
        </header>

        <main className="container narrow">
          <section className="hero compact">
            <span className="eyebrow">
              Ответ у доски · {ticket.title}
            </span>
            <h1 className="display h2">
              Задача {taskIndex + 1} из {tasks.length}
            </h1>
            <p className="lead">
              Расскажи решение вслух так, как будто перед тобой комиссия:
              «Дано… Нужно доказать / найти… Шаг первый…». Можно записать себя
              на микрофон и послушать.
            </p>
          </section>

          <section className="card card-pad oral-task-prep">
            <div className="task-meta">
              <span className="pill">Задача {taskIndex + 1}</span>
              <span className="pill pill-soft">{task.source}</span>
              <span className="skill-tag">{SKILLS[task.skill]?.title}</span>
            </div>
            <div className="prompt">
              <MathText text={task.prompt} />
            </div>
          </section>

          <Recorder key={task.id} />

          <section className="card card-pad oral-reference">
            <div className="oral-reference-head">
              <div>
                <span className="eyebrow">Сверка</span>
                <h2 className="card-title">Эталон, чек-лист и вопросы комиссии</h2>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setRevealed((v) => !v)}
              >
                {revealed ? 'Скрыть эталон' : 'Показать эталон'}
              </button>
            </div>
            {!revealed ? (
              <p className="field-hint">
                Сначала расскажи своё решение — и только потом открывай эталон.
                Так тренировка честнее.
              </p>
            ) : (
              <>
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
                  <h3 className="block-label">Эталонное решение</h3>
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
                <div className="takeaway">
                  <div className="takeaway-icon">
                    <IconTarget size={18} />
                  </div>
                  <div>
                    <b>Главная идея</b>
                    <div>
                      <MathText text={task.takeaway} />
                    </div>
                  </div>
                </div>
              </>
            )}
            <div className="review-block">
              <h3 className="block-label">Вопросы комиссии</h3>
              <ol className="lesson-questions">
                {questions.map((q, i) => (
                  <li key={i}>
                    <MathText text={q} />
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section className="card card-pad oral-rating">
            <h3 className="block-label">Как ты ответил(а) на эту задачу?</h3>
            <div className="rate-row" role="group" aria-label="Самооценка устного ответа">
              {RATING_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className={`rate-btn ${rating === o.value ? 'selected' : ''}`}
                  aria-pressed={rating === o.value}
                  onClick={() =>
                    setRatings((prev) => ({ ...prev, [task.id]: o.value }))
                  }
                >
                  <span className="rate-icon">{o.icon}</span>
                  <span className="rate-text">
                    <b>{o.label}</b>
                  </span>
                </button>
              ))}
            </div>
            <div className="oral-defend-actions">
              <button
                className="btn btn-secondary btn-lg"
                onClick={() => {
                  setRatings((prev) => ({ ...prev, [task.id]: 0 }));
                  nextTask();
                }}
              >
                Пропустить задачу
              </button>
              <button
                className="btn btn-primary btn-lg"
                onClick={nextTask}
                disabled={rating === undefined}
              >
                {isLast ? 'Завершить экзамен' : 'Следующая задача'}{' '}
                <IconArrowRight size={20} />
              </button>
            </div>
            {rating === undefined && (
              <p className="field-hint">
                Выбери оценку — или нажми «Пропустить задачу».
              </p>
            )}
          </section>
        </main>
      </div>
    );
  }

  // ───────────────────────────── Результат ─────────────────────────────
  const attempt = lastAttempt;
  if (!attempt) return null;
  const max = ticket.taskIds.length;
  const score: number = Object.values(attempt.ratings).reduce<number>(
    (a, b) => a + b,
    0,
  );
  const passed = attempt.passed;
  const advice = passed
    ? 'Экзамен сдан. Повтори билеты с доказательствами и попробуй рассказать решение за 10 минут без подготовки.'
    : 'Пока не хватает: вернись к уроку модуля, разбери эталон по шагам и попробуй сдать этот же билет ещё раз через 1–2 дня.';

  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
        <button className="btn btn-ghost btn-sm" onClick={backToTickets}>
          <IconArrowLeft size={17} /> К билетам
        </button>
      </header>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Устный экзамен · результат</span>
          <h1 className="display h2">
            {passed ? 'Экзамен сдан!' : 'Нужно ещё потренироваться'}
          </h1>
          <p className="lead">{advice}</p>
        </section>

        <section className={`card card-pad oral-result-card ${passed ? 'passed' : 'failed'}`}>
          <div className="oral-result-score">
            <span className="oral-result-num">
              {fmtScore(score)} <span>/ {max}</span>
            </span>
            <span className={`status-badge ${passed ? 'status-correct' : 'status-wrong'}`}>
              {passed ? (
                <>
                  <IconCheck size={15} /> Сдано
                </>
              ) : (
                <>
                  <IconX size={15} /> Не сдано
                </>
              )}
            </span>
          </div>
          <div className="oral-result-meta">
            <span>
              <IconClock size={15} /> {formatDuration(attempt.durationSec)}
            </span>
            <span>
              {ticket.title}
            </span>
          </div>
          <div className="oral-result-tasks">
            {ticket.taskIds.map((id) => {
              const task = findAnyTask(id);
              const r = attempt.ratings[id];
              if (!task) return null;
              return (
                <div className="oral-result-task" key={id}>
                  <span className="oral-result-task-name">
                    {task.title ?? SKILLS[task.skill]?.title}
                  </span>
                  <span className={`diag-label ${r === 1 ? 'diag-maint' : r === 0.5 ? 'diag-partial' : 'diag-gap'}`}>
                    {r === 1
                      ? 'полностью'
                      : r === 0.5
                        ? 'частично'
                        : 'не смог(ла)'}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        <div className="results-actions">
          <button className="btn btn-primary btn-lg" onClick={backToTickets}>
            К билетам <IconArrowRight size={20} />
          </button>
          <button
            className="btn btn-secondary btn-lg"
            onClick={() => chooseTicket(ticket)}
          >
            Пройти этот билет ещё раз
          </button>
        </div>
      </main>
    </div>
  );
}

/* ───────────────────────────── Запись голоса ───────────────────────────── */

function Recorder() {
  const [state, setState] = useState<'idle' | 'recording' | 'ready' | 'error'>('idle');
  const [seconds, setSeconds] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      try {
        recorderRef.current?.stop();
      } catch {
        // ignore
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  async function start() {
    setMessage(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setState('error');
      setMessage(
        'На этом устройстве запись звука недоступна — расскажи решение вслух без записи, а проверить себя можно по эталону и чек-листу.',
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: rec.mimeType || 'audio/webm',
        });
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        const u = URL.createObjectURL(blob);
        urlRef.current = u;
        setUrl(u);
        setState('ready');
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
      };
      recorderRef.current = rec;
      rec.start();
      setState('recording');
      setSeconds(0);
      timerRef.current = window.setInterval(
        () => setSeconds((s) => s + 1),
        1000,
      );
    } catch {
      setState('error');
      setMessage(
        'Не удалось получить доступ к микрофону. Разреши доступ в настройках браузера или просто расскажи решение вслух без записи.',
      );
    }
  }

  function stop() {
    try {
      recorderRef.current?.stop();
    } catch {
      // ignore
    }
  }

  return (
    <section className="card card-pad oral-recorder">
      <div className="oral-recorder-head">
        <div>
          <span className="eyebrow">Запись ответа · по желанию</span>
          <h2 className="card-title">Запиши свой рассказ и послушай</h2>
        </div>
        {state === 'idle' && (
          <button className="btn btn-primary btn-lg" onClick={start}>
            <IconCamera size={18} /> Начать запись
          </button>
        )}
        {state === 'recording' && (
          <button className="btn btn-danger btn-lg" onClick={stop}>
            <IconX size={18} /> Остановить запись
          </button>
        )}
        {state === 'ready' && (
          <button className="btn btn-secondary btn-lg" onClick={start}>
            <IconCamera size={18} /> Записать заново
          </button>
        )}
      </div>
      {state === 'recording' && (
        <div className="rec-indicator" role="status">
          <span className="rec-dot" /> Идёт запись… {formatClock(seconds)}
        </div>
      )}
      {state === 'ready' && url && (
        <div className="rec-playback">
          <audio controls src={url} />
          <p className="field-hint">
            Послушай себя: всё ли объяснил(а) словами? Понятно ли, почему
            каждый шаг верен?
          </p>
        </div>
      )}
      {message && (
        <p className="note note-info" role="status">
          {message}
        </p>
      )}
      {state === 'idle' && (
        <p className="field-hint">
          Запись нужна только для самопроверки. Аудио остаётся в памяти
          браузера, никуда не отправляется и исчезнет после выхода с экрана.
        </p>
      )}
    </section>
  );
}
