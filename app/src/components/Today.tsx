import { useEffect, useRef, useState } from 'react';
import type { AppState } from '../data/types';
import type { BackupExtras, ParsedBackup } from '../lib/backup';
import {
  applyBackupExtras,
  backupFileName,
  downloadTextFile,
  parseBackupFull,
  serializeBackup,
} from '../lib/backup';
import { formatDate, formatDuration } from '../lib/storage';
import { dayKey } from '../lib/activity';
import { computeAchievements } from '../lib/achievements';
import { daysUntilExam } from '../lib/examPlan';
import { buildReminderIcs } from '../lib/ics';
import type { SyncConfig } from '../lib/sync';
import {
  isSessionOnlySync,
  loadSyncConfig,
  pullFromCloud,
  pushToCloud,
  saveSyncConfig,
} from '../lib/sync';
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
  onOpenMentor,
  onOpenReport,
  onOpenSettings,
  onOpenRussian,
  onOpenTheory,
  onOpenExam,
  onOpenParent,
  onOpenSearch,
  onOpenAdmission,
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
  onOpenMentor: () => void;
  onOpenReport: () => void;
  onOpenSettings: () => void;
  onOpenRussian: () => void;
  onOpenTheory: () => void;
  onOpenExam: () => void;
  onOpenParent: () => void;
  onOpenSearch: () => void;
  onOpenAdmission: () => void;
  onImportState: (next: AppState) => void;
  onResetAll: () => void;
}) {
  const name = state.profile.name.trim();
  const fileRef = useRef<HTMLInputElement>(null);
  const [dataMsg, setDataMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmImport, setConfirmImport] = useState<ParsedBackup | null>(null);

  const [sync, setSync] = useState<SyncConfig>(() => loadSyncConfig());
  const [syncToken, setSyncToken] = useState(sync.token);
  const [syncGistId, setSyncGistId] = useState(sync.gistId);
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncMsg, setSyncMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [pullCandidate, setPullCandidate] = useState<{
    state: AppState;
    extras: BackupExtras | null;
  } | null>(null);

  const todayLabel = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const pct = plan.total ? (plan.doneCount / plan.total) * 100 : 0;
  const completed = state.diagnostic.completed;
  const examDays = daysUntilExam(state.profile.examDate);
  const achievements = computeAchievements(state);
  const unlockedAch = achievements.filter((a) => a.unlocked).length;
  const todayKey = dayKey();
  const todaySolved = Object.values(state.practice.attempts).filter(
    (a) => a.solved && dayKey(a.updatedAt) === todayKey,
  ).length;
  const todayResolved = Object.values(state.journal.entries).filter(
    (e) => e.resolvedAt && dayKey(e.resolvedAt) === todayKey,
  ).length;
  const dailyGoals = [
    { label: 'Решить 2 задачи тренажёра', done: todaySolved >= 2, progress: `${Math.min(todaySolved, 2)}/2` },
    { label: 'Разобрать ошибку или повторить', done: todayResolved >= 1 || state.review.items && Object.values(state.review.items).some((r) => r.lastResult === 'correct' && dayKey(r.updatedAt) === todayKey), progress: todayResolved >= 1 ? '1/1' : '0/1' },
    { label: 'Позаниматься 15+ минут', done: plan.doneCount >= 1, progress: `${Math.min(plan.doneCount, 1)}/1` },
  ];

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
      const parsed = parseBackupFull(text);
      if (!parsed) {
        setDataMsg({
          text: 'Не удалось прочитать файл: это не резервная копия приложения «1543 · Старт».',
          error: true,
        });
        return;
      }
      setConfirmImport(parsed);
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

  const pushRef = useRef<() => void>(() => {});
  useEffect(() => {
    const onOnline = () => {
      try {
        if (localStorage.getItem('gym1543-start:sync-pending') === '1') pushRef.current();
      } catch {
        // ignore
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, []);

  async function handleCloudPush() {
    if (syncBusy) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      try {
        localStorage.setItem('gym1543-start:sync-pending', '1');
      } catch {
        // ignore
      }
      setSyncMsg({
        text: 'Нет сети: прогресс поставлен в очередь — отправим в облако, когда появится интернет.',
        error: true,
      });
      return;
    }
    setSyncBusy(true);
    setSyncMsg(null);
    try {
      const cfg: SyncConfig = {
        token: syncToken,
        gistId: syncGistId.trim(),
        lastSyncAt: sync.lastSyncAt,
        login: sync.login,
      };
      const res = await pushToCloud(cfg, state);
      const next: SyncConfig = {
        ...cfg,
        gistId: res.gistId,
        lastSyncAt: Date.now(),
      };
      saveSyncConfig(next, isSessionOnlySync());
      setSync(next);
      setSyncGistId(res.gistId);
      try {
        localStorage.removeItem('gym1543-start:sync-pending');
      } catch {
        // ignore
      }
      setSyncMsg({
        text: `Прогресс сохранён в облако (приватный гист ${res.gistId.slice(0, 8)}…). На другом устройстве вставь токен и этот id гиста и нажми «Загрузить из облака».`,
      });
    } catch (e) {
      setSyncMsg({
        text: e instanceof Error ? e.message : 'Не удалось сохранить прогресс в облако.',
        error: true,
      });
    } finally {
      setSyncBusy(false);
    }
  }

  pushRef.current = () => void handleCloudPush();

  async function handleCloudPull() {
    if (syncBusy) return;
    setSyncBusy(true);
    setSyncMsg(null);
    try {
      const cfg: SyncConfig = {
        token: syncToken,
        gistId: syncGistId.trim(),
        lastSyncAt: sync.lastSyncAt,
        login: sync.login,
      };
      const res = await pullFromCloud(cfg);
      setPullCandidate({ state: res.state, extras: res.extras });
      setSyncMsg({
        text: `В облаке найден прогресс от ${formatDate(res.updatedAt)}. Подтверди загрузку ниже.`,
      });
    } catch (e) {
      setSyncMsg({
        text: e instanceof Error ? e.message : 'Не удалось загрузить прогресс из облака.',
        error: true,
      });
    } finally {
      setSyncBusy(false);
    }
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
                <span className="meta-chip">
                  <IconClock size={16} /> до экзамена: {examDays}{' '}
                  {plural(examDays, 'день', 'дня', 'дней')}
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

        {completed && (
          <section className="card card-pad today-data-card motivation-card">
            <div className="today-data-head">
              <div className="today-side-icon">
                <IconSpark size={20} />
              </div>
              <div>
                <span className="eyebrow">Мотивация</span>
                <h2>
                  Достижения {unlockedAch} из {achievements.length}
                </h2>
                <p>
                  Маленькие победы каждый день: задачи, серия, пробники, устные
                  билеты, теория и разобранные ошибки.
                </p>
              </div>
            </div>
            <div className="daily-goals">
              {dailyGoals.map((g) => (
                <span key={g.label} className={`goal-chip ${g.done ? 'done' : ''}`}>
                  {g.done ? <IconCheck size={15} /> : <IconTarget size={15} />} {g.label} · {g.progress}
                </span>
              ))}
            </div>
            <div className="achievements-grid">
              {achievements.map((a) => (
                <div
                  key={a.id}
                  className={`achievement ${a.unlocked ? 'unlocked' : 'locked'}`}
                  title={a.description}
                >
                  <span className="achievement-icon" aria-hidden="true">
                    {a.unlocked ? a.icon : '🔒'}
                  </span>
                  <b>{a.title}</b>
                  <span className="achievement-progress">{a.unlocked ? 'получено' : a.progress}</span>
                </div>
              ))}
            </div>
          </section>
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
                браузера. В копию входят диагностика, тренажёр, пробники, устные,
                русский язык, теория, время, цели и заметки родителя, настройки и
                все профили детей. Не входят: фото решений, ключи AI и токены.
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
              aria-label="Импортировать резервную копию"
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
                    applyBackupExtras(confirmImport.extras);
                    onImportState(confirmImport.state);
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
          <div className="today-grid">
            <section className="card card-pad today-side-card">
              <div className="today-side-icon">
                <IconSpark size={20} />
              </div>
              <div>
                <span className="eyebrow">Наставник и отчёт</span>
                <h2>Разбор по шагам и отчёт родителю</h2>
                <p>
                  Наставник задаёт наводящие вопросы, проверяет текст
                  доказательства, генерирует свежие аналоги и (по желанию) ведёт
                  AI-диалог. Недельный отчёт показывает, что сделано за 7 дней.
                </p>
                <div className="btn-row">
                  <button className="btn btn-secondary btn-sm" onClick={onOpenMentor}>
                    Открыть наставника
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={onOpenReport}>
                    Недельный отчёт родителю
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
                    Ключи AI и токены
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={onOpenRussian}>
                    Русский язык: диктант
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={onOpenTheory}>
                    Устная теория
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={onOpenExam}>
                    План до экзамена
                  </button>
                  <button className="btn btn-secondary btn-sm" onClick={onOpenParent}>
                    Родительский режим
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={onOpenSearch}>
                    Поиск по задачам
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={onOpenAdmission}>
                    Поступление в 1543
                  </button>
                </div>
              </div>
            </section>

            <section className="card card-pad today-side-card">
              <div className="today-side-icon">
                <IconRefresh size={20} />
              </div>
              <div>
                <span className="eyebrow">Облако</span>
                <h2>Синхронизация между устройствами</h2>
                <p>
                  Прогресс можно сохранить в приватный GitHub Gist и загрузить на
                  другом устройстве. Токен и id гиста хранятся только здесь.
                </p>
                <div className="btn-row">
                  <button className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
                    Настройки и где взять токен бесплатно
                  </button>
                </div>
              </div>
            </section>
          </div>
        )}

        {completed && (
          <section className="card card-pad today-data-card today-cloud-card">
            <div className="today-data-head">
              <div className="today-side-icon">
                <IconRefresh size={20} />
              </div>
              <div>
                <span className="eyebrow">Облачная синхронизация · GitHub Gist</span>
                <h2>Сохранить прогресс в облако</h2>
                <p>
                  Нужен токен GitHub с правом создания gist (classic token, галочка
                  «gist»). На первом устройстве нажми «Сохранить в облако» —
                  появится id гиста; на втором вставь тот же токен и id и нажми
                  «Загрузить из облака».
                </p>
              </div>
            </div>
            <div className="cloud-form">
              <label className="field">
                <span className="field-label">Токен GitHub</span>
                <input
                  className="input"
                  type="password"
                  value={syncToken}
                  onChange={(e) => setSyncToken(e.target.value)}
                  placeholder="ghp_… или github_pat_…"
                  autoComplete="off"
                />
              </label>
              <label className="field">
                <span className="field-label">
                  Id гиста <span className="muted">(заполнится сам при первом сохранении)</span>
                </span>
                <input
                  className="input"
                  value={syncGistId}
                  onChange={(e) => setSyncGistId(e.target.value)}
                  placeholder="например, 1a2b3c4d5e6f…"
                  autoComplete="off"
                />
              </label>
            </div>
            <div className="btn-row today-data-actions">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => void handleCloudPush()}
                disabled={syncBusy || !syncToken.trim()}
              >
                {syncBusy ? 'Синхронизация…' : 'Сохранить в облако'}
              </button>
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => void handleCloudPull()}
                disabled={syncBusy || !syncGistId.trim()}
              >
                Загрузить из облака
              </button>
              {sync.lastSyncAt && (
                <span className="muted cloud-last">
                  Последняя синхронизация: {formatDate(sync.lastSyncAt)}
                </span>
              )}
            </div>
            {syncMsg && (
              <p
                className={`today-data-msg ${syncMsg.error ? 'error' : ''}`}
                role="status"
              >
                {syncMsg.text}
              </p>
            )}
            {pullCandidate && (
              <div className="confirm-box">
                <p>
                  Загрузить прогресс из облака? Текущий прогресс на этом
                  устройстве будет заменён данными из гиста.
                </p>
                <div className="btn-row">
                  <button
                    className="btn btn-danger btn-sm"
                    onClick={() => {
                      applyBackupExtras(pullCandidate.extras);
                      onImportState(pullCandidate.state);
                      setPullCandidate(null);
                      const next = { ...sync, token: syncToken, gistId: syncGistId.trim(), lastSyncAt: Date.now() };
                      saveSyncConfig(next, isSessionOnlySync());
                      setSync(next);
                      setSyncMsg({ text: 'Прогресс загружен из облака.' });
                    }}
                  >
                    Да, загрузить
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setPullCandidate(null)}
                  >
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </section>
        )}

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
