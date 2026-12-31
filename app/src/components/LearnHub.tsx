import { HubHeader, TabBar } from './TabBar';
import type { TabId } from './TabBar';
import { IconArrowRight, IconBook, IconCheck, IconList, IconPen, IconSpark, IconTarget } from './Icons';

export function LearnHub({
  solvedAnalogs,
  totalAnalogs,
  planDone,
  planTotal,
  currentModuleTitle,
  theoryMastered,
  dictationsDone,
  onOpenTutor,
  onOpenPractice,
  onOpenTheory,
  onOpenRussian,
  onOpenSettings,
  onNavigate,
}: {
  solvedAnalogs: number;
  totalAnalogs: number;
  planDone: number;
  planTotal: number;
  currentModuleTitle: string | null;
  theoryMastered: number;
  dictationsDone: number;
  onOpenTutor: () => void;
  onOpenPractice: () => void;
  onOpenTheory: () => void;
  onOpenRussian: () => void;
  onOpenSettings: () => void;
  onNavigate: (tab: TabId) => void;
}) {
  const pct = totalAnalogs ? Math.round((solvedAnalogs / totalAnalogs) * 100) : 0;
  return (
    <div className="screen with-tabbar hub">
      <HubHeader>
        <button className="btn btn-ghost btn-sm" onClick={onOpenSettings}>
          Настройки
        </button>
      </HubHeader>
      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Учиться</span>
          <h1 className="display h2">Четыре спокойных шага к цели</h1>
          <p className="lead">
            Начни с плана — остальное всегда под рукой.
          </p>
        </section>

        <div className="hub-grid hub-rows">
          <article className="card card-pad hub-card hub-card-main hub-feature">
            <div className="hub-card-icon">
              <IconTarget size={22} />
            </div>
            <span className="eyebrow">Мой план</span>
            <h2>Режим репетитора</h2>
            <p>
              {currentModuleTitle
                ? `Следующий модуль: ${currentModuleTitle}. Урок → практика → устный вопрос.`
                : 'Персональный план из модулей: уроки, практика и устный вопрос.'}
            </p>
            <div className="hub-meta">
              <span className="pill pill-soft">
                Пройдено {planDone} из {planTotal}
              </span>
            </div>
            <button className="btn btn-primary btn-block" onClick={onOpenTutor}>
              Открыть мой план <IconArrowRight size={18} />
            </button>
          </article>

          <button
            type="button"
            className="card hub-row"
            onClick={onOpenPractice}
            aria-label="Тренажёр: похожие задачи"
          >
            <span className="hub-row-icon">
              <IconSpark size={20} />
            </span>
            <span className="hub-row-text">
              <b>Тренажёр</b>
              <small>
                Похожие задачи с подсказками · решено {solvedAnalogs} из {totalAnalogs}
              </small>
            </span>
            <span className="hub-row-meta">{pct}%</span>
            <IconArrowRight size={18} />
          </button>

          <button
            type="button"
            className="card hub-row"
            onClick={onOpenTheory}
            aria-label="Устная теория: карточки"
          >
            <span className="hub-row-icon">
              <IconList size={20} />
            </span>
            <span className="hub-row-text">
              <b>Теория</b>
              <small>Карточки определений, теорем и формул · усвоено {theoryMastered}</small>
            </span>
            <IconArrowRight size={18} />
          </button>

          <button
            type="button"
            className="card hub-row"
            onClick={onOpenRussian}
            aria-label="Русский язык: правила и диктант"
          >
            <span className="hub-row-icon">
              <IconPen size={20} />
            </span>
            <span className="hub-row-text">
              <b>Русский язык</b>
              <small>Правила, пропуски и аудио-диктанты · проверено: {dictationsDone}</small>
            </span>
            <IconArrowRight size={18} />
          </button>
        </div>

        <div className="hub-note">
          <IconBook size={16} /> Печатная рабочая тетрадь доступна внутри «Моего плана».
          <IconCheck size={16} /> Всё работает офлайн.
        </div>
      </main>
      <TabBar active="learn" onNavigate={onNavigate} />
    </div>
  );
}
