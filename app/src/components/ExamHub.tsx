import { HubHeader, TabBar } from './TabBar';
import type { TabId } from './TabBar';
import { IconArrowRight, IconClock, IconFlag, IconInfo, IconList, IconTarget } from './Icons';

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
              ? `До экзамена ${daysLeft} ${plural(daysLeft, 'день', 'дня', 'дней')}. Пробники, устный экзамен и план подготовки.`
              : 'Экзаменационный день. Пробники, устный экзамен и план подготовки.'}
          </p>
        </section>

        <div className="hub-grid hub-rows">
          <article className="card card-pad hub-card hub-card-main hub-feature">
            <div className="hub-card-icon">
              <IconClock size={22} />
            </div>
            <span className="eyebrow">Письменная часть</span>
            <h2>Пробники с таймером</h2>
            <p>
              {mocksCount} вариантов: письменные по 8–9 задач на 120 минут и
              физические. Автопроверка, разбор и ориентир по школьной шкале.
            </p>
            <button className="btn btn-primary btn-block" onClick={onOpenMocks}>
              Пробник с таймером · 120 минут <IconArrowRight size={18} />
            </button>
          </article>

          <button
            type="button"
            className="card hub-row"
            onClick={onOpenOral}
            aria-label="Устный экзамен с записью"
          >
            <span className="hub-row-icon">
              <IconTarget size={20} />
            </span>
            <span className="hub-row-text">
              <b>Устный экзамен</b>
              <small>{oralCount} билетов · подготовка 40 минут и рассказ с записью</small>
            </span>
            <IconArrowRight size={18} />
          </button>

          <button
            type="button"
            className="card hub-row"
            onClick={onOpenExamPlan}
            aria-label="План до экзамена"
          >
            <span className="hub-row-icon">
              <IconFlag size={20} />
            </span>
            <span className="hub-row-text">
              <b>План до экзамена</b>
              <small>Недели, вехи, план Б и чек-лист дня экзамена</small>
            </span>
            <IconArrowRight size={18} />
          </button>

          <button
            type="button"
            className="card hub-row"
            onClick={onOpenAdmission}
            aria-label="Поступление в 1543: правила и ссылки"
          >
            <span className="hub-row-icon">
              <IconInfo size={20} />
            </span>
            <span className="hub-row-text">
              <b>Поступление в 1543</b>
              <small>Правила, сроки, официальные ссылки и демоверсии</small>
            </span>
            <IconArrowRight size={18} />
          </button>
        </div>

        <div className="hub-note">
          <IconList size={16} /> Письменные пробники — 120 минут, физические — 45–60 минут.
          Цифры на экране — ориентир, точную разбалловку уточняй у школы.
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
