import { useEffect, useRef, useState } from 'react';
import { BLOCKS, SKILLS } from '../data/skills';
import type { ErrorReason, Task } from '../data/types';
import { clearDraft, loadDraft, saveDraft } from '../lib/drafts';
import { ERROR_REASONS } from '../lib/journal';
import { checkNumeric, parseNumeric } from '../lib/numeric';
import { formatSec, recordTiming } from '../lib/timing';
import { DifficultyDots } from './Bits';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconSpark,
  IconTarget,
  IconX,
} from './Icons';
import { MathText } from './MathText';

const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

type Result = 'idle' | 'wrong' | 'correct' | 'revealed';

export function PracticeRunner({
  task,
  position,
  nextTaskId,
  exitLabel = 'К тренажёру',
  timeLimitSec,
  onCheck,
  onReveal,
  onNext,
  onExit,
  onReason,
}: {
  task: Task;
  position: { index: number; total: number };
  nextTaskId: string | null;
  exitLabel?: string;
  timeLimitSec?: number | null;
  onCheck: (correct: boolean, hintsUsed: number) => void;
  onReveal: (hintsUsed: number) => void;
  onNext: () => void;
  onExit: () => void;
  onReason?: (reason: ErrorReason) => void;
}) {
  const draftKey = `practice:${task.id}`;
  const initialDraft = (() => {
    try {
      const d = JSON.parse(loadDraft(draftKey) || '{}') as { raw?: string; choice?: number | null };
      return d;
    } catch {
      return {} as { raw?: string; choice?: number | null };
    }
  })();
  const [raw, setRaw] = useState(initialDraft.raw ?? '');
  const [choice, setChoice] = useState<number | null>(initialDraft.choice ?? null);
  const [hintsShown, setHintsShown] = useState(0);
  const [result, setResult] = useState<Result>('idle');
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState<ErrorReason | undefined>(undefined);
  const startedAtRef = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);

  const hints = task.hints ?? [];
  const resolved = result === 'correct' || result === 'revealed';
  const skill = SKILLS[task.skill];
  const remaining = timeLimitSec ? Math.max(0, timeLimitSec - elapsed) : null;

  // Черновик ввода переживает перезагрузку страницы
  useEffect(() => {
    if (resolved) {
      clearDraft(draftKey);
      return;
    }
    saveDraft(draftKey, JSON.stringify({ raw, choice }));
  }, [draftKey, raw, choice, resolved]);

  // Таймер задачи
  useEffect(() => {
    if (resolved) return;
    const id = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAtRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [resolved]);

  const timeUp = Boolean(remaining !== null && remaining === 0 && !resolved && result === 'idle');
  useEffect(() => {
    if (!timeUp) return;
    setError(null);
    recordTiming(task.id, task.skill, Math.round((Date.now() - startedAtRef.current) / 1000));
    onReveal(hintsShown);
    setResult('revealed');
  }, [timeUp, onReveal, hintsShown, task.id, task.skill]);

  function finishTiming() {
    const sec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    recordTiming(task.id, task.skill, sec);
  }

  function check() {
    if (task.kind === 'numeric') {
      const value = raw.trim();
      if (!value) {
        setError('Введи ответ — или открой подсказку, если нужна помощь.');
        return;
      }
      if (parseNumeric(value) === null) {
        setError('Не могу разобрать ответ. Введи число или дробь, например 2,5 или 5/2.');
        return;
      }
      const ok =
        task.numeric !== undefined &&
        checkNumeric(value, task.numeric.value, task.numeric.tolerance);
      setError(null);
      finishTiming();
      onCheck(ok, hintsShown);
      setResult(ok ? 'correct' : 'wrong');
      return;
    }
    if (task.kind === 'choice') {
      if (choice === null) {
        setError('Выбери один из вариантов ответа.');
        return;
      }
      setError(null);
      const ok = choice === task.correctIndex;
      finishTiming();
      onCheck(ok, hintsShown);
      setResult(ok ? 'correct' : 'wrong');
      return;
    }
  }

  function reveal() {
    setError(null);
    finishTiming();
    onReveal(hintsShown);
    setResult('revealed');
  }

  function showHint() {
    if (hintsShown < hints.length) setHintsShown((n) => n + 1);
  }

  return (
    <div className="screen runner-screen practice-runner">
      <header className="runner-top">
        <button className="btn btn-ghost btn-sm" onClick={onExit}>
          <IconArrowLeft size={18} /> {exitLabel}
        </button>
        <div className="practice-run-meta">
          <span className="pill pill-analog">Аналог</span>
          <span className="muted small">
            {position.index + 1} из {position.total}
          </span>
          {!resolved && (
            <span
              className={`pill pill-soft practice-timer ${remaining !== null && remaining <= 30 ? 'warn' : ''}`}
              title={remaining !== null ? 'Осталось времени на задачу' : 'Время решения задачи'}
            >
              ⏱ {remaining !== null ? formatSec(remaining) : formatSec(elapsed)}
            </span>
          )}
        </div>
      </header>

      <main className="container runner-container">
        <div className="progress-head">
          <span className="progress-title">
            {skill?.title ?? 'Тренажёр'}
          </span>
          <span className="muted">{BLOCKS[task.block].short}</span>
        </div>
        <div className="progress">
          <div
            className="progress-bar"
            style={{
              width: `${((position.index + (resolved ? 1 : 0)) / Math.max(1, position.total)) * 100}%`,
            }}
          />
        </div>

        <section className="card task-card">
          <div className="task-meta">
            <span className="pill pill-analog">Аналог</span>
            <span className="pill pill-soft">{task.source}</span>
            {task.verified !== false && (
              <span className="pill pill-verified" title="Условие и решение проверены">
                ✓ проверено
              </span>
            )}
            <DifficultyDots n={task.difficulty} />
          </div>

          {task.title && <h1 className="practice-task-heading">{task.title}</h1>}

          <div className="prompt">
            <MathText text={task.prompt} />
          </div>
          {task.note && <p className="task-note">{task.note}</p>}

          {task.kind === 'numeric' && (
            <div className="answer-area">
              <label className="field-label" htmlFor="practice-answer">
                Твой ответ
              </label>
              <input
                id="practice-answer"
                className="input answer-input"
                value={raw}
                onChange={(e) => {
                  setRaw(e.target.value);
                  if (error) setError(null);
                  if (result === 'wrong') setResult('idle');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (!resolved) check();
                  }
                }}
                placeholder={task.inputHint ?? 'Число или дробь'}
                inputMode="text"
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
                disabled={resolved}
              />
              <p className="field-hint">
                Можно вводить целые, десятичные (2,5 или 2.5) и обыкновенные
                дроби (5/2).
              </p>
            </div>
          )}

          {task.kind === 'choice' && task.options && (
            <div className="answer-area">
              <span className="field-label">Выбери верный вариант</span>
              <div className="options" role="radiogroup" aria-label="Варианты ответа">
                {task.options.map((opt, i) => {
                  const isCorrectOpt = resolved && i === task.correctIndex;
                  const isWrongChoice =
                    resolved && i === choice && i !== task.correctIndex;
                  return (
                    <button
                      key={i}
                      type="button"
                      role="radio"
                      aria-checked={choice === i}
                      disabled={resolved}
                      className={`option ${choice === i ? 'selected' : ''} ${
                        isCorrectOpt ? 'option-correct' : ''
                      } ${isWrongChoice ? 'option-wrong' : ''}`}
                      onClick={() => {
                        setChoice(i);
                        if (error) setError(null);
                        if (result === 'wrong') setResult('idle');
                      }}
                    >
                      <span className="option-letter">{LETTERS[i]}</span>
                      <span className="option-text">
                        <MathText text={opt} />
                      </span>
                      {isCorrectOpt && (
                        <span className="option-mark option-mark-ok">
                          <IconCheck size={16} />
                        </span>
                      )}
                      {isWrongChoice && (
                        <span className="option-mark option-mark-bad">
                          <IconX size={16} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Подсказки */}
          {!resolved && (
            <div className="hints-box">
              {hintsShown > 0 && (
                <ol className="hint-list">
                  {hints.slice(0, hintsShown).map((h, i) => (
                    <li key={i} className="hint-item">
                      <span className="hint-label">Подсказка {i + 1}</span>
                      <span>
                        <MathText text={h} />
                      </span>
                    </li>
                  ))}
                </ol>
              )}
              {hintsShown < hints.length ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm hints-btn"
                  onClick={showHint}
                >
                  <IconSpark size={16} />
                  {hintsShown === 0
                    ? `Нужна подсказка? (1 из ${hints.length})`
                    : `Ещё подсказка (${hintsShown + 1} из ${hints.length})`}
                </button>
              ) : (
                <p className="micro">
                  Все подсказки открыты. Теперь попробуй довести решение сам.
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="input-error" role="alert">
              {error}
            </p>
          )}

          {result === 'wrong' && (
            <div className="feedback feedback-wrong" role="status">
              <div className="feedback-icon">
                <IconX size={18} />
              </div>
              <div>
                <b>Пока не верно.</b> Проверь вычисления или открой следующую
                подсказку. Можно попробовать ещё раз — попытки не ограничены.
              </div>
            </div>
          )}

          {result === 'wrong' && onReason && (
            <div className="reason-box">
              <span className="block-label">
                Почему не получилось? Отметь причину — она попадёт в журнал
                ошибок
              </span>
              <div className="reason-chips" role="group" aria-label="Причина ошибки">
                {ERROR_REASONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`reason-chip ${reason === r.id ? 'selected' : ''}`}
                    aria-pressed={reason === r.id}
                    onClick={() => {
                      setReason((prev) => (prev === r.id ? undefined : r.id));
                      onReason(r.id);
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {result === 'correct' && (
            <div className="feedback feedback-correct" role="status">
              <div className="feedback-icon">
                <IconCheck size={18} />
              </div>
              <div>
                <b>Верно! Задача решена.</b>{' '}
                {hintsShown === 0
                  ? 'Без подсказок — отличная работа.'
                  : `Подсказок открыто: ${hintsShown}. Попробуй следующую похожую задачу без подсказок.`}
              </div>
            </div>
          )}

          {result === 'revealed' && (
            <div className="feedback feedback-revealed" role="status">
              <div className="feedback-icon">
                <IconTarget size={18} />
              </div>
              <div>
                <b>Смотрим разбор.</b> Прочитай каждый шаг и постарайся через
                день решить эту задачу заново, не подглядывая.
              </div>
            </div>
          )}
        </section>

        {/* Решение */}
        {resolved && (
          <section className="card card-pad solution-card">
            <div className="takeaway solution-takeaway">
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

            <h2 className="block-label">Разбор по шагам</h2>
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

            <div className="train-row">
              <div className="train-icon">
                <IconSpark size={20} />
              </div>
              <div className="train-body">
                <span className="block-label">Что тренировать</span>
                <div className="train-title">{skill?.title}</div>
                <div className="train-lesson">
                  Урок «{skill?.lesson.title}» — {skill?.lesson.what}.
                </div>
              </div>
            </div>
          </section>
        )}

        <div className="runner-actions practice-actions">
          {!resolved ? (
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={reveal}
              >
                Показать решение
              </button>
              <button
                type="button"
                className="btn btn-primary btn-lg"
                onClick={check}
              >
                {result === 'wrong' ? 'Проверить ещё раз' : 'Проверить ответ'}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-lg"
                onClick={onExit}
              >
                {exitLabel === 'К модулю' ? 'К модулю' : 'К списку задач'}
              </button>
              {nextTaskId ? (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={onNext}
                >
                  Следующая задача <IconArrowRight size={20} />
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-lg"
                  onClick={onExit}
                >
                  Все задачи раздела решены <IconArrowRight size={20} />
                </button>
              )}
            </>
          )}
        </div>

        {!resolved && (
          <p className="micro center practice-runner-foot">
            Сначала попробуй сам. Подсказка открывает следующий шаг, а не весь
            ответ — так навык остаётся с тобой.
          </p>
        )}
      </main>
    </div>
  );
}
