import { useEffect, useState } from 'react';
import { ANALOG_TASKS } from '../data/analogs';
import { SKILLS, TRACKS } from '../data/skills';
import { TASKS } from '../data/tasks';
import type { AppState, TrackId } from '../data/types';
import { currentStreak } from '../lib/activity';
import { activeJournalEntries } from '../lib/journal';
import { computeMastery } from '../lib/mastery';
import { dueReviewItems } from '../lib/review';
import type { DiagnosticResult } from '../lib/score';
import { formatDate, formatDuration } from '../lib/storage';
import { buildTutorPlan } from '../lib/tutor';
import { APP_VERSION } from '../version';
import { Brand } from './Brand';
import { Onboarding } from './Onboarding';
import {
  IconArrowRight,
  IconCheck,
  IconClock,
  IconInfo,
  IconList,
  IconPen,
  IconRefresh,
  IconSpark,
  IconTarget,
} from './Icons';

const TRACK_IDS: TrackId[] = ['math', 'physchem', 'both'];

const STEPS = [
  {
    icon: <IconPen size={20} />,
    title: 'Решаешь 13 задач по математике',
    text: 'Алгебра, текстовые, геометрия и логика — реальные задачи экзаменов 2019–2025 годов. Любую можно пропустить.',
  },
  {
    icon: <IconTarget size={20} />,
    title: 'Затем 4 задачи по физике',
    text: 'Демоверсия прошлых лет: механика, давление, Архимед и качественный вопрос. Между частями можно сделать перерыв.',
  },
  {
    icon: <IconCheck size={20} />,
    title: 'Честно оцениваешь развёрнутые ответы',
    text: 'Доказательство и качественную задачу сверяешь с эталоном и чек-листом: полностью, частично или не решил.',
  },
  {
    icon: <IconSpark size={20} />,
    title: 'Получаешь разбор, план и уроки',
    text: 'Режим репетитора строит персональный план: урок → практика → устный вопрос. А рабочую тетрадь можно распечатать и заниматься без компьютера.',
  },
];

type ConfirmMode = 'restart' | 'reset' | null;

export function Welcome({
  state,
  result,
  onStart,
  onResume,
  onOpenResults,
  onOpenReview,
  onOpenPlan,
  onOpenPractice,
  onOpenTutor,
  onOpenMocks,
  onOpenOral,
  onOpenReviewQueue,
  onOpenJournal,
  onOpenToday,
  onOpenMastery,
  onOpenMentor,
  onOpenReport,
  onOpenSettings,
  onOpenRussian,
  onOpenTheory,
  onOpenExam,
  onOpenParent,
  onOpenSearch,
  onOpenAdmission,
  onResetDiagnostic,
  onProfileChange,
}: {
  state: AppState;
  result: DiagnosticResult;
  onStart: () => void;
  onResume: () => void;
  onOpenResults: () => void;
  onOpenReview: () => void;
  onOpenPlan: () => void;
  onOpenPractice: () => void;
  onOpenTutor: () => void;
  onOpenMocks: () => void;
  onOpenOral: () => void;
  onOpenReviewQueue: () => void;
  onOpenJournal: () => void;
  onOpenToday: () => void;
  onOpenMastery: () => void;
  onOpenMentor: () => void;
  onOpenReport: () => void;
  onOpenSettings: () => void;
  onOpenRussian: () => void;
  onOpenTheory: () => void;
  onOpenExam: () => void;
  onOpenParent: () => void;
  onOpenSearch: () => void;
  onOpenAdmission: () => void;
  onResetDiagnostic: () => void;
  onProfileChange: (patch: Partial<AppState['profile']>) => void;
}) {
  const diag = state.diagnostic;
  const [confirm, setConfirm] = useState<ConfirmMode>(null);
  const [tour, setTour] = useState(() => {
    try {
      return !localStorage.getItem('gym1543-start:onboarded');
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const show = () => setTour(true);
    window.addEventListener('gym1543:show-onboarding', show);
    return () => window.removeEventListener('gym1543:show-onboarding', show);
  }, []);
  function closeTour() {
    try {
      localStorage.setItem('gym1543-start:onboarded', '1');
    } catch {
      // ignore
    }
    setTour(false);
  }
  const inProgress = Boolean(diag.startedAt) && !diag.completed;
  const completed = diag.completed;
  const name = state.profile.name.trim();
  const solvedAnalogs = ANALOG_TASKS.filter(
    (t) => state.practice.attempts[t.id]?.solved,
  ).length;
  const tutorPlan = completed ? buildTutorPlan(state) : null;
  const dueReviewCount = dueReviewItems(state.review.items, Date.now()).length;
  const activeErrors = activeJournalEntries(state.journal.entries).length;
  const streak = currentStreak(state.activity);
  const masteryAvg = completed ? computeMastery(state).average : 0;

  const landingInfo = (
    <>
      <section className="how">
        <h2 className="section-title">Как устроена диагностика</h2>
        <div className="steps3">
          {STEPS.map((s, i) => (
            <div className="step-card" key={s.title}>
              <div className="step-num">{i + 1}</div>
              <div className="step-icon">{s.icon}</div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="notes-grid">
        <div className="note note-info">
          <IconInfo size={20} />
          <div>
            <b>Ошибки здесь полезны.</b> Это не экзамен и не оценка. Цель —
            карта навыков: что уже получается, а что стоит подтянуть в первую
            очередь.
          </div>
        </div>
        <div className="note">
          <div>
            <b>Родителю.</b> Диагностика занимает 60–75 минут; при необходимости
            можно сделать перерыв — ответы сохраняются. Результат — не приговор,
            а персональный план и уроки для первого этапа занятий.
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          {completed && (
            <>
              <button className="btn btn-ghost btn-sm" onClick={onOpenReview}>
                Разбор
              </button>
              <button className="btn btn-ghost btn-sm" onClick={onOpenResults}>
                Результаты
              </button>
            </>
          )}
          <button className="btn btn-ghost btn-sm" onClick={onOpenSearch}>
            Поиск
          </button>
          <button className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
            Настройки
          </button>
        </div>
      </header>

      <main className="container">
        {!inProgress && !completed && (
          <>
            <section className="hero">
              <span className="eyebrow">Входная диагностика · 7 → 8 класс</span>
              <h1 className="display">
                Сначала — понять, <em>с чего начать</em>
              </h1>
              <p className="lead">
                17 задач из реальных экзаменов 1543 прошлых лет: 13 по
                математике и 4 по физике. Без оценок и подсказок — честный срез
                и подробный разбор каждой задачи.
              </p>
              <div className="meta-row">
                <span className="meta-chip">
                  <IconList size={16} /> 17 задач
                </span>
                <span className="meta-chip">
                  <IconClock size={16} /> ≈ 75 минут
                </span>
                <span className="meta-chip">можно с перерывом</span>
                <span className="meta-chip">телефон · планшет · ПК</span>
              </div>
            </section>

            <section className="card card-pad welcome-setup">
              <label className="field">
                <span className="field-label">
                  Как тебя зовут? <span className="muted">(необязательно)</span>
                </span>
                <input
                  className="input"
                  value={state.profile.name}
                  onChange={(e) => onProfileChange({ name: e.target.value })}
                  placeholder="Имя"
                  maxLength={40}
                  autoComplete="off"
                />
              </label>

              <div className="field">
                <span className="field-label">Куда готовимся?</span>
                <div className="segmented" role="group" aria-label="Выбор трека">
                  {TRACK_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={`seg-btn ${
                        state.profile.track === id ? 'active' : ''
                      }`}
                      aria-pressed={state.profile.track === id}
                      onClick={() => onProfileChange({ track: id })}
                    >
                      {TRACKS[id].short}
                    </button>
                  ))}
                </div>
                <p className="field-hint">{TRACKS[state.profile.track].hint}</p>
              </div>

              <button
                className="btn btn-primary btn-lg btn-block"
                onClick={onStart}
              >
                Начать диагностику <IconArrowRight size={20} />
              </button>
              <p className="micro">
                Ответы сохраняются на устройстве. Можно закрыть приложение и
                продолжить с того же места.
              </p>
            </section>

            {landingInfo}
          </>
        )}

        {inProgress && (
          <>
            <section className="hero compact">
              <span className="eyebrow">Диагностика приостановлена</span>
              <h1 className="display h2">
                {name ? `${name}, продолжим?` : 'Продолжим с того же места'}
              </h1>
              <p className="lead">
                Ответы уже сохранены — это и есть главная страница приложения.
                Можно продолжить с того же места, начать диагностику заново или
                сбросить её прогресс и вернуться к чистому старту.
              </p>
            </section>

            <section className="card card-pad">
              <div className="progress-head">
                <span className="progress-title">
                  Задача {Math.min(diag.currentIndex + 1, TASKS.length)} из{' '}
                  {TASKS.length}
                </span>
                <span className="muted">
                  {formatDuration(diag.timeSpentSec)} в деле
                </span>
              </div>
              <div className="progress">
                <div
                  className="progress-bar"
                  style={{ width: `${(diag.currentIndex / TASKS.length) * 100}%` }}
                />
              </div>
              {(() => {
                const t = TASKS[Math.min(diag.currentIndex, TASKS.length - 1)];
                return (
                  <div className="resume-next">
                    <span className="pill">
                      {t.subject === 'math' ? 'Математика' : 'Физика'}
                    </span>
                    <span>
                      {SKILLS[t.skill]?.title} · {t.source}
                    </span>
                  </div>
                );
              })()}
              <div className="btn-row">
                <button className="btn btn-primary btn-lg" onClick={onResume}>
                  Продолжить <IconArrowRight size={20} />
                </button>
                <button
                  className="btn btn-secondary btn-lg"
                  onClick={() => setConfirm('restart')}
                >
                  Начать заново
                </button>
              </div>
              <div className="resume-reset-row">
                <button
                  type="button"
                  className="skip-link resume-reset"
                  onClick={() => setConfirm('reset')}
                >
                  <IconRefresh size={15} /> Сбросить тест и вернуться на главную
                </button>
              </div>
              {confirm === 'restart' && (
                <div className="confirm-box">
                  <p>
                    Начать диагностику заново? Все ответы и время будут
                    сброшены.
                  </p>
                  <div className="btn-row">
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        setConfirm(null);
                        onStart();
                      }}
                    >
                      Да, начать заново
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setConfirm(null)}
                    >
                      Отмена
                    </button>
                  </div>
                </div>
              )}
              {confirm === 'reset' && (
                <div className="confirm-box">
                  <p>
                    Сбросить прогресс диагностики и вернуться к главной
                    странице? Ответы и время диагностики будут удалены;
                    прогресс тренажёра и режима репетитора сохранится.
                  </p>
                  <div className="btn-row">
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => {
                        setConfirm(null);
                        onResetDiagnostic();
                      }}
                    >
                      Да, сбросить и выйти на главную
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setConfirm(null)}
                    >
                      Отмена
                    </button>
                  </div>
                </div>
              )}
            </section>

            {landingInfo}
          </>
        )}

        {completed && (
          <>
            <section className="hero compact">
              <span className="eyebrow">
                Диагностика завершена · {formatDate(diag.finishedAt)}
              </span>
              <h1 className="display h2">
                {name ? `Отличный старт, ${name}!` : 'Диагностика завершена'}
              </h1>
              <p className="lead">
                Диагностика разобрана, персональный план обучения готов. Открой
                режим репетитора: уроки, практика и устные вопросы по слабым
                темам — по шагам. А можно распечатать рабочую тетрадь и
                заниматься без компьютера.
              </p>
            </section>

            <div className="dash-grid">
              <section className="card card-pad score-card">
                <div className="score-num">
                  {formatScore(result.totalScore)}{' '}
                  <span>/ {result.totalMax}</span>
                </div>
                <div className="score-label">баллов за диагностику</div>
                <div className="blocks-mini">
                  {result.blocks.map((b) => (
                    <div className="blocks-mini-row" key={b.id}>
                      <span className="blocks-mini-title">{b.short}</span>
                      <div className="bar">
                        <div
                          className={`bar-fill level-${b.level}`}
                          style={{ width: `${b.pct}%` }}
                        />
                      </div>
                      <span className="blocks-mini-score">
                        {formatScore(b.score)}/{b.max}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="dash-meta">
                  <IconClock size={16} />{' '}
                  {formatDuration(result.timeSpentSec)} · верно{' '}
                  {result.counts.correct} из {result.totalMax}
                </div>
              </section>

              <section className="card card-pad dash-actions">
                <h3 className="card-title">Что дальше</h3>
                <button
                  className="btn btn-primary btn-lg btn-block"
                  onClick={onOpenToday}
                >
                  План на сегодня
                  {streak > 0 && (
                    <span className="btn-count btn-count-streak">
                      серия {streak} {plural(streak, 'день', 'дня', 'дней')}
                    </span>
                  )}
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenTutor}
                >
                  Режим репетитора: мой план{' '}
                  {tutorPlan && tutorPlan.total > 0 && (
                    <span className="btn-count">
                      {tutorPlan.doneCount}/{tutorPlan.total}
                    </span>
                  )}
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenMastery}
                >
                  Карта мастерства · {masteryAvg}%
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenReview}
                >
                  Разобрать задачи диагностики
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenMocks}
                >
                  Пробник с таймером · 120 минут
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenOral}
                >
                  Устный экзамен с записью
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenMentor}
                >
                  Наставник: разбор по шагам
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenRussian}
                >
                  Русский язык: правила и диктант
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenTheory}
                >
                  Устная теория: карточки
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenExam}
                >
                  План до экзамена
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenParent}
                >
                  Родительский режим
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenAdmission}
                >
                  Поступление в 1543: правила и ссылки
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenReviewQueue}
                >
                  Повторение: интервалы 1–3–7–14–30
                  {dueReviewCount > 0 && (
                    <span className="btn-count btn-count-due">
                      сегодня {dueReviewCount}
                    </span>
                  )}
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenJournal}
                >
                  Журнал ошибок
                  {activeErrors > 0 && (
                    <span className="btn-count btn-count-err">
                      в работе {activeErrors}
                    </span>
                  )}
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenPractice}
                >
                  Тренажёр: похожие задачи
                  {solvedAnalogs > 0 && (
                    <span className="btn-count">
                      {solvedAnalogs}/{ANALOG_TASKS.length}
                    </span>
                  )}
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenReport}
                >
                  Недельный отчёт родителю
                </button>
                <button
                  className="btn btn-ghost btn-sm btn-block"
                  onClick={onOpenSettings}
                >
                  Настройки: ключи AI и токен GitHub
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenResults}
                >
                  Результаты и треки
                </button>
                <button
                  className="btn btn-secondary btn-lg btn-block"
                  onClick={onOpenPlan}
                >
                  План на 2 недели
                </button>
                <button
                  className="btn btn-ghost btn-sm btn-block"
                  onClick={() => setConfirm('restart')}
                >
                  Пройти диагностику заново
                </button>
                {confirm === 'restart' && (
                  <div className="confirm-box">
                    <p>
                      Пройти заново? Ответы, оценки и разбор будут удалены.
                    </p>
                    <div className="btn-row">
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => {
                          setConfirm(null);
                          onStart();
                        }}
                      >
                        Да, начать заново
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => setConfirm(null)}
                      >
                        Отмена
                      </button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>

      {tour && <Onboarding onClose={closeTour} />}

      <footer className="footer">
        <span>1543 · Старт · версия {APP_VERSION}</span>
        <span>Диагностика · разбор · режим репетитора · тренажёр</span>
      </footer>
    </div>
  );
}

function formatScore(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}

function plural(n: number, one: string, few: string, many: string): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}
