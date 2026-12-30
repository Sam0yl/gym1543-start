import { BLOCKS } from '../data/skills';
import type { PracticeAttempt } from '../data/types';
import type { TutorModule } from '../lib/tutor';
import { Brand } from './Brand';
import { DifficultyDots } from './Bits';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBook,
  IconCheck,
  IconClock,
  IconFlag,
  IconPen,
  IconSpark,
  IconTarget,
  IconX,
} from './Icons';
import { MathText } from './MathText';

export function ModuleScreen({
  module: m,
  totalModules,
  attempts,
  hasNext,
  nextTitle,
  onOpenPracticeTask,
  onStartPractice,
  onLessonDone,
  onToggleOral,
  onNextModule,
  onOpenPrint,
  onBack,
}: {
  module: TutorModule;
  totalModules: number;
  attempts: Record<string, PracticeAttempt>;
  hasNext: boolean;
  nextTitle?: string;
  onOpenPracticeTask: (taskId: string) => void;
  onStartPractice: () => void;
  onLessonDone: () => void;
  onToggleOral: () => void;
  onNextModule: () => void;
  onOpenPrint: () => void;
  onBack: () => void;
}) {
  const lesson = m.lesson;
  const done = m.lessonDone && m.practiceDone;
  const practicePct = m.practiceTasks.length
    ? (m.solvedCount / m.practiceTasks.length) * 100
    : 0;

  function scrollToId(id: string) {
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  }

  function handleLessonDone() {
    onLessonDone();
    scrollToId('module-practice');
  }

  return (
    <div className="screen module-screen">
      <header className="topbar">
        <Brand />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> К плану
        </button>
      </header>

      <main className="container narrow">
        <section className="hero compact module-hero">
          <span className="eyebrow">
            Модуль {m.index} из {totalModules} · {BLOCKS[m.block].short}
          </span>
          <h1 className="display h2">{lesson.title}</h1>
          <p className="lead">{lesson.goal}</p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconClock size={16} /> урок ≈ {lesson.minutes} мин
            </span>
            <span className="meta-chip">
              <IconTarget size={16} /> {m.practiceTasks.length}{' '}
              {plural(m.practiceTasks.length, 'задача', 'задачи', 'задач')} практики
            </span>
            <span className={`meta-chip diag-chip diag-${m.diagnosticLabel === 'пробел' ? 'gap' : m.diagnosticLabel === 'частично' ? 'partial' : 'maint'}`}>
              {m.diagnosticLabel} · {m.diagnosticNote}
            </span>
          </div>

          <div className="module-steps">
            <div className={`module-step ${m.lessonDone ? 'done' : 'active'}`}>
              <span className="module-step-num">
                {m.lessonDone ? <IconCheck size={15} /> : '1'}
              </span>
              Урок
            </div>
            <div
              className={`module-step ${
                m.practiceDone ? 'done' : m.lessonDone ? 'active' : ''
              }`}
            >
              <span className="module-step-num">
                {m.practiceDone ? <IconCheck size={15} /> : '2'}
              </span>
              Практика {m.solvedCount}/{m.practiceTasks.length}
            </div>
            <div className={`module-step ${m.oralDone ? 'done' : ''}`}>
              <span className="module-step-num">
                {m.oralDone ? <IconCheck size={15} /> : '3'}
              </span>
              Устный вопрос
            </div>
          </div>
        </section>

        {done && (
          <section className="module-done-banner">
            <div className="feedback feedback-correct">
              <div className="feedback-icon">
                <IconCheck size={18} />
              </div>
              <div>
                <b>Модуль пройден!</b> Урок изучен, все задачи практики решены
                верно.{' '}
                {m.oralDone
                  ? 'Устный ответ отмечен — отлично!'
                  : 'Остался устный вопрос: ответь вслух на вопросы ниже.'}
              </div>
            </div>
          </section>
        )}

        {/* ───────────── Урок ───────────── */}
        <section className="card card-pad module-lesson" id="module-lesson">
          <div className="module-section-head">
            <div className="module-section-icon">
              <IconBook size={20} />
            </div>
            <div>
              <span className="eyebrow">Шаг 1 · Урок</span>
              <h2>Разбираем метод</h2>
            </div>
          </div>

          <div className="lesson-block">
            <h3 className="block-label">Как узнать этот тип задач</h3>
            <ul className="lesson-recognize">
              {lesson.recognize.map((r, i) => (
                <li key={i}>
                  <IconTarget size={16} />
                  <span>
                    <MathText text={r} />
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lesson-block">
            <h3 className="block-label">Теория</h3>
            {lesson.theory.map((p, i) => (
              <p className="lesson-theory" key={i}>
                <MathText text={p} />
              </p>
            ))}
          </div>

          <div className="lesson-block">
            <h3 className="block-label">Алгоритм</h3>
            <ol className="lesson-algo">
              {lesson.steps.map((s, i) => (
                <li key={i}>
                  <b>{s.title}.</b> <MathText text={s.text} />
                </li>
              ))}
            </ol>
          </div>

          <div className="lesson-block lesson-example">
            <h3 className="block-label">Разобранный пример из экзамена</h3>
            <p className="lesson-example-intro">
              <MathText text={lesson.exampleIntro} />
            </p>
            <div className="task-meta">
              <span className="pill">{m.exampleTask.source}</span>
              <DifficultyDots n={m.exampleTask.difficulty} />
              <span className="pill pill-soft">прототип</span>
            </div>
            <div className="prompt prompt-small lesson-example-prompt">
              <MathText text={m.exampleTask.prompt} />
            </div>
            <ol className="solution-list">
              {m.exampleTask.solution.map((s, i) => (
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
            <div className="takeaway">
              <div className="takeaway-icon">
                <IconSpark size={18} />
              </div>
              <div>
                <b>Главная идея</b>
                <div>
                  <MathText text={m.exampleTask.takeaway} />
                </div>
              </div>
            </div>
          </div>

          <div className="lesson-block">
            <h3 className="block-label">Типичные ошибки</h3>
            <ul className="mistake-list">
              {lesson.mistakes.map((t, i) => (
                <li key={i}>
                  <IconX size={16} />
                  <span>
                    <MathText text={t} />
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lesson-block">
            <h3 className="block-label">Вопросы для самопроверки</h3>
            <ol className="lesson-questions">
              {lesson.oralQuestions.map((q, i) => (
                <li key={i}>
                  <MathText text={q} />
                </li>
              ))}
            </ol>
            <p className="field-hint">
              Ответь вслух, не подглядывая. Потом проверь себя по теории и
              разобранному примеру.
            </p>
          </div>

          <div className="lesson-block">
            <h3 className="block-label">Запомни</h3>
            <ul className="lesson-summary">
              {lesson.summary.map((s, i) => (
                <li key={i}>
                  <IconCheck size={16} />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lesson-actions">
            {!m.lessonDone ? (
              <button className="btn btn-primary btn-lg" onClick={handleLessonDone}>
                <IconCheck size={18} /> Урок разобран(а) — к практике
              </button>
            ) : (
              <>
                <span className="lesson-done-chip">
                  <IconCheck size={16} /> Урок изучен
                </span>
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => scrollToId('module-practice')}
                >
                  К практике <IconArrowRight size={16} />
                </button>
              </>
            )}
          </div>
        </section>

        {/* ───────────── Практика ───────────── */}
        <section className="card card-pad module-practice" id="module-practice">
          <div className="module-section-head">
            <div className="module-section-icon">
              <IconTarget size={20} />
            </div>
            <div>
              <span className="eyebrow">Шаг 2 · Практика</span>
              <h2>Применяем метод сам</h2>
            </div>
          </div>

          <div className="progress-head">
            <span className="progress-title">
              Решено {m.solvedCount} из {m.practiceTasks.length}
            </span>
            <span className="muted">{Math.round(practicePct)}%</span>
          </div>
          <div className="progress">
            <div className="progress-bar" style={{ width: `${practicePct}%` }} />
          </div>
          <p className="field-hint module-practice-hint">
            Задачи-аналоги: их не было на экзамене, но они тренируют тот же
            приём. Сначала попробуй сам; подсказки открываются по одной, а
            полное решение — после попытки. Задача засчитывается, когда ты
            проверил(а) верный ответ.
          </p>

          <div className="practice-task-list module-task-list">
            {m.practiceTasks.map((t) => {
              const solved = Boolean(attempts[t.id]?.solved);
              return (
                <button
                  key={t.id}
                  type="button"
                  className={`practice-task module-task ${solved ? 'solved' : ''}`}
                  onClick={() => onOpenPracticeTask(t.id)}
                >
                  <span
                    className={`practice-task-check ${solved ? 'done' : ''}`}
                    aria-hidden="true"
                  >
                    {solved ? <IconCheck size={15} /> : null}
                  </span>
                  <span className="practice-task-main">
                    <span className="practice-task-title">
                      {t.title ?? t.source}
                    </span>
                    <span className="practice-task-sub">
                      {t.source}
                      {!solved && attempts[t.id]?.tries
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

          <div className="module-practice-actions">
            <button
              className={`btn btn-lg ${
                m.practiceDone ? 'btn-secondary' : 'btn-primary'
              }`}
              onClick={onStartPractice}
            >
              {m.practiceDone ? 'Повторить задачи' : 'Решать задачи'}{' '}
              <IconArrowRight size={20} />
            </button>
            {m.practiceDone && (
              <span className="lesson-done-chip">
                <IconCheck size={16} /> Практика пройдена
              </span>
            )}
          </div>
        </section>

        {/* ───────────── Устный вопрос ───────────── */}
        <section className="card card-pad module-oral" id="module-oral">
          <div className="module-section-head">
            <div className="module-section-icon">
              <IconSpark size={20} />
            </div>
            <div>
              <span className="eyebrow">Шаг 3 · Устный ответ</span>
              <h2>Объясни словами</h2>
            </div>
          </div>
          <p className="field-hint module-oral-intro">
            На устном экзамене нужно не только решить, но и рассказать решение
            комиссии и ответить на вопросы «почему?». Ответь вслух на вопросы
            ниже, затем попроси родителя задать один уточняющий вопрос.
          </p>
          <ol className="lesson-questions">
            {lesson.oralQuestions.map((q, i) => (
              <li key={i}>
                <MathText text={q} />
              </li>
            ))}
          </ol>
          <div className="module-practice-actions">
            <button
              className={`btn btn-lg ${
                m.oralDone ? 'btn-secondary' : 'btn-primary'
              }`}
              onClick={onToggleOral}
            >
              {m.oralDone ? (
                <>
                  <IconCheck size={18} /> Устный ответ отмечен
                </>
              ) : (
                'Я рассказал(а) вслух'
              )}
            </button>
          </div>
        </section>

        <div className="results-actions">
          {done && (
            <>
              {hasNext ? (
                <button className="btn btn-primary btn-lg" onClick={onNextModule}>
                  Следующий модуль{nextTitle ? `: ${nextTitle}` : ''}{' '}
                  <IconArrowRight size={20} />
                </button>
              ) : (
                <button className="btn btn-primary btn-lg" onClick={onBack}>
                  План пройден — к плану <IconArrowRight size={20} />
                </button>
              )}
            </>
          )}
          <button className="btn btn-secondary btn-lg" onClick={onOpenPrint}>
            <IconPen size={18} /> Рабочая тетрадь для печати
          </button>
          <button className="btn btn-ghost btn-lg" onClick={onBack}>
            <IconFlag size={18} /> К плану
          </button>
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


