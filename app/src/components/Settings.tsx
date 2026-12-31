import { useEffect, useState } from 'react';
import { canInstall, INSTALL_AVAILABLE_EVENT, promptInstall } from '../lib/install';
import type { MentorConfig } from '../lib/mentor';
import type { Prefs } from '../lib/preferences';
import { loadPrefs, savePrefs } from '../lib/preferences';
import {
  askAi,
  isAiConfigured,
  isSessionOnlyAi,
  isValidApiUrl,
  loadMentorConfig,
  saveMentorConfig,
} from '../lib/mentor';
import {
  AI_PROVIDERS,
  GITHUB_FINE_GRAINED_TOKEN_URL,
  GITHUB_TOKEN_STEPS,
  GITHUB_TOKEN_URL,
  GITHUB_TOKENS_PAGE,
} from '../lib/providers';
import type { SyncConfig } from '../lib/sync';
import {
  clearSyncConfig,
  isSessionOnlySync,
  loadSyncConfig,
  saveSyncConfig,
  verifyToken,
} from '../lib/sync';
import { formatDate } from '../lib/storage';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconCheck,
  IconInfo,
  IconRefresh,
  IconSpark,
  IconTarget,
} from './Icons';

type Msg = { text: string; error?: boolean } | null;

export function Settings({
  backLabel,
  onBack,
}: {
  backLabel: string;
  onBack: () => void;
}) {
  // ── AI-наставник ──
  const [ai, setAi] = useState<MentorConfig>(() => loadMentorConfig());
  const [aiUrl, setAiUrl] = useState(ai.apiUrl);
  const [aiModel, setAiModel] = useState(ai.model);
  const [aiKey, setAiKey] = useState(ai.apiKey);
  const [showAiKey, setShowAiKey] = useState(false);
  const [sessionAi, setSessionAi] = useState(() => isSessionOnlyAi());
  const [aiMsg, setAiMsg] = useState<Msg>(null);
  const [aiTesting, setAiTesting] = useState(false);

  // ── GitHub Gist ──
  const [sync, setSync] = useState<SyncConfig>(() => loadSyncConfig());
  const [ghToken, setGhToken] = useState(sync.token);
  const [ghGistId, setGhGistId] = useState(sync.gistId);
  const [showGhToken, setShowGhToken] = useState(false);
  const [sessionSync, setSessionSync] = useState(() => isSessionOnlySync());
  const [ghMsg, setGhMsg] = useState<Msg>(null);
  const [ghTesting, setGhTesting] = useState(false);

  // ── Внешний вид и установка ──
  const [prefs, setPrefs] = useState<Prefs>(() => loadPrefs());
  const [installAvail, setInstallAvail] = useState(() => canInstall());
  const [installMsg, setInstallMsg] = useState<string | null>(null);

  useEffect(() => {
    const onAvail = () => setInstallAvail(true);
    window.addEventListener(INSTALL_AVAILABLE_EVENT, onAvail);
    return () => window.removeEventListener(INSTALL_AVAILABLE_EVENT, onAvail);
  }, []);

  function changePrefs(patch: Partial<Prefs>) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    savePrefs(next);
  }

  async function handleInstall() {
    const ok = await promptInstall();
    setInstallAvail(canInstall());
    setInstallMsg(
      ok
        ? 'Приложение установлено — открывай его с рабочего стола.'
        : 'Установка отложена. Можно установить позже из меню браузера.',
    );
  }

  function draftAi(): MentorConfig {
    return {
      apiUrl: aiUrl.trim() || 'https://api.openai.com/v1/chat/completions',
      model: aiModel.trim() || 'gpt-4o-mini',
      apiKey: aiKey.trim(),
    };
  }

  function applyProvider(id: string) {
    const p = AI_PROVIDERS.find((x) => x.id === id);
    if (!p) return;
    setAiUrl(p.apiUrl);
    setAiModel(p.model);
    setAiMsg({
      text: `Подставлены адрес и модель «${p.name}». ${
        p.keyPlaceholder
          ? `В поле ключа напиши «${p.keyPlaceholder}».`
          : `Получи ключ на ${p.keyLabel} и вставь его в поле «API-ключ».`
      }`,
    });
  }

  function saveAi() {
    const next = draftAi();
    if (!isValidApiUrl(next.apiUrl)) {
      setAiMsg({
        text: 'Недопустимый адрес API: нужен https:// (или http://localhost / http://127.0.0.1 для Ollama).',
        error: true,
      });
      return;
    }
    setAi(next);
    setAiUrl(next.apiUrl);
    setAiModel(next.model);
    setAiKey(next.apiKey);
    saveMentorConfig(next, sessionAi);
    setAiMsg({
      text: isAiConfigured(next)
        ? `Настройки AI сохранены: модель ${next.model}${
            sessionAi ? ' (ключ — только до закрытия вкладки)' : ''
          }. Открой «Наставник» → «AI-диалог».`
        : 'Адрес и модель сохранены, но API-ключ пустой — AI-диалог пока не подключён.',
      error: !isAiConfigured(next),
    });
  }

  async function testAi() {
    const cfg = draftAi();
    if (!isAiConfigured(cfg)) {
      setAiMsg({ text: 'Сначала вставь API-ключ и адрес с моделью.', error: true });
      return;
    }
    if (!isValidApiUrl(cfg.apiUrl)) {
      setAiMsg({
        text: 'Недопустимый адрес API: нужен https:// (или http://localhost / http://127.0.0.1 для Ollama).',
        error: true,
      });
      return;
    }
    setAiTesting(true);
    setAiMsg(null);
    try {
      const reply = await askAi(cfg, [
        { role: 'user', content: 'Ответь одним словом: готов' },
      ]);
      setAiMsg({ text: `Связь есть! AI ответил: «${reply.slice(0, 120)}». Не забудь нажать «Сохранить настройки AI».` });
    } catch (e) {
      setAiMsg({
        text: e instanceof Error ? e.message : 'Не удалось подключиться к AI-сервису.',
        error: true,
      });
    } finally {
      setAiTesting(false);
    }
  }

  function disableAi() {
    const next: MentorConfig = { ...draftAi(), apiKey: '' };
    setAi(next);
    setAiKey('');
    saveMentorConfig(next, false);
    setAiMsg({ text: 'API-ключ удалён с устройства. Локальный наставник продолжает работать офлайн.' });
  }

  function saveSync() {
    const next: SyncConfig = {
      ...sync,
      token: ghToken.trim(),
      gistId: ghGistId.trim(),
    };
    setSync(next);
    setGhToken(next.token);
    setGhGistId(next.gistId);
    saveSyncConfig(next, sessionSync);
    setGhMsg({
      text: next.token
        ? next.gistId
          ? 'Токен и id гиста сохранены. На экране «Сегодня» доступны кнопки «Сохранить в облако» и «Загрузить из облака».'
          : 'Токен сохранён. Открой «Сегодня» и нажми «Сохранить в облако» — id гиста появится автоматически.'
        : 'Токен пустой — облачная синхронизация не подключена.',
      error: !next.token,
    });
  }

  async function testGh() {
    if (!ghToken.trim()) {
      setGhMsg({ text: 'Сначала вставь токен GitHub.', error: true });
      return;
    }
    setGhTesting(true);
    setGhMsg(null);
    try {
      const login = await verifyToken(ghToken.trim());
      const next: SyncConfig = {
        ...sync,
        token: ghToken.trim(),
        gistId: ghGistId.trim(),
        login,
      };
      setSync(next);
      saveSyncConfig(next, sessionSync);
      setGhMsg({ text: `Токен принят: пользователь GitHub ${login}. Настройки сохранены.` });
    } catch (e) {
      setGhMsg({
        text: e instanceof Error ? e.message : 'Не удалось проверить токен.',
        error: true,
      });
    } finally {
      setGhTesting(false);
    }
  }

  function disableSync() {
    clearSyncConfig();
    const empty: SyncConfig = { token: '', gistId: '', lastSyncAt: null };
    setSync(empty);
    setGhToken('');
    setGhGistId('');
    setGhMsg({ text: 'Токен и id гиста удалены с этого устройства. Резервная копия в файл продолжает работать.' });
  }

  const aiReady = isAiConfigured(ai);
  const ghReady = Boolean(sync.token.trim());

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow settings">
        <section className="hero compact">
          <span className="eyebrow">Настройки · ключи и токены</span>
          <h1 className="display h2">Каждый пользователь подключает свои ключи</h1>
          <p className="lead">
            Приложение не хранит ключи на сервере: всё, что ты вводишь ниже,
            сохраняется только в этом браузере (localStorage) и отправляется
            напрямую в выбранный сервис. Без ключей приложение работает офлайн:
            наставник, тренажёр, пробники, отчёт и резервная копия доступны
            всегда.
          </p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconSpark size={16} /> AI-диалог: {aiReady ? `подключён (${ai.model})` : 'не подключён'}
            </span>
            <span className="meta-chip">
              <IconRefresh size={16} /> Облако GitHub: {ghReady ? (sync.login ? `подключено (${sync.login})` : 'токен сохранён') : 'не подключено'}
            </span>
          </div>
        </section>

        <div className="note note-info">
          <IconInfo size={20} />
          <div>
            <b>Безопасность.</b> Ключи хранятся в браузере в открытом виде —
            не вводи их на чужих или общих устройствах. Любой ключ можно
            отозвать на сайте сервиса в любой момент. Приложение отправляет
            ключ только на тот адрес API и на api.github.com, которые ты сам
            указал.
          </div>
        </div>

        {/* ───────────── AI-наставник ───────────── */}
        <section className="card card-pad settings-section">
          <div className="settings-head">
            <div className="today-side-icon">
              <IconSpark size={20} />
            </div>
            <div>
              <span className="eyebrow">Раздел 1 · AI-диалог в наставнике</span>
              <h2 className="card-title">API-ключ AI-сервиса (необязательно)</h2>
              <p className="field-hint">
                Нужен только для вкладки «AI-диалог» в «Наставнике». Локальный
                разбор по шагам, проверка доказательства и генератор аналогов
                работают без ключа. Подойдёт любой сервис с
                OpenAI-совместимым API (chat completions).
              </p>
            </div>
          </div>

          <div className="settings-providers">
            <h3>Где взять ключ бесплатно</h3>
            {AI_PROVIDERS.map((p) => (
              <article className="provider-card" key={p.id}>
                <div className="provider-head">
                  <b>{p.name}</b>
                  <a
                    className="provider-link"
                    href={p.keyUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    {p.keyLabel} ↗
                  </a>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => applyProvider(p.id)}
                  >
                    Подставить адрес и модель
                  </button>
                </div>
                <p className="provider-note">{p.freeNote}</p>
                <details className="provider-steps">
                  <summary>Как получить ключ по шагам</summary>
                  <ol>
                    {p.steps.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ol>
                </details>
              </article>
            ))}
          </div>

          <div className="settings-form">
            <label className="field">
              <span className="field-label">Адрес API (chat completions)</span>
              <input
                className="input"
                value={aiUrl}
                onChange={(e) => setAiUrl(e.target.value)}
                placeholder="https://api.openai.com/v1/chat/completions"
                autoComplete="off"
              />
            </label>
            <label className="field">
              <span className="field-label">Модель</span>
              <input
                className="input"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                placeholder="gpt-4o-mini"
                autoComplete="off"
              />
            </label>
            <label className="field">
              <span className="field-label">API-ключ</span>
              <div className="settings-key-row">
                <input
                  className="input"
                  type={showAiKey ? 'text' : 'password'}
                  value={aiKey}
                  onChange={(e) => setAiKey(e.target.value)}
                  placeholder="sk-… или ключ выбранного сервиса"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowAiKey((v) => !v)}
                >
                  {showAiKey ? 'Скрыть' : 'Показать'}
                </button>
              </div>
            </label>
            <label className="settings-check">
              <input
                type="checkbox"
                checked={sessionAi}
                onChange={(e) => setSessionAi(e.target.checked)}
              />{' '}
              Хранить ключ только до закрытия вкладки (sessionStorage) — безопаснее на общем устройстве
            </label>
          </div>

          <div className="btn-row settings-actions">
            <button className="btn btn-primary" onClick={saveAi}>
              Сохранить настройки AI
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => void testAi()}
              disabled={aiTesting}
            >
              {aiTesting ? 'Проверяем…' : 'Проверить подключение'}
            </button>
            {ai.apiKey && (
              <button className="btn btn-ghost" onClick={disableAi}>
                Удалить ключ
              </button>
            )}
          </div>
          {aiMsg && (
            <p className={`settings-msg ${aiMsg.error ? 'error' : 'ok'}`} role="status">
              {aiMsg.error ? <IconInfo size={16} /> : <IconCheck size={16} />} {aiMsg.text}
            </p>
          )}
        </section>

        {/* ───────────── GitHub Gist ───────────── */}
        <section className="card card-pad settings-section">
          <div className="settings-head">
            <div className="today-side-icon">
              <IconTarget size={20} />
            </div>
            <div>
              <span className="eyebrow">Раздел 2 · Облачная синхронизация</span>
              <h2 className="card-title">Токен GitHub для Gist (необязательно)</h2>
              <p className="field-hint">
                Нужен, чтобы переносить прогресс между устройствами через
                приватный GitHub Gist. Аккаунт GitHub бесплатный; сам токен —
                тоже. Если синхронизация не нужна, пользуйся кнопками
                «Экспортировать прогресс» / «Импортировать» на экране «Сегодня».
              </p>
            </div>
          </div>

          <div className="settings-providers">
            <h3>Как получить токен GitHub бесплатно</h3>
            <ol className="settings-steps">
              {GITHUB_TOKEN_STEPS.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ol>
            <div className="btn-row">
              <a
                className="btn btn-secondary btn-sm"
                href={GITHUB_TOKEN_URL}
                target="_blank"
                rel="noreferrer noopener"
              >
                Создать токен с правом gist ↗
              </a>
              <a
                className="btn btn-ghost btn-sm"
                href={GITHUB_TOKENS_PAGE}
                target="_blank"
                rel="noreferrer noopener"
              >
                Все мои токены ↗
              </a>
              <a
                className="btn btn-ghost btn-sm"
                href={GITHUB_FINE_GRAINED_TOKEN_URL}
                target="_blank"
                rel="noreferrer noopener"
              >
                Fine-grained токен ↗
              </a>
            </div>
          </div>

          <div className="settings-form">
            <label className="field">
              <span className="field-label">Токен GitHub</span>
              <div className="settings-key-row">
                <input
                  className="input"
                  type={showGhToken ? 'text' : 'password'}
                  value={ghToken}
                  onChange={(e) => setGhToken(e.target.value)}
                  placeholder="ghp_… или github_pat_…"
                  autoComplete="off"
                />
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setShowGhToken((v) => !v)}
                >
                  {showGhToken ? 'Скрыть' : 'Показать'}
                </button>
              </div>
            </label>
            <label className="field">
              <span className="field-label">
                Id гиста <span className="muted">(появится сам после первого сохранения в облако)</span>
              </span>
              <input
                className="input"
                value={ghGistId}
                onChange={(e) => setGhGistId(e.target.value)}
                placeholder="например, 1a2b3c4d5e6f…"
                autoComplete="off"
              />
            </label>
            <label className="settings-check">
              <input
                type="checkbox"
                checked={sessionSync}
                onChange={(e) => setSessionSync(e.target.checked)}
              />{' '}
              Хранить токен только до закрытия вкладки (sessionStorage)
            </label>
          </div>

          <div className="btn-row settings-actions">
            <button className="btn btn-primary" onClick={saveSync}>
              Сохранить настройки облака
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => void testGh()}
              disabled={ghTesting}
            >
              {ghTesting ? 'Проверяем…' : 'Проверить токен'}
            </button>
            {ghReady && (
              <button className="btn btn-ghost" onClick={disableSync}>
                Отключить синхронизацию
              </button>
            )}
          </div>
          {sync.lastSyncAt && (
            <p className="field-hint">
              Последняя синхронизация: {formatDate(sync.lastSyncAt)}. Кнопки
              «Сохранить в облако» / «Загрузить из облака» — на экране «Сегодня».
            </p>
          )}
          {ghMsg && (
            <p className={`settings-msg ${ghMsg.error ? 'error' : 'ok'}`} role="status">
              {ghMsg.error ? <IconInfo size={16} /> : <IconCheck size={16} />} {ghMsg.text}
            </p>
          )}
        </section>

        <section className="card card-pad settings-section">
          <div className="settings-head">
            <div className="today-side-icon">
              <IconTarget size={20} />
            </div>
            <div>
              <span className="eyebrow">Раздел 3 · Внешний вид и установка</span>
              <h2 className="card-title">Тема, размер шрифта, приложение на устройстве</h2>
              <p className="field-hint">
                Настройки применяются сразу и сохраняются на этом устройстве.
              </p>
            </div>
          </div>
          <div className="settings-form">
            <div className="field">
              <span className="field-label">Тема оформления</span>
              <div className="segmented" role="group" aria-label="Тема оформления">
                <button
                  type="button"
                  className={`seg-btn ${prefs.theme === 'light' ? 'active' : ''}`}
                  onClick={() => changePrefs({ theme: 'light' })}
                >
                  Светлая
                </button>
                <button
                  type="button"
                  className={`seg-btn ${prefs.theme === 'dark' ? 'active' : ''}`}
                  onClick={() => changePrefs({ theme: 'dark' })}
                >
                  Тёмная
                </button>
              </div>
            </div>
            <div className="field">
              <span className="field-label">Размер шрифта</span>
              <div className="segmented" role="group" aria-label="Размер шрифта">
                <button
                  type="button"
                  className={`seg-btn ${prefs.font === 'normal' ? 'active' : ''}`}
                  onClick={() => changePrefs({ font: 'normal' })}
                >
                  Обычный
                </button>
                <button
                  type="button"
                  className={`seg-btn ${prefs.font === 'large' ? 'active' : ''}`}
                  onClick={() => changePrefs({ font: 'large' })}
                >
                  Крупный
                </button>
              </div>
            </div>
          </div>

          <div className="settings-providers">
            <h3>Установить как приложение</h3>
            <p className="provider-note">
              Приложение работает офлайн и устанавливается бесплатно — без
              магазинов приложений.
            </p>
            <ul className="settings-steps">
              <li>
                <b>Android / Chrome:</b> меню браузера (⋮) → «Установить приложение» или «Добавить на главный экран».{' '}
                {installAvail && (
                  <button className="btn btn-primary btn-sm" onClick={() => void handleInstall()}>
                    Установить приложение
                  </button>
                )}
              </li>
              <li>
                <b>iPhone / iPad (Safari):</b> кнопка «Поделиться» (квадрат со стрелкой) → «На экран „Домой“» → «Добавить».
              </li>
              <li>
                <b>Компьютер (Chrome / Edge):</b> значок установки в адресной строке или меню → «Установить 1543 Старт».
              </li>
            </ul>
            {installMsg && <p className="settings-msg ok">{installMsg}</p>}
            <div className="btn-row">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  try {
                    localStorage.removeItem('gym1543-start:onboarded');
                  } catch {
                    // ignore
                  }
                  window.dispatchEvent(new Event('gym1543:show-onboarding'));
                  onBack();
                }}
              >
                Показать обучение по приложению
              </button>
            </div>
          </div>
        </section>

        <p className="micro center settings-foot">
          Ключи и токены не попадают в резервную копию прогресса и в отчёт
          родителю — они хранятся отдельно, только в этом браузере.
        </p>
      </main>
    </div>
  );
}
