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
import { buildReminderIcs } from '../lib/ics';
import { formatDate } from '../lib/storage';
import type { SyncConfig } from '../lib/sync';
import {
  analyzeCloudPull,
  isSessionOnlySync,
  loadLocalChange,
  loadSyncConfig,
  pullFromCloud,
  pushToCloud,
  saveSyncConfig,
} from '../lib/sync';
import type { CloudPullRisk } from '../lib/sync';
import { IconInfo, IconPen, IconRefresh } from './Icons';

/**
 * Данные и облако: резервная копия, импорт, напоминание .ics, сброс,
 * синхронизация через приватный GitHub Gist. Вынесено из «Сегодня» в «Ещё»,
 * чтобы главный экран оставался спокойным.
 */
export function DataTools({
  state,
  onImportState,
  onResetAll,
}: {
  state: AppState;
  onImportState: (next: AppState) => void;
  onResetAll: () => void;
}) {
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
    updatedAt: number;
    risk: CloudPullRisk;
  } | null>(null);

  function handleExport() {
    downloadTextFile(backupFileName(), serializeBackup(state), 'application/json;charset=utf-8');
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
      setDataMsg({ text: 'Не удалось открыть файл. Попробуй ещё раз.', error: true });
    }
  }

  function handleIcs() {
    downloadTextFile('1543-reminder.ics', buildReminderIcs(), 'text/calendar;charset=utf-8');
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
      const next: SyncConfig = { ...cfg, gistId: res.gistId, lastSyncAt: Date.now() };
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
      const risk = analyzeCloudPull(loadLocalChange(), sync.lastSyncAt, res.updatedAt);
      setPullCandidate({ state: res.state, extras: res.extras, updatedAt: res.updatedAt, risk });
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
    <div className="data-tools">
      <details className="card card-pad today-data-card data-disclosure">
        <summary className="data-summary">
          <span className="today-side-icon">
            <IconPen size={20} />
          </span>
          <span className="data-summary-text">
            <span className="eyebrow">Данные и режим</span>
            <span className="data-summary-title">Резервная копия и напоминания</span>
            <span className="data-summary-hint">
              Экспорт в файл, импорт, календарь .ics и сброс прогресса
            </span>
          </span>
          <span className="data-chevron" aria-hidden="true" />
        </summary>
        <div className="data-body">
          <p className="data-lead">
            Прогресс хранится на этом устройстве. Экспортируй его в файл, чтобы
            перенести на другое устройство или не потерять при очистке браузера.
            В копию входят диагностика, тренажёр, пробники, устные, русский язык,
            теория, время, история активности, цели и заметки родителя, настройки, напоминания и все профили детей.
            Не входят: фото решений, ключи AI и токены.
          </p>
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
          <p className={`today-data-msg ${dataMsg.error ? 'error' : ''}`} role="status">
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
              пробники, устный экзамен и освоение тем? Это действие нельзя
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
        </div>
      </details>

      <details className="card card-pad today-data-card today-cloud-card data-disclosure">
        <summary className="data-summary">
          <span className="today-side-icon">
            <IconRefresh size={20} />
          </span>
          <span className="data-summary-text">
            <span className="eyebrow">Облачная синхронизация · GitHub Gist</span>
            <span className="data-summary-title">Сохранить прогресс в облако</span>
            <span className="data-summary-hint">
              {sync.lastSyncAt
                ? `Последняя синхронизация: ${formatDate(sync.lastSyncAt)}`
                : syncToken || syncGistId
                  ? 'Токен сохранён — можно сохранить прогресс в облако'
                  : 'Бесплатно и по желанию: перенос прогресса между устройствами'}
            </span>
          </span>
          <span className="data-chevron" aria-hidden="true" />
        </summary>
        <div className="data-body">
          <p className="data-lead">
            Нужен токен GitHub с правом создания gist (classic token, галочка
            «gist»). На первом устройстве нажми «Сохранить в облако» — появится
            id гиста; на втором вставь тот же токен и id и нажми «Загрузить из
            облака».
          </p>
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
          <p className={`today-data-msg ${syncMsg.error ? 'error' : ''}`} role="status">
            {syncMsg.text}
          </p>
        )}
        {pullCandidate && (
          <div className="confirm-box">
            {pullCandidate.risk !== 'none' && (
              <p className="cloud-warning" role="alert">
                <IconInfo size={16} />{' '}
                {pullCandidate.risk === 'conflict'
                  ? `Конфликт версий: в облаке версия от ${formatDate(pullCandidate.updatedAt)}, а локально есть изменения после последней синхронизации. Загрузка заменит локальный прогресс — сначала скачай резервную копию.`
                  : `Локальный прогресс менялся после последней синхронизации (${formatDate(pullCandidate.updatedAt)} в облаке). Загрузка заменит локальные изменения — сначала скачай резервную копию.`}
              </p>
            )}
            <p>
              Загрузить прогресс из облака? Текущий прогресс на этом устройстве
              будет заменён данными из гиста.
            </p>
            <div className="btn-row">
              {pullCandidate.risk !== 'none' && (
                <button className="btn btn-secondary btn-sm" onClick={handleExport}>
                  Скачать текущую копию
                </button>
              )}
              <button
                className="btn btn-danger btn-sm"
                onClick={() => {
                  applyBackupExtras(pullCandidate.extras);
                  onImportState(pullCandidate.state);
                  setPullCandidate(null);
                  const next = {
                    ...sync,
                    token: syncToken,
                    gistId: syncGistId.trim(),
                    lastSyncAt: Date.now(),
                  };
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
        </div>
      </details>
    </div>
  );
}
