import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { MockDef } from '../data/mocks';
import { SKILLS } from '../data/skills';
import type { Answer, MockAttempt, SelfScore, Task } from '../data/types';
import {
  getMockTasks,
  getOpenMockTasks,
  mockLevelLabel,
  schoolStyleEstimate,
  scoreMock,
} from '../lib/mock';
import { formatClock, formatDuration } from '../lib/storage';
import { Brand } from './Brand';
import { DifficultyDots, StatusBadge } from './Bits';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconChevron,
  IconClock,
  IconMinus,
  IconSpark,
  IconX,
} from './Icons';
import { MathText } from './MathText';

const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

const RATE_OPTIONS: {
  value: SelfScore;
  label: string;
  hint: string;
  icon: ReactNode;
}[] = [
  {
    value: 1,
    label: 'Решил(а) полностью',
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
    label: 'Не решил(а)',
    hint: 'Не получилось или не знал(а), с чего начать',
    icon: <IconX size={18} />,
  },
];

function YourAnswer({
  task,
  answer,
}: {
  task: Task;
  answer: Answer | undefined;
}) {
  if (!answer || answer.skipped) return <span className="muted">— пропущено</span>;
  if (task.kind === 'numeric') return <span className="answer-mono">{answer.raw}</span>;
  if (task.kind === 'choice') {
    if (typeof answer.choice !== 'number' || !task.options) return <span className="muted">—</span>;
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
    <span className="muted">— (решал(а) на бумаге)</span>
  );
}

export function MockScreen({
  mock,
  attempt,
  onChange,
  onAbort,
  onFinishExam,
  onFinishSelfCheck,
  onExitToList,
  onRetake,
}: {
  mock: MockDef;
  attempt: MockAttempt;
  onChange: (patch: Partial<MockAttempt>) => void;
  onAbort: () => void;
  onFinishExam: () => void;
  onFinishSelfCheck: () => void;
  onExitToList: () => void;
  onRetake: () => void;
}) {
  if (attempt.phase === 'exam') {
    return (
      <ExamPhase
        mock={mock}
        attempt={attempt}
        onChange={onChange}
        onAbort={onAbort}
        onFinishExam={onFinishExam}
      />
    );
  }
  if (attempt.phase === 'selfcheck') {
    return (
      <SelfCheckPhase
        mock={mock}
        attempt={attempt}
        onChange={onChange}
        onFinishSelfCheck={onFinishSelfCheck}
        onExitToList={onExitToList}
      />
    );
  }
  return (
    <ResultPhase
      mock={mock}
      attempt={attempt}
      onExitToList={onExitToList}
      onRetake={onRetake}
    />
  );
}

/* ───────────────────────────── Фаза 1: экзамен ───────────────────────────── */

function ExamPhase({
  mock,
  attempt,
  onChange,
  onAbort,
  onFinishExam,
}: {
  mock: MockDef;
  attempt: MockAttempt;
  onChange: (patch: Partial<MockAttempt>) => void;
  onAbort: () => void;
  onFinishExam: () => void;
}) {
  const tasks = useMemo(() => getMockTasks(mock), [mock]);
  const idx = Math.max(0, Math.min(attempt.currentIndex, tasks.length - 1));
  const task = tasks[idx];
  const [now, setNow] = useState(() => Date.now());
  const [raw, setRaw] = useState('');
  const [choice, setChoice] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [confirmAbort, setConfirmAbort] = useState(false);
  const autoRef = useRef(false);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const remaining = Math.max(0, Math.floor((attempt.deadlineAt - now) / 1000));
  useEffect(() => {
    if (remaining <= 0 && !autoRef.current) {
      autoRef.current = true;
      onFinishExam();
    }
  }, [remaining, onFinishExam]);

  // при переходе к другой задаче подставляем сохранённый ответ
  useEffect(() => {
    const a = attempt.answers[task.id];
    setRaw(a?.raw ?? '');
    setChoice(typeof a?.choice === 'number' ? a.choice : null);
    setError(null);
    setConfirmFinish(false);
  }, [task.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function buildCurrentAnswer(): Answer | null {
    if (task.kind === 'numeric') {
      const v = raw.trim();
      return v ? { raw: v } : null;
    }
    if (task.kind === 'choice') {
      return choice !== null ? { choice } : null;
    }
    const v = raw.trim();
    return v ? { raw: v } : null;
  }

  function missingAuto(answers: Record<string, Answer>): number {
    return tasks.filter(
      (t) =>
        t.kind !== 'open' &&
        (!answers[t.id] || answers[t.id].skipped),
    ).length;
  }

  function submit() {
    if (task.kind === 'numeric' && !raw.trim()) {
      setError('Введи ответ — или нажми «Пропустить задачу».');
      return;
    }
    if (task.kind === 'choice' && choice === null) {
      setError('Выбери вариант — или нажми «Пропустить задачу».');
      return;
    }
    const ans = buildCurrentAnswer();
    const answers = ans
      ? { ...attempt.answers, [task.id]: ans }
      : attempt.answers;
    setError(null);
    if (idx === tasks.length - 1) {
      onChange({ answers });
      if (missingAuto(answers) > 0) setConfirmFinish(true);
      else onFinishExam();
    } else {
      onChange({ answers, currentIndex: idx + 1 });
    }
  }

  function skip() {
    const answers = { ...attempt.answers, [task.id]: { skipped: true } };
    setError(null);
    if (idx === tasks.length - 1) {
      onChange({ answers });
      if (missingAuto(answers) > 0) setConfirmFinish(true);
      else onFinishExam();
    } else {
      onChange({ answers, currentIndex: idx + 1 });
    }
  }

  function jump(i: number) {
    if (i === idx) return;
    const ans = buildCurrentAnswer();
    const answers = ans ? { ...attempt.answers, [task.id]: ans } : attempt.answers;
    onChange({ answers, currentIndex: i });
  }

  const timerClass =
    remaining <= 5 * 60 ? 'danger' : remaining <= 10 * 60 ? 'warn' : '';
  const last = idx === tasks.length - 1;

  return (
    <div className="screen runner-screen mock-runner">
      <header className="runner-top mock-top">
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setConfirmAbort(true)}
        >
          <IconX size={18} /> Выйти
        </button>
        <div className="mock-top-title">{mock.title}</div>
        <div className={`timer mock-timer ${timerClass}`} aria-label="Осталось времени">
          <IconClock size={16} /> {formatClock(remaining)}
        </div>
      </header>

      <main className="container runner-container">
        {confirmAbort && (
          <div className="confirm-box mock-confirm">
            <p>
              Прервать пробник? Ответы и время не сохранятся как результат.
            </p>
            <div className="btn-row">
              <button className="btn btn-danger btn-sm" onClick={onAbort}>
                Да, прервать
              </button>
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmAbort(false)}
              >
                Продолжить пробник
              </button>
            </div>
          </div>
        )}

        <div className="progress-head">
          <span className="progress-title">
            Задача {idx + 1} из {tasks.length}
          </span>
          <span className="muted">Без подсказок · {mock.durationMin} минут</span>
        </div>
        <div className="progress">
          <div
            className="progress-bar"
            style={{ width: `${(idx / tasks.length) * 100}%` }}
          />
        </div>

        <div className="mock-chips" role="group" aria-label="Задачи пробника">
          {tasks.map((t, i) => {
            const a = attempt.answers[t.id];
            const answered = Boolean(a && !a.skipped);
            const skipped = Boolean(a && a.skipped);
            return (
              <button
                key={t.id}
                type="button"
                className={`mock-chip ${i === idx ? 'current' : ''} ${
                  answered ? 'answered' : ''
                } ${skipped ? 'skipped' : ''}`}
                onClick={() => jump(i)}
                aria-label={`Задача ${i + 1}${answered ? ', есть ответ' : skipped ? ', пропущена' : ''}`}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        <section className="card task-card">
          <div className="task-meta">
            <span className="pill">{task.source}</span>
            <span className="pill pill-soft">Пробник</span>
            <DifficultyDots n={task.difficulty} />
            <span className="skill-tag">{SKILLS[task.skill]?.title}</span>
          </div>

          <div className="prompt">
            <MathText text={task.prompt} />
          </div>
          {task.kind === 'open' && (
            <p className="task-note">
              Реши задачу на бумаге. Здесь можно записать краткий ответ или ход
              мысли — после пробника ты оценишь себя по эталону и чек-листу.
            </p>
          )}

          {task.kind === 'numeric' && (
            <div className="answer-area">
              <label className="field-label" htmlFor="mock-answer">
                Твой ответ
              </label>
              <input
                id="mock-answer"
                className="input answer-input"
                value={raw}
                onChange={(e) => {
                  setRaw(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submit();
                  }
                }}
                placeholder={task.inputHint ?? 'Число или дробь'}
                inputMode="text"
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
              />
            </div>
          )}

          {task.kind === 'choice' && task.options && (
            <div className="answer-area">
              <span className="field-label">Выбери верный вариант</span>
              <div className="options" role="radiogroup" aria-label="Варианты ответа">
                {task.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={choice === i}
                    className={`option ${choice === i ? 'selected' : ''}`}
                    onClick={() => {
                      setChoice(i);
                      if (error) setError(null);
                    }}
                  >
                    <span className="option-letter">{LETTERS[i]}</span>
                    <span className="option-text">
                      <MathText text={opt} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {task.kind === 'open' && (
            <div className="answer-area">
              <label className="field-label" htmlFor="mock-open">
                Краткий ответ или ход мысли <span className="muted">(необязательно)</span>
              </label>
              <textarea
                id="mock-open"
                className="textarea"
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                placeholder="Например: «Пусть M — пересечение…»"
                rows={3}
              />
            </div>
          )}

          {error && (
            <p className="input-error" role="alert">
              {error}
            </p>
          )}

          {confirmFinish && (
            <div className="confirm-box">
              <p>
                Остались задачи без ответа. Завершить пробник и перейти к
                проверке?
              </p>
              <div className="btn-row">
                <button className="btn btn-danger btn-sm" onClick={onFinishExam}>
                  Да, завершить
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setConfirmFinish(false)}
                >
                  Вернуться к задачам
                </button>
              </div>
            </div>
          )}
        </section>

        <div className="runner-actions">
          <button
            className="btn btn-ghost"
            onClick={() => jump(idx - 1)}
            disabled={idx === 0}
          >
            <IconArrowLeft size={18} /> Назад
          </button>
          <button className="btn btn-primary btn-lg" onClick={submit}>
            {last ? 'Завершить пробник' : 'Ответить и далее'}
            {!last && <IconArrowRight size={20} />}
          </button>
        </div>

        <div className="runner-skip">
          <button className="skip-link" onClick={skip}>
            Пропустить задачу
          </button>
        </div>
        <p className="micro center">
          Во время пробника ответы не проверяются. Баллы, разбор и журнал ошибок
          — после завершения.
        </p>
      </main>
    </div>
  );
}

/* ───────────────────────────── Фаза 2: самопроверка ───────────────────────────── */

function SelfCheckPhase({
  mock,
  attempt,
  onChange,
  onFinishSelfCheck,
  onExitToList,
}: {
  mock: MockDef;
  attempt: MockAttempt;
  onChange: (patch: Partial<MockAttempt>) => void;
  onFinishSelfCheck: () => void;
  onExitToList: () => void;
}) {
  const openTasks = useMemo(() => getOpenMockTasks(mock), [mock]);
  const allRated = openTasks.every(
    (t) => attempt.selfChecks[t.id] !== undefined,
  );

  function rate(taskId: string, value: SelfScore) {
    onChange({
      selfChecks: { ...attempt.selfChecks, [taskId]: value },
    });
  }

  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
        <button className="btn btn-ghost btn-sm" onClick={onExitToList}>
          <IconArrowLeft size={17} /> К пробникам
        </button>
      </header>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Пробник · самопроверка</span>
          <h1 className="display h2">Время вышло — оцени развёрнутые ответы</h1>
          <p className="lead">
            Автоматические задачи уже проверены. Осталось сверить с эталоном
            развёрнутые ответы (их {openTasks.length}) и честно поставить
            оценку. От этого зависит итоговый балл и журнал ошибок.
          </p>
        </section>

        {openTasks.map((task, i) => {
          const ans = attempt.answers[task.id];
          const current = attempt.selfChecks[task.id];
          return (
            <section className="card card-pad selfcheck-card" key={task.id}>
              <div className="selfcheck-head">
                <span className="eyebrow">
                  Развёрнутый ответ {i + 1} из {openTasks.length} · {task.source}
                </span>
                <h2 className="card-title">
                  {SKILLS[task.skill]?.title}
                </h2>
              </div>

              <div className="prompt prompt-small">
                <MathText text={task.prompt} />
              </div>

              <div className="selfcheck-block">
                <h3 className="block-label">Твой ответ</h3>
                {ans?.raw?.trim() ? (
                  <div className="your-answer">{ans.raw}</div>
                ) : (
                  <p className="muted">
                    Краткий ответ не записан — оцени по своему листку.
                  </p>
                )}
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

              <div className="selfcheck-rate">
                <h3 className="block-label">
                  Насколько твоё решение совпало с эталоном?
                </h3>
                <div className="rate-row" role="group" aria-label="Самооценка решения">
                  {RATE_OPTIONS.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      className={`rate-btn ${current === o.value ? 'selected' : ''}`}
                      aria-pressed={current === o.value}
                      onClick={() => rate(task.id, o.value)}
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
              ? 'Готово — можно смотреть результат и разбор.'
              : 'Оцени все развёрнутые ответы, чтобы продолжить.'}
          </div>
          <button
            className="btn btn-primary btn-lg"
            disabled={!allRated}
            onClick={onFinishSelfCheck}
          >
            Показать результат <IconArrowRight size={20} />
          </button>
        </div>
      </main>
    </div>
  );
}

/* ───────────────────────────── Фаза 3: результат ───────────────────────────── */

function ResultPhase({
  mock,
  attempt,
  onExitToList,
  onRetake,
}: {
  mock: MockDef;
  attempt: MockAttempt;
  onExitToList: () => void;
  onRetake: () => void;
}) {
  const res = useMemo(() => scoreMock(mock, attempt), [mock, attempt]);
  const firstBad = res.results.find((r) => r.status !== 'correct')?.task.id ?? null;
  const [openId, setOpenId] = useState<string | null>(firstBad);

  const verdict =
    res.level === 'high'
      ? 'Уверенный результат для письменного экзамена. Разбери редкие ошибки и поддерживай форму пробниками.'
      : res.level === 'medium'
        ? 'База есть, но до уверенного результата не хватает нескольких тем. Разбери ошибки и вернись к ним через тренажёр и повторение.'
        : 'Пока результат ниже цели. Не расстраивайся: разбери каждую ошибку, пройди соответствующие модули плана и пересдай пробник через несколько дней.';

  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
        <button className="btn btn-ghost btn-sm" onClick={onExitToList}>
          <IconArrowLeft size={17} /> К пробникам
        </button>
      </header>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">
            Пробник · {mock.title} · {mock.year}
          </span>
          <h1 className="display h2">
            {res.level === 'high'
              ? 'Отличный результат!'
              : res.level === 'medium'
                ? 'Есть база — двигаемся дальше'
                : 'Есть над чем поработать'}
          </h1>
          <p className="lead">{verdict}</p>
        </section>

        <section className="card card-pad mock-result-card">
          <div className="mock-result-score">
            <div className={`ring-wrap`}>
              <svg
                className="ring"
                viewBox="0 0 120 120"
                role="img"
                aria-label={`${Math.round(res.pct)} процентов`}
              >
                <circle className="ring-track" cx="60" cy="60" r="52" />
                <circle
                  className={`ring-fill level-${res.level}`}
                  cx="60"
                  cy="60"
                  r="52"
                  strokeDasharray={2 * Math.PI * 52}
                  strokeDashoffset={2 * Math.PI * 52 * (1 - Math.min(100, res.pct) / 100)}
                  transform="rotate(-90 60 60)"
                />
              </svg>
              <div className="ring-center">
                <div className="ring-num">{fmt(res.score)}</div>
                <div className="ring-sub">из {res.max}</div>
              </div>
            </div>
          </div>
          <div className="mock-result-info">
            <div className={`track-score level-${res.level} mock-result-level`}>
              <span className="track-score-num">{Math.round(res.pct)}%</span>
              <span className="track-score-label">{mockLevelLabel(res.level)}</span>
            </div>
            {(() => {
              const school = schoolStyleEstimate(res.score, res.max, mock.taskIds.length);
              return (
                <p className="field-hint school-estimate">
                  Ориентир по школьной шкале: <b>≈ {fmt(school.points)} из {school.maxPoints} баллов</b>{' '}
                  (если каждая задача ≈ 4 балла; официальные критерии школа не публикует).
                </p>
              );
            })()}
            <div className="mock-result-stats">
              <div>
                <b>
                  {res.correct} из {res.max}
                </b>
                <span>задач решено полностью</span>
              </div>
              <div>
                <b>{formatDuration(res.timeSpentSec)}</b>
                <span>время на пробник</span>
              </div>
              <div>
                <b>{res.max - res.correct}</b>
                <span>задач для разбора</span>
              </div>
            </div>
            <div className="btn-row">
              <button className="btn btn-primary btn-lg" onClick={onExitToList}>
                К пробникам <IconArrowRight size={20} />
              </button>
              <button className="btn btn-secondary btn-lg" onClick={onRetake}>
                Пересдать
              </button>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Разбор</span>
              <h2 className="section-title">Все задачи пробника</h2>
            </div>
            <p className="section-sub">
              Открой каждую задачу: свой ответ, верный ответ, главная идея и
              шаги решения. Ошибки уже добавлены в журнал.
            </p>
          </div>

          <div className="review-list">
            {res.results.map((r, i) => {
              const t = r.task;
              const open = openId === t.id;
              const ans = attempt.answers[t.id];
              return (
                <article
                  className={`card task-review status-${r.status} ${open ? 'open' : ''}`}
                  key={t.id}
                >
                  <button
                    type="button"
                    className="review-head"
                    onClick={() => setOpenId(open ? null : t.id)}
                    aria-expanded={open}
                  >
                    <span className="review-index">{i + 1}</span>
                    <span className="review-head-main">
                      <span className="review-skill">
                        {SKILLS[t.skill]?.title}
                      </span>
                      <span className="review-source">
                        {t.source} · {t.kind === 'open' ? 'развёрнутый ответ' : 'автопроверка'}
                      </span>
                    </span>
                    <StatusBadge status={r.status} />
                    <span className={`review-chevron ${open ? 'open' : ''}`}>
                      <IconChevron size={20} />
                    </span>
                  </button>
                  {open && (
                    <div className="review-body">
                      <div className="prompt prompt-small">
                        <MathText text={t.prompt} />
                      </div>
                      <div className="answer-compare">
                        <div className="compare-box">
                          <span className="compare-label">Твой ответ</span>
                          <div className="compare-value">
                            <YourAnswer task={t} answer={ans} />
                            {t.kind === 'open' &&
                              attempt.selfChecks[t.id] !== undefined && (
                                <div className="muted small">
                                  самооценка:{' '}
                                  {attempt.selfChecks[t.id] === 1
                                    ? 'полностью'
                                    : attempt.selfChecks[t.id] === 0.5
                                      ? 'частично'
                                      : 'не решил(а)'}
                                </div>
                              )}
                          </div>
                        </div>
                        <div className="compare-box compare-right">
                          <span className="compare-label">Верный ответ</span>
                          <div className="compare-value">
                            <MathText text={t.answerDisplay} />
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
                            <MathText text={t.takeaway} />
                          </div>
                        </div>
                      </div>
                      {t.open?.criteria && (
                        <div className="review-block">
                          <h3 className="block-label">Чек-лист эталона</h3>
                          <ul className="criteria-list">
                            {t.open.criteria.map((c, k) => (
                              <li key={k}>
                                <span className="criteria-num">{k + 1}</span>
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
                          {t.kind === 'open' ? 'Эталонное решение' : 'Разбор по шагам'}
                        </h3>
                        <ol className="solution-list">
                          {t.solution.map((s, k) => (
                            <li className="solution-step" key={k}>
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
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <div className="results-actions">
          <button className="btn btn-primary btn-lg" onClick={onExitToList}>
            К пробникам <IconArrowRight size={20} />
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onRetake}>
            Пересдать пробник
          </button>
        </div>
      </main>
    </div>
  );
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}
