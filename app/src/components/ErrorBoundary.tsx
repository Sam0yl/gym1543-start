import { Component, type ReactNode } from 'react';
import { serializeBackup } from '../lib/backup';
import { loadState } from '../lib/storage';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

function downloadBackup(): void {
  try {
    // Активный профиль + extras (русский, теория, время, родитель, настройки, все профили)
    const state = loadState();
    const text = serializeBackup(state, Date.now());
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '1543-progress-emergency.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  } catch {
    // ignore
  }
}

/**
 * Ловит ошибки рендера, чтобы вместо белого экрана показать понятное
 * сообщение и кнопки восстановления (прогресс остаётся в localStorage).
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: unknown): void {
    // Локальный лог для отладки; никуда не отправляется
    console.error('1543 · Старт: ошибка приложения', error, info);
  }

  render(): ReactNode {
    if (!this.state.error) return this.props.children;
    return (
      <div className="screen">
        <main className="container narrow" style={{ paddingTop: 40 }}>
          <section className="card card-pad">
            <span className="eyebrow">Что-то пошло не так</span>
            <h1 className="display h2">Приложение столкнулось с ошибкой</h1>
            <p className="lead">
              Прогресс сохранён на устройстве. Попробуй перезагрузить страницу
              или вернуться на главную. Если ошибка повторяется — скачай
              аварийную копию прогресса.
            </p>
            <p className="field-hint">
              Техническая информация: {this.state.error.message || 'неизвестная ошибка'}
            </p>
            <div className="btn-row">
              <button
                className="btn btn-primary"
                onClick={() => window.location.reload()}
              >
                Перезагрузить
              </button>
              <button
                className="btn btn-secondary"
                onClick={() => {
                  window.location.hash = '#/welcome';
                  window.location.reload();
                }}
              >
                На главную
              </button>
              <button className="btn btn-ghost" onClick={downloadBackup}>
                Скачать аварийную копию
              </button>
            </div>
          </section>
        </main>
      </div>
    );
  }
}
