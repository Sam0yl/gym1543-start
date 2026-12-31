import { useEffect, useMemo, useState } from 'react';
import type { AppState } from '../data/types';
import { dayKey } from '../lib/activity';
import type { ProfileMeta } from '../lib/profiles';
import { hashPin, isHashedPin, verifyPin } from '../lib/parentPin';
import { buildWeeklyReport } from '../lib/report';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconFlag,
  IconInfo,
  IconPen,
  IconRefresh,
  IconTarget,
  IconX,
} from './Icons';

interface ParentNote {
  id: string;
  text: string;
  date: number;
}

interface ParentConfig {
  pin: string;
  goal: string;
  notes: ParentNote[];
}

const KEY = 'gym1543-start:parent';

function loadParent(): ParentConfig {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { pin: '', goal: '', notes: [] };
    const obj = JSON.parse(raw) as Partial<ParentConfig>;
    return {
      pin: typeof obj.pin === 'string' ? obj.pin : '',
      goal: typeof obj.goal === 'string' ? obj.goal : '',
      notes: Array.isArray(obj.notes)
        ? obj.notes.filter((n) => n && typeof n.text === 'string').map((n) => ({
            id: String(n.id ?? n.date ?? Math.random()),
            text: n.text,
            date: typeof n.date === 'number' ? n.date : Date.now(),
          }))
        : [],
    };
  } catch {
    return { pin: '', goal: '', notes: [] };
  }
}

function saveParent(cfg: ParentConfig): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

export function Parent({
  state,
  profiles,
  activeProfileId,
  onSwitchProfile,
  onCreateProfile,
  onDeleteProfile,
  onOpenReport,
  onOpenSettings,
  onOpenToday,
  backLabel,
  onBack,
}: {
  state: AppState;
  profiles: ProfileMeta[];
  activeProfileId: string;
  onSwitchProfile: (id: string) => void;
  onCreateProfile: (name: string) => void;
  onDeleteProfile: (id: string) => void;
  onOpenReport: () => void;
  onOpenSettings: () => void;
  onOpenToday: () => void;
  backLabel: string;
  onBack: () => void;
}) {
  const [cfg, setCfg] = useState<ParentConfig>(() => loadParent());
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinSetup, setPinSetup] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [goalDraft, setGoalDraft] = useState(cfg.goal);
  const [noteDraft, setNoteDraft] = useState('');
  const [newChild, setNewChild] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  // Миграция старого открытого PIN в SHA-256-хеш при первом открытии экрана
  useEffect(() => {
    if (!cfg.pin || isHashedPin(cfg.pin)) return;
    let alive = true;
    void hashPin(cfg.pin).then((hashed) => {
      if (!alive) return;
      setCfg((prev) => {
        if (isHashedPin(prev.pin)) return prev;
        const next = { ...prev, pin: hashed };
        saveParent(next);
        return next;
      });
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const now = Date.now();
  const report = useMemo(() => buildWeeklyReport(state, now), [state, now]);
  const today = dayKey(now);
  const studiedToday =
    state.activity.lastDate === today ||
    Object.values(state.practice.attempts).some((a) => dayKey(a.updatedAt) === today) ||
    Object.values(state.journal.entries).some((e) => dayKey(e.resolvedAt ?? 0) === today) ||
    state.oral.history.some((o) => dayKey(o.date) === today) ||
    Object.values(state.mocks.attempts).some((a) => dayKey(a.finishedAt ?? 0) === today);
  const name = state.profile.name.trim() || profiles.find((p) => p.id === activeProfileId)?.name || 'Ученик';

  function persist(next: ParentConfig) {
    setCfg(next);
    saveParent(next);
  }

  async function setupPin() {
    if (!/^\d{4}$/.test(pinSetup.trim())) {
      setPinError('PIN должен состоять из 4 цифр.');
      return;
    }
    const hashed = await hashPin(pinSetup.trim());
    persist({ ...cfg, pin: hashed });
    setPinError(null);
    setUnlocked(true);
    setPinSetup('');
  }

  async function tryUnlock() {
    const ok = await verifyPin(pinInput, cfg.pin);
    if (ok) {
      if (!isHashedPin(cfg.pin)) {
        persist({ ...cfg, pin: await hashPin(pinInput.trim()) });
      }
      setUnlocked(true);
      setPinError(null);
      setPinInput('');
    } else {
      setPinError('Неверный PIN. Попробуй ещё раз.');
    }
  }

  function saveGoal() {
    persist({ ...cfg, goal: goalDraft.trim() });
    setMsg('Цель сохранена.');
  }

  function addNote() {
    const text = noteDraft.trim();
    if (!text) return;
    persist({ ...cfg, notes: [{ id: `n${Date.now()}`, text, date: Date.now() }, ...cfg.notes] });
    setNoteDraft('');
    setMsg('Заметка добавлена.');
  }

  function deleteNote(id: string) {
    persist({ ...cfg, notes: cfg.notes.filter((n) => n.id !== id) });
  }

  function addChild() {
    const n = newChild.trim();
    if (!n) return;
    onCreateProfile(n);
    setNewChild('');
    setMsg(`Профиль «${n}» создан и открыт.`);
  }

  // ── Вход по PIN ──
  if (!unlocked) {
    return (
      <div className="screen">
        <header className="topbar">
          <Brand small />
          <button className="btn btn-ghost btn-sm" onClick={onBack}>
            <IconArrowLeft size={17} /> {backLabel}
          </button>
        </header>
        <main className="container narrow parent">
          <section className="hero compact">
            <span className="eyebrow">Родительский режим</span>
            <h1 className="display h2">
              {cfg.pin ? 'Введите PIN' : 'Придумайте PIN родителя'}
            </h1>
            <p className="lead">
              {cfg.pin
                ? 'Родительский экран защищён PIN-кодом, чтобы ученик случайно не изменил цели и заметки.'
                : 'PIN — простая защита от случайного входа: он хранится на этом устройстве в виде SHA-256-хеша.'}
            </p>
          </section>
          <section className="card card-pad parent-pin-card">
            {cfg.pin ? (
              <>
                <label className="field">
                  <span className="field-label">PIN (4 цифры)</span>
                  <input
                    className="input"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinInput}
                    onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') tryUnlock();
                    }}
                    autoComplete="off"
                  />
                </label>
                {pinError && <p className="mentor-error">{pinError}</p>}
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={() => void tryUnlock()}>
                    Войти
                  </button>
                </div>
              </>
            ) : (
              <>
                <label className="field">
                  <span className="field-label">Придумайте PIN (4 цифры)</span>
                  <input
                    className="input"
                    type="password"
                    inputMode="numeric"
                    maxLength={4}
                    value={pinSetup}
                    onChange={(e) => setPinSetup(e.target.value.replace(/\D/g, ''))}
                    autoComplete="off"
                  />
                </label>
                {pinError && <p className="mentor-error">{pinError}</p>}
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={() => void setupPin()}>
                    Сохранить PIN и войти
                  </button>
                </div>
              </>
            )}
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow parent">
        <section className="hero compact">
          <span className="eyebrow">Родительский режим · {name}</span>
          <h1 className="display h2">Как идут занятия</h1>
          <p className="lead">
            Короткая сводка для родителя: занимался ли ребёнок сегодня, что
            сделано за неделю, цели и заметки. Полный отчёт можно скачать или
            открыть для печати.
          </p>
        </section>

        <section className={`card card-pad parent-today-card ${studiedToday ? 'ok' : 'warn'}`}>
          <div className="parent-today-icon">
            {studiedToday ? <IconCheck size={22} /> : <IconClock size={22} />}
          </div>
          <div>
            <span className="eyebrow">Сегодня</span>
            <h2 className="card-title">
              {studiedToday ? 'Занимался(ась) сегодня' : 'Сегодня занятий ещё не было'}
            </h2>
            <p className="muted">
              Серия: {report.streak} {plural(report.streak, 'день', 'дня', 'дней')} · активных дней за неделю: {report.activeDays} из 7
            </p>
          </div>
        </section>

        <div className="report-kpis">
          <div className="card card-pad report-kpi">
            <IconTarget size={18} />
            <b>{report.masteryAvg}%</b>
            <span>среднее мастерство</span>
          </div>
          <div className="card card-pad report-kpi">
            <IconCheck size={18} />
            <b>{report.solvedPractice}</b>
            <span>решено аналогов за неделю</span>
          </div>
          <div className="card card-pad report-kpi">
            <IconFlag size={18} />
            <b>{report.activeErrors}</b>
            <span>ошибок в работе</span>
          </div>
          <div className="card card-pad report-kpi">
            <IconPen size={18} />
            <b>
              {report.oralPassed}/{report.oralTotal}
            </b>
            <span>устных билетов сдано</span>
          </div>
        </div>

        <div className="btn-row parent-actions">
          <button className="btn btn-primary btn-sm" onClick={onOpenReport}>
            Недельный отчёт родителю
          </button>
          <button className="btn btn-secondary btn-sm" onClick={onOpenToday}>
            План на сегодня
          </button>
          <button className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
            Настройки ключей
          </button>
        </div>

        <section className="card card-pad settings-section">
          <h2 className="card-title">Цель на неделю / месяц</h2>
          <label className="field">
            <span className="field-label">Что важно на этой неделе</span>
            <textarea
              className="input textarea"
              rows={2}
              value={goalDraft}
              onChange={(e) => setGoalDraft(e.target.value)}
              placeholder="Например: разобрать геометрию, написать пробник № 2 на 70%+, сдать устный билет 1"
            />
          </label>
          <div className="btn-row">
            <button className="btn btn-primary btn-sm" onClick={saveGoal}>
              Сохранить цель
            </button>
          </div>
        </section>

        <section className="card card-pad settings-section">
          <h2 className="card-title">Заметки родителя</h2>
          <label className="field">
            <span className="field-label">Новая заметка</span>
            <textarea
              className="input textarea"
              rows={2}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="Например: в среду занимались 40 минут, геометрия идёт легче"
            />
          </label>
          <div className="btn-row">
            <button className="btn btn-primary btn-sm" onClick={addNote} disabled={!noteDraft.trim()}>
              Добавить заметку
            </button>
          </div>
          {cfg.notes.length === 0 ? (
            <p className="muted">Заметок пока нет.</p>
          ) : (
            <ul className="parent-notes">
              {cfg.notes.map((n) => (
                <li key={n.id}>
                  <div>
                    <span className="muted small">{new Date(n.date).toLocaleString('ru-RU')}</span>
                    <p>{n.text}</p>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => deleteNote(n.id)} aria-label="Удалить заметку">
                    <IconX size={15} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card card-pad settings-section">
          <h2 className="card-title">Профили детей на этом устройстве</h2>
          <p className="field-hint">
            У каждого ребёнка — свой прогресс, диагностика и отчёты. Переключение
            профиля сохраняет текущий прогресс и открывает выбранный.
          </p>
          <ul className="parent-profiles">
            {profiles.map((p) => (
              <li key={p.id}>
                <span>
                  {p.name || (p.id === 'default' ? 'Основной профиль' : 'Ученик')}
                  {p.id === activeProfileId && <span className="pill pill-soft">активный</span>}
                </span>
                <div className="btn-row">
                  {p.id !== activeProfileId && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        onSwitchProfile(p.id);
                        setMsg(`Открыт профиль «${p.name || 'Основной'}».`);
                      }}
                    >
                      Переключиться <IconArrowRight size={15} />
                    </button>
                  )}
                  {p.id !== 'default' && (
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => setConfirmDelete(p.id)}
                    >
                      Удалить
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {confirmDelete && (
            <div className="confirm-box">
              <p>Удалить профиль и весь его прогресс? Это действие нельзя отменить.</p>
              <div className="btn-row">
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    onDeleteProfile(confirmDelete);
                    setConfirmDelete(null);
                    setMsg('Профиль удалён.');
                  }}
                >
                  Да, удалить
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(null)}>
                  Отмена
                </button>
              </div>
            </div>
          )}
          <div className="parent-new-child">
            <input
              className="input"
              value={newChild}
              onChange={(e) => setNewChild(e.target.value)}
              placeholder="Имя второго ребёнка"
              maxLength={40}
            />
            <button className="btn btn-primary btn-sm" onClick={addChild} disabled={!newChild.trim()}>
              Создать профиль
            </button>
          </div>
        </section>

        {msg && <p className="today-data-msg" role="status">{msg}</p>}

        <section className="card card-pad settings-section">
          <h2 className="card-title">
            <IconInfo size={18} /> Безопасность и сброс PIN
          </h2>
          <p className="field-hint">
            PIN хранится на этом устройстве в виде SHA-256-хеша и защищает только от
            случайного входа. Если забыли PIN — сбросьте его и задайте новый.
          </p>
          <div className="btn-row">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => {
                persist({ ...cfg, pin: '' });
                setUnlocked(false);
                setPinSetup('');
                setPinError(null);
              }}
            >
              <IconRefresh size={15} /> Сменить PIN
            </button>
          </div>
        </section>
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
