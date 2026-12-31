import { HubHeader, TabBar } from './TabBar';
import type { TabId } from './TabBar';
import { IconArrowRight, IconClock, IconFlag, IconInfo, IconList, IconPen, IconTarget } from './Icons';

export function ExamHub({
  daysLeft,
  mocksCount,
  oralCount,
  onOpenMocks,
  onOpenOral,
  onOpenExamPlan,
  onOpenAdmission,
  onOpenSettings,
  onNavigate,
}: {
  daysLeft: number;
  mocksCount: number;
  oralCount: number;
  onOpenMocks: () => void;
  onOpenOral: () => void;
  onOpenExamPlan: () => void;
  onOpenAdmission: () => void;
  onOpenSettings: () => void;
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
          <span className="eyebrow">Экзамен</span>
          <h1 className="display h2">Проверка в формате 1543</h1>
          <p className="lead">
            {daysLeft > 0
              ? `До экзамена ${daysLeft} ${plural(daysLeft, 'день', 'дня', 'дней')}. Пробники с таймером, устный экзамен и план подготовки.`
              : 'Экзаменационный день. Пробники с таймером, устный экзамен и план подготовки.'}
          </p>
        </section>

        <div className="hub-grid">
          <article className="card card-pad hub-card hub-card-main">
            <div className="hub-card-icon">
              <IconClock size={22} />
            </div>
            <span className="eyebrow">Письменная часть</span>
            <h2>Пробники с таймером</h2>
            <p>
              {mocksCount} вариантов: письменные по 8 задач на 120 минут и
              физические. Автопроверка, разбор и ориентир по школьной шкале.
            </p>
            <button className="btn btn-primary btn-block" onClick={onOpenMocks}>
              Пробник с таймером · 120 минут <IconArrowRight size={18} />
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconTarget size={22} />
            </div>
            <span className="eyebrow">Устная часть</span>
            <h2>Устный экзамен</h2>
            <p>
              {oralCount} билетов: подготовка 40 минут, запись рассказа,
              вопросы комиссии и самооценка.
            </p>
            <button className="btn btn-secondary btn-block" onClick={onOpenOral}>
              Устный экзамен с записью
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconFlag size={22} />
            </div>
            <span className="eyebrow">План и дата</span>
            <h2>План до экзамена</h2>
            <p>Обратный отсчёт, недельный план с вехами, «план Б» и чек-лист дня экзамена.</p>
            <button className="btn btn-secondary btn-block" onClick={onOpenExamPlan}>
              План до экзамена
            </button>
          </article>

          <article className="card card-pad hub-card">
            <div className="hub-card-icon">
              <IconInfo size={22} />
            </div>
            <span className="eyebrow">Правила и ссылки</span>
            <h2>Поступление в 1543</h2>
            <p>Что сдают, как считают баллы, сроки и официальные демоверсии.</p>
            <button className="btn btn-secondary btn-block" onClick={onOpenAdmission}>
              Поступление в 1543: правила и ссылки
            </button>
          </article>
        </div>

        <div className="hub-note">
          <IconList size={16} /> В пробниках каждая задача весит 1 балл; школьная шкала ≈ 4 балла за задачу
          показывается как ориентир. <IconPen size={16} /> Разбор ошибок после пробника обязателен.
        </div>
      </main>
      <TabBar active="exam" onNavigate={onNavigate} />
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
