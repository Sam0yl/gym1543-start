import type { AppState } from '../data/types';
import type { TutorModule, TutorPlan } from '../lib/tutor';
import { formatDate } from '../lib/storage';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBook,
  IconCheck,
  IconClock,
  IconFlag,
  IconList,
  IconPen,
  IconSpark,
  IconTarget,
} from './Icons';

function labelClass(label: string): string {
  if (label === 'пробел') return 'diag-gap';
  if (label === 'частично') return 'diag-partial';
  return 'diag-maint';
}

function actionText(m: TutorModule): string {
  if (!m.lessonDone) {
    return `Изучи урок «${m.lesson.title}» (≈ ${m.lesson.minutes} мин), разбери пример и переходи к практике.`;
  }
  const remaining = m.practiceTasks.length - m.solvedCount;
  if (remaining > 0) {
    return `Урок изучен. Осталось решить ${remaining} ${plural(remaining, 'задачу', 'задачи', 'задач')} практики — и модуль пройден.`;
  }
  return 'Модуль пройден. Можно повторить задачи или перейти к следующему модулю.';
}

export function Tutor({
  state,
  plan,
  backLabel,
  onBack,
  onOpenModule,
  onContinue,
  onStartPractice,
  onOpenPrint,
  onDiagnostic,
  onOpenMocks,
  onOpenOral,
}: {
  state: AppState;
  plan: TutorPlan;
  backLabel: string;
  onBack: () => void;
  onOpenModule: (skillId: string) => void;
  onContinue: () => void;
  onStartPractice: (skillId: string) => void;
  onOpenPrint: () => void;
  onDiagnostic: () => void;
  onOpenMocks: () => void;
  onOpenOral: () => void;
}) {
  const name = state.profile.name.trim();
  const diag = state.diagnostic;

  if (!plan.basedOnDiagnostic) {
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
            <span className="eyebrow">Режим репетитора</span>
            <h1 className="display h2">Сначала — проверить знания</h1>
            <p className="lead">
              Режим репетитора строит персональный план по результатам
              диагностики: находит пробелы, выбирает, с чего начать, и ведёт по
              шагам — урок → практика → устный ответ. Без диагностики план
              получится «средним», а нам нужен твой.
            </p>
          </section>

          <section className="card card-pad tutor-intro-card">
            <ol className="tutor-how-list">
              <li>
                <span className="tutor-how-icon">
                  <IconTarget size={20} />
                </span>
                <div>
                  <b>1. Диагностика — 17 реальных задач</b>
                  <span>
                    Проверяем 17 навыков по математике и физике: алгебра,
                    текстовые, геометрия, логика, физика. Развёрнутые ответы
                    оцениваем по эталону.
                  </span>
                </div>
              </li>
              <li>
                <span className="tutor-how-icon">
                  <IconList size={20} />
                </span>
                <div>
                  <b>2. Персональный план</b>
                  <span>
                    Слабые темы становятся модулями плана. Порядок — от самых
                    «дорогих» пробелов к сильным темам; устное доказательство
                    идёт в приоритете.
                  </span>
                </div>
              </li>
              <li>
                <span className="tutor-how-icon">
                  <IconBook size={20} />
                </span>
                <div>
                  <b>3. Модули: урок → практика → устный ответ</b>
                  <span>
                    В каждом модуле есть теория, алгоритм, разобранный пример,
                    ловушки, задачи с подсказками и вопросы для самопроверки.
                  </span>
                </div>
              </li>
              <li>
                <span className="tutor-how-icon">
                  <IconPen size={20} />
                </span>
                <div>
                  <b>4. Можно заниматься без компьютера</b>
                  <span>
                    Рабочая тетрадь для печати содержит весь план: уроки, задачи,
                    место для решений, ответы и полные решения.
                  </span>
                </div>
              </li>
            </ol>
            <button className="btn btn-primary btn-lg btn-block" onClick={onDiagnostic}>
              {diag.startedAt && !diag.completed
                ? 'Продолжить диагностику'
                : 'Пройти диагностику'}{' '}
              <IconArrowRight size={20} />
            </button>
            {diag.startedAt && !diag.completed && (
              <p className="micro center">
                Диагностика уже начата — можно продолжить с того же места.
              </p>
            )}
          </section>
        </main>
      </div>
    );
  }

  const current = plan.current;
  const pct = plan.total ? (plan.doneCount / plan.total) * 100 : 0;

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
          <span className="eyebrow">
            Режим репетитора · по диагностике от {formatDate(diag.finishedAt)}
          </span>
          <h1 className="display h2">
            {name ? `${name}, твой план обучения` : 'Твой план обучения'}
          </h1>
          <p className="lead">{plan.summary}</p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconList size={16} /> {plan.total}{' '}
              {plural(plan.total, 'модуль', 'модуля', 'модулей')}
            </span>
            <span className="meta-chip">
              <IconClock size={16} /> ≈ {plan.estimatedMinutes} мин
            </span>
            <span className="meta-chip">
              <IconTarget size={16} /> {plan.totalPractice}{' '}
              {plural(plan.totalPractice, 'задача', 'задачи', 'задач')} практики
            </span>
            <span className="meta-chip">
              <IconBook size={16} /> {plan.total}{' '}
              {plural(plan.total, 'урок', 'урока', 'уроков')} с примерами
            </span>
          </div>
        </section>

        <section className="card card-pad tutor-progress-card">
          <div className="progress-head">
            <span className="progress-title">
              Пройдено {plan.doneCount} из {plan.total}{' '}
              {plural(plan.total, 'модуля', 'модулей', 'модулей')}
            </span>
            <span className="muted">{Math.round(pct)}%</span>
          </div>
          <div className="progress">
            <div className="progress-bar" style={{ width: `${pct}%` }} />
          </div>
          <div className="tutor-progress-stats">
            <div>
              <b>
                {plan.modules.filter((m) => m.lessonDone).length}/{plan.total}
              </b>
              <span>уроков изучено</span>
            </div>
            <div>
              <b>
                {plan.solvedPractice}/{plan.totalPractice}
              </b>
              <span>задач практики решено</span>
            </div>
            <div>
              <b>
                {plan.modules.filter((m) => m.oralDone).length}/{plan.total}
              </b>
              <span>устных ответов</span>
            </div>
          </div>
        </section>

        {plan.allDone && (
          <section className="card card-pad tutor-next-card tutor-done-card">
            <div className="big-check" aria-hidden="true">
              <IconCheck size={30} />
            </div>
            <div className="tutor-next-body">
              <span className="eyebrow">План пройден</span>
              <h2>Отличная работа — все модули позади!</h2>
              <p className="lead">
                Теперь закрепи результат: напиши пробник с таймером на 120 минут,
                разбери ошибки и проведи устную защиту. Можно повторить любой
                модуль или распечатать рабочую тетрадь и решить задачи заново.
              </p>
              <div className="btn-row">
                <button
                  className="btn btn-primary btn-lg"
                  onClick={onOpenMocks}
                >
                  Пробник с таймером <IconArrowRight size={20} />
                </button>
                <button className="btn btn-secondary btn-lg" onClick={onOpenOral}>
                  Устный экзамен с записью
                </button>
                <button
                  className="btn btn-secondary btn-lg"
                  onClick={onOpenPrint}
                >
                  <IconPen size={18} /> Рабочая тетрадь для печати
                </button>
              </div>
            </div>
          </section>
        )}

        {current && !plan.allDone && (
          <section className="card card-pad tutor-next-card">
            <div className="tutor-next-num">{current.index}</div>
            <div className="tutor-next-body">
              <span className="eyebrow">Следующий шаг</span>
              <h2>{current.lesson.title}</h2>
              <p className="tutor-next-skill">
                Модуль {current.index} из {plan.total} · {current.skillTitle}
              </p>
              <p className="tutor-next-text">{actionText(current)}</p>
              <div className="btn-row">
                <button className="btn btn-primary btn-lg" onClick={onContinue}>
                  {plan.currentAction === 'practice'
                    ? 'Продолжить практику'
                    : 'Начать урок'}{' '}
                  <IconArrowRight size={20} />
                </button>
                <button
                  className="btn btn-secondary btn-lg"
                  onClick={() => onOpenModule(current.skillId)}
                >
                  Открыть модуль
                </button>
              </div>
            </div>
          </section>
        )}

        <section className="section tutor-modules-section">
          <div className="section-head">
            <div>
              <span className="eyebrow">План по шагам</span>
              <h2 className="section-title">Модули плана</h2>
            </div>
            <p className="section-sub">
              Каждый модуль — один навык: урок с разобранным примером, задачи с
              подсказками и устный вопрос. Статусы обновляются по мере
              прохождения.
            </p>
          </div>

          <ol className="tutor-modules">
            {plan.modules.map((m) => {
              const done = m.status === 'done';
              const isCurrent = m.status === 'current';
              return (
                <li key={m.skillId}>
                  <button
                    type="button"
                    className={`tutor-module ${done ? 'done' : ''} ${
                      isCurrent ? 'current' : ''
                    }`}
                    onClick={() => onOpenModule(m.skillId)}
                  >
                    <span className="tutor-module-num">
                      {done ? <IconCheck size={17} /> : m.index}
                    </span>
                    <span className="tutor-module-main">
                      <span className="tutor-module-top">
                        <span className="tutor-module-title">
                          {m.lesson.title}
                        </span>
                        <span className={`diag-label ${labelClass(m.diagnosticLabel)}`}>
                          {m.diagnosticLabel}
                        </span>
                        {isCurrent && (
                          <span className="route-tag route-tag-current">
                            следующий шаг
                          </span>
                        )}
                      </span>
                      <span className="tutor-module-skill">
                        Модуль {m.index} · {m.skillTitle}
                      </span>
                      <span className="tutor-module-meta">
                        <span className={m.lessonDone ? 'ok' : ''}>
                          <IconBook size={14} /> Урок{' '}
                          {m.lessonDone ? '✓' : '—'}
                        </span>
                        <span className={m.practiceDone ? 'ok' : ''}>
                          <IconTarget size={14} /> Практика {m.solvedCount}/
                          {m.practiceTasks.length}
                        </span>
                        <span className={m.oralDone ? 'ok' : ''}>
                          <IconSpark size={14} /> Устно{' '}
                          {m.oralDone ? '✓' : '—'}
                        </span>
                        <span className="muted">≈ {m.lesson.minutes} мин</span>
                      </span>
                    </span>
                    <span className="tutor-module-arrow">
                      {isCurrent && m.lessonDone && !m.practiceDone ? (
                        <span
                          className="btn btn-secondary btn-sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            onStartPractice(m.skillId);
                          }}
                        >
                          К задачам
                        </span>
                      ) : (
                        <IconArrowRight size={18} />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="card card-pad tutor-print-card">
          <div className="tutor-print-icon">
            <IconPen size={22} />
          </div>
          <div className="tutor-print-body">
            <span className="eyebrow">Без компьютера</span>
            <h2>Рабочая тетрадь для печати</h2>
            <p>
              Весь план в одном документе: расписание, все уроки с теорией и
              разобранными примерами, все задачи с местом для решения, устные
              вопросы, ответы, подсказки и полные решения. Можно распечатать или
              сохранить в PDF и заниматься с листком и ручкой.
            </p>
            <div className="btn-row">
              <button className="btn btn-primary btn-lg" onClick={onOpenPrint}>
                <IconPen size={18} /> Открыть тетрадь для печати
              </button>
            </div>
          </div>
        </section>

        <section className="card card-pad tutor-extra-card">
          <div>
            <span className="eyebrow">Проверка в формате экзамена</span>
            <h2>Пробник с таймером и устный экзамен</h2>
            <p>
              Когда будешь готов(а), проверь себя в реальном формате: письменный
              пробник на 120 минут и устный билет с записью рассказа и
              вопросами комиссии.
            </p>
          </div>
          <div className="btn-row">
            <button className="btn btn-secondary btn-lg" onClick={onOpenMocks}>
              <IconClock size={18} /> Пробник с таймером
            </button>
            <button className="btn btn-secondary btn-lg" onClick={onOpenOral}>
              <IconTarget size={18} /> Устный экзамен
            </button>
          </div>
        </section>

        <p className="micro center tutor-foot">
          <IconFlag size={14} /> План пересчитывается автоматически: когда
          отмечаешь урок и решаешь задачи, статусы модулей и следующий шаг
          обновляются.
        </p>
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
