import { useRef, useState } from 'react';
import type { AppState } from '../data/types';
import {
  backupFileName,
  downloadTextFile,
  parseBackup,
  serializeBackup,
} from '../lib/backup';
import { formatDuration } from '../lib/storage';
import { buildReminderIcs } from '../lib/ics';
import type { TodayAction, TodayPlan, TodayStep } from '../lib/today';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBook,
  IconCheck,
  IconClock,
  IconFlag,
  IconPen,
  IconRefresh,
  IconSpark,
  IconTarget,
  IconX,
} from './Icons';

function stepLabel(kind: TodayStep['kind']): string {
  if (kind === 'review') return 'Повторение';
  if (kind === 'learn') return 'Обучение';
  if (kind === 'extra') return 'Закрепление';
  if (kind === 'errors') return 'Работа над ошибками';
  return 'Недельная цель';
}

function stepIcon(step: TodayStep) {
  if (step.done) return <IconCheck size={18} />;
  if (step.kind === 'review') return <IconRefresh size={18} />;
  if (step.kind === 'learn') return <IconBook size={18} />;
  if (step.kind === 'errors') return <IconX size={18} />;
  if (step.kind === 'exam') return <IconClock size={18} />;
  return <IconTarget size={18} />;
}

export function Today({
  state,
  plan,
  backLabel,
  onBack,
  onAction,
  onOpenMastery,
  onOpenTutor,
  onOpenPractice,
  onImportState,
  onResetAll,
}: {
  state: AppState;
  plan: TodayPlan;
  backLabel: string;
  onBack: () => void;
  onAction: (action: TodayAction) => void;
  onOpenMastery: () => void;
  onOpenTutor: () => void;
  onOpenPractice: () => void;
  onImportState: (next: AppState) => void;
  onResetAll: () => void;
}) {
  const name = state.profile.name.trim();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dataMsg, setDataMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmImport, setConfirmImport] = useState<AppState | null>(null);

  const todayLabel = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const pct = plan.total ? (plan.doneCount / plan.total) * 100 : 0;
  const completed = state.diagnostic.completed;

  function handleExport() {
    downloadTextFile(
      backupFileName(),
      serializeBackup(state),
      'application/json;charset=utf-8',
    );
    setDataMsg({
      text: 'Резервная копия скачана. Файл можно сохранить и загрузить на другом устройстве.',
    });
  }

  async function handleImportFile(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      const next = parseBackup(text);
      if (!next) {
        setDataMsg({
          text: 'Не удалось прочитать файл: это не резервная копия приложения «1543 · Старт».',
          error: true,
        });
        return;
      }
      setConfirmImport(next);
      setDataMsg(null);
    } catch {
      setDataMsg({
        text: 'Не удалось открыть файл. Попробуй ещё раз.',
        error: true,
      });
    }
  }

  function handleIcs() {
    downloadTextFile(
      '1543-reminder.ics',
      buildReminderIcs(),
      'text/calendar;charset=utf-8',
    );
    setDataMsg({
      text: 'Напоминание скачано: открой файл 1543-reminder.ics, чтобы добавить 16 занятий (пн, ср, пт, сб) в календарь.',
    });
  }

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Сегодня · {todayLabel}</span>
          <h1 className="display h2">
            {name ? `${name}, план на сегодня` : 'План на сегодня'}
          </h1>
          <p className="lead">
            {completed
              ? 'Короткий маршрут на день: повторение → урок → одна задача → разбор ошибок. Занимайся 4 раза в неделю по 45–60 минут — и готовность растёт сама.'
              : 'Сначала — входная диагностика: она проверит 17 навыков и построит персональный план обучения.'}
          </p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconSpark size={16} /> серия: {plan.streak}{' '}
              {plural(plan.streak, 'день', 'дня', 'дней')}
              {state.activity.bestStreak > 0
                ? ` · лучшая ${state.activity.bestStreak}`
                : ''}
            </span>
            {completed && (
              <>
                <span className="meta-chip">
                  <IconRefresh size={16} /> повторение сегодня: {plan.dueReviews}
                </span>
                <span className="meta-chip">
                  <IconTarget size={16} /> мастерство: {plan.masteryAverage}%
                </span>
                <span className="meta-chip">
                  <IconFlag size={16} /> ошибок в работе: {plan.activeErrors}
                </span>
              </>
            )}
          </div>
        </section>

        <section className="card card-pad today-progress-card">
          <div className="progress-head">
            <span className="progress-title">
              Шаги на сегодня: {plan.doneCount} из {plan.total}
            </span>
            <span className="muted">{Math.round(pct)}%</span>
          </div>
          <div className="progress">
            <div className="progress-bar" style={{ width: `${pct}%` }} />
          </div>
          <p className="field-hint today-progress-hint">
            Шаги отмечаются автоматически: решил(а) задачу, изучил(а) урок или
            разобрал(а) ошибку — и пункт плана закрывается.
          </p>
        </section>

        <div className="today-steps">
          {plan.steps.map((step, i) => (
            <article
              className={`card card-pad today-step ${step.done ? 'done' : ''}`}
              key={step.id}
            >
              <div className="today-step-head">
                <div className="today-step-icon">{stepIcon(step)}</div>
                <div className="today-step-body">
                  <span className="eyebrow">
                    Шаг {i + 1} · {stepLabel(step.kind)}
                  </span>
                  <h2>{step.title}</h2>
                  <p>{step.detail}</p>
                </div>
                {step.done && (
                  <span className="status-badge status-correct today-step-done">
                    <IconCheck size={15} /> Готово
                  </span>
                )}
              </div>
              {step.action && (
                <div className="today-step-actions">
                  <button
                    className="btn btn-primary btn-lg"
                    onClick={() => onAction(step.action as TodayAction)}
                  >
                    {step.button} <IconArrowRight size={20} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>

        {completed && (
          <div className="today-grid">
            <section className="card card-pad today-side-card">
              <div className="today-side-icon">
                <IconTarget size={20} />
              </div>
              <div>
                <span className="eyebrow">Мастерство</span>
                <h2>Карта навыков</h2>
                <p>
                  Среднее мастерство — <b>{plan.masteryAverage}%</b>. Модель
                  учитывает диагностику, решённые аналоги, подсказки и
                  интервалы повторения.
                </p>
                <div className="btn-row">
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={onOpenMastery}
                  >
                    Открыть карту навыков
                  </button>
                </div>
              </div>
            </section>

            <section className="card card-pad today-side-card">
              <div className="today-side-icon">
                <IconBook size={20} />
              </div>
              <div>
                <span className="eyebrow">Обучение</span>
                <h2>Режим репетитора</h2>
                <p>
                  Весь план по шагам: уроки, практика, устные вопросы и рабочая
                  тетрадь для печати.
                </p>
                <div className="btn-row">
                  <button className="btn btn-secondary btn-sm" onClick={onOpenTutor}>
                    Открыть план обучения
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={onOpenPractice}>
                    Тренажёр
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        <section className="card card-pad today-data-card">
          <div className="today-data-head">
            <div className="today-side-icon">
              <IconPen size={20} />
            </div>
            <div>
              <span className="eyebrow">Данные и режим</span>
              <h2>Резервная копия и напоминания</h2>
              <p>
                Прогресс хранится на этом устройстве. Экспортируй его в файл,
                чтобы перенести на другое устройство или не потерять при очистке
                браузера. Фото решений в файл не входят.
              </p>
            </div>
          </div>
          <div className="btn-row today-data-actions">
            <button className="btn btn-secondary btn-sm" onClick={handleExport}>
              Экспортировать прогресс
            </button>
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => fileRef.current?.click()}
            >
              Импортировать
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleIcs}>
              Напоминание в календарь (.ics)
            </button>
            <button
              className="btn btn-ghost btn-sm today-reset-btn"
              onClick={() => setConfirmReset(true)}
            >
              Сбросить всё
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                void handleImportFile(f);
              }}
            />
          </div>
          {dataMsg && (
            <p
              className={`today-data-msg ${dataMsg.error ? 'error' : ''}`}
              role="status"
            >
              {dataMsg.text}
            </p>
          )}
          {confirmImport && (
            <div className="confirm-box">
              <p>
                Загрузить резервную копию? Текущий прогресс на этом устройстве
                будет заменён данными из файла.
              </p>
              <div className="btn-row">
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onImportState(confirmImport);
                    setConfirmImport(null);
                    setDataMsg({ text: 'Прогресс восстановлен из резервной копии.' });
                  }}
                >
                  Да, загрузить
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setConfirmImport(null)}
                >
                  Отмена
                </button>
              </div>
            </div>
          )}
          {confirmReset && (
            <div className="confirm-box">
              <p>
                Сбросить весь прогресс: диагностику, повторение, журнал ошибок,
                пробники, устный экзамен и мастерство? Это действие нельзя
                отменить.
              </p>
              <div className="btn-row">
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    setConfirmReset(false);
                    onResetAll();
                  }}
                >
                  Да, сбросить всё
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Отмена
                </button>
              </div>
            </div>
          )}
        </section>

        {completed && (
          <p className="micro center tutor-foot">
            <IconClock size={14} /> Сегодня уже позанимался(ась)? Загляни в
            «Повторение» и «Журнал ошибок» — там всегда видно, что делать дальше.
            {state.diagnostic.timeSpentSec > 0 && (
              <> В диагностике: {formatDuration(state.diagnostic.timeSpentSec)}.</>
            )}
          </p>
        )}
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
