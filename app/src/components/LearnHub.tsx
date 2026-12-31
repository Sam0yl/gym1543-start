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
            План обучения, тренажёр, теория и русский язык. Начни с того, что
            подсказывает план, — остальное всегда под рукой.
          </p>
        </section>

        <div className="hub-grid">
          <article className="card card-pad hub-card hub-card-main">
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

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconSpark size={22} />
            </div>
            <span className="eyebrow">Практика</span>
            <h2>Тренажёр</h2>
            <p>Задачи-аналоги с подсказками и умным подбором следующей задачи.</p>
            <div className="hub-progress">
              <div className="progress">
                <div className="progress-bar" style={{ width: `${pct}%` }} />
              </div>
              <span className="muted small">
                Решено {solvedAnalogs} из {totalAnalogs}
              </span>
            </div>
            <button className="btn btn-secondary btn-block" onClick={onOpenPractice}>
              Тренажёр: похожие задачи
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconList size={22} />
            </div>
            <span className="eyebrow">Устная часть</span>
            <h2>Теория</h2>
            <p>Карточки определений, теорем и формул с интервалами повторения.</p>
            <div className="hub-meta">
              <span className="pill pill-soft">Усвоено {theoryMastered} карточек</span>
            </div>
            <button className="btn btn-secondary btn-block" onClick={onOpenTheory}>
              Устная теория: карточки
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconPen size={22} />
            </div>
            <span className="eyebrow">Русский язык</span>
            <h2>Правила и диктант</h2>
            <p>Правила, пропуски и аудио-диктанты с проверкой по словам и буквам.</p>
            <div className="hub-meta">
              <span className="pill pill-soft">Диктантов проверено: {dictationsDone}</span>
            </div>
            <button className="btn btn-secondary btn-block" onClick={onOpenRussian}>
              Русский язык: правила и диктант
            </button>
          </article>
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
