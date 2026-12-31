import type { ReactNode } from 'react';
import { Brand } from './Brand';
import { IconBook, IconCheck, IconClock, IconList, IconTarget } from './Icons';

export type TabId = 'today' | 'learn' | 'exam' | 'progress' | 'more';

const TABS: { id: TabId; label: string; icon: ReactNode }[] = [
  { id: 'today', label: 'Сегодня', icon: <IconCheck size={20} /> },
  { id: 'learn', label: 'Учиться', icon: <IconBook size={20} /> },
  { id: 'exam', label: 'Экзамен', icon: <IconClock size={20} /> },
  { id: 'progress', label: 'Прогресс', icon: <IconTarget size={20} /> },
  { id: 'more', label: 'Ещё', icon: <IconList size={20} /> },
];

/** Нижняя навигация приложения (на широком экране — компактная панель по центру). */
export function TabBar({
  active,
  onNavigate,
}: {
  active: TabId;
  onNavigate: (tab: TabId) => void;
}) {
  return (
    <nav className="tabbar" aria-label="Основная навигация">
      {TABS.map((t) => (
        <button
          key={t.id}
          type="button"
          className={`tab ${active === t.id ? 'active' : ''}`}
          aria-current={active === t.id ? 'page' : undefined}
          onClick={() => onNavigate(t.id)}
        >
          <span className="tab-icon" aria-hidden="true">
            {t.icon}
          </span>
          <span className="tab-label">{t.label}</span>
        </button>
      ))}
    </nav>
  );
}

/** Компактная шапка хабов: бренд и одна-две второстепенные кнопки. */
export function HubHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="topbar hub-topbar">
      <Brand small />
      {children ? <div className="topbar-actions">{children}</div> : null}
    </header>
  );
}
