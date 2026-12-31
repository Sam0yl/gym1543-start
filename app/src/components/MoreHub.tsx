import type { AppState } from '../data/types';
import { DataTools } from './DataTools';
import { Reminders } from './Reminders';
import { HubHeader, TabBar } from './TabBar';
import type { TabId } from './TabBar';
import { IconArrowRight, IconClock, IconInfo, IconList, IconPen, IconSpark, IconTarget } from './Icons';

export function MoreHub({
  state,
  onOpenMentor,
  onOpenParent,
  onOpenReport,
  onOpenSearch,
  onOpenSettings,
  onImportState,
  onResetAll,
  onNavigate,
}: {
  state: AppState;
  onOpenMentor: () => void;
  onOpenParent: () => void;
  onOpenReport: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
  onImportState: (next: AppState) => void;
  onResetAll: () => void;
  onNavigate: (tab: TabId) => void;
}) {
  return (
    <div className="screen with-tabbar hub">
      <HubHeader>
        <button className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
          Настройки
        </button>
      </HubHeader>
      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Ещё</span>
          <h1 className="display h2">Помощники и настройки</h1>
          <p className="lead">
            Наставник, родительский режим, поиск по курсу, настройки, резервная
            копия и облако. Всё служебное — здесь, чтобы не мешать занятиям.
          </p>
        </section>

        <div className="hub-grid">
          <article className="card card-pad hub-card hub-card-main">
            <div className="hub-card-icon">
              <IconSpark size={22} />
            </div>
            <span className="eyebrow">Разбор по шагам</span>
            <h2>Наставник</h2>
            <p>
              Сократический разбор задачи, проверка доказательства, генератор
              похожих задач, озвучка и AI-диалог (по желанию).
            </p>
            <button className="btn btn-primary btn-block" onClick={onOpenMentor}>
              Наставник: разбор по шагам <IconArrowRight size={18} />
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconTarget size={22} />
            </div>
            <span className="eyebrow">Для родителей</span>
            <h2>Родительский режим</h2>
            <p>PIN, статус «занимался сегодня», цель, заметки, отчёт и несколько профилей детей.</p>
            <div className="btn-row hub-card-actions">
              <button className="btn btn-secondary btn-sm" onClick={onOpenParent}>
                Родительский режим
              </button>
              <button className="btn btn-ghost btn-sm" onClick={onOpenReport}>
                Отчёт родителю
              </button>
            </div>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconList size={22} />
            </div>
            <span className="eyebrow">Поиск</span>
            <h2>Найти по курсу</h2>
            <p>Задачи, похожие задачи, пробники, физика, уроки, теория и правила русского языка.</p>
            <button className="btn btn-secondary btn-block" onClick={onOpenSearch}>
              Поиск по задачам и урокам
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconPen size={22} />
            </div>
            <span className="eyebrow">Настройки</span>
            <h2>Ключи, тема, установка</h2>
            <p>AI-ключи и токен GitHub, тёмная тема, крупный шрифт, установка приложения.</p>
            <button className="btn btn-secondary btn-block" onClick={onOpenSettings}>
              Открыть настройки
            </button>
          </article>
        </div>

        <section className="hub-section">
          <h2 className="section-title">
            <IconClock size={18} /> Напоминания
          </h2>
          <Reminders />
        </section>

        <section className="hub-section">
          <h2 className="section-title">
            <IconInfo size={18} /> Данные, резервная копия и облако
          </h2>
          <DataTools state={state} onImportState={onImportState} onResetAll={onResetAll} />
        </section>
      </main>
      <TabBar active="more" onNavigate={onNavigate} />
    </div>
  );
}
