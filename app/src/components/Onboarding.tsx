import { useEffect, useRef, useState } from 'react';
import { IconArrowRight, IconCheck, IconX } from './Icons';

const SLIDES = [
  {
    icon: '🎯',
    title: 'Диагностика без оценок',
    text: '17 задач из реальных экзаменов 1543 покажут, какие темы уже сильные, а какие стоит подтянуть. Можно пропустить задачу, сделать перерыв и вернуться позже — ответы сохраняются.',
  },
  {
    icon: '📘',
    title: 'Режим репетитора',
    text: 'Персональный план из модулей: урок с теорией и разобранным примером → практика-аналоги → устный вопрос. Модуль засчитывается, когда всё пройдено.',
  },
  {
    icon: '⏱️',
    title: 'Тренажёр, пробники и устный экзамен',
    text: '85 задач-аналогов с подсказками, 16 пробников с таймером (математика и физика), 20 устных билетов с записью рассказа. Ошибки попадают в журнал и на повторение.',
  },
  {
    icon: '🧠',
    title: 'Наставник, теория, русский язык',
    text: 'Наставник разбирает задачу по шагам, проверяет доказательства и генерирует новые аналоги. Карточки теории, правила и аудио-диктанты по русскому, недельный отчёт родителю — всё работает офлайн.',
  },
];

export function Onboarding({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const cardRef = useRef<HTMLDivElement>(null);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  // Фокус-ловушка в модальном окне: Tab не уходит на фон, Esc закрывает
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const card = cardRef.current;
    const focusables = () =>
      card
        ? Array.from(
            card.querySelectorAll<HTMLElement>(
              'button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            ),
          ).filter((el) => !el.hasAttribute('disabled'))
        : [];
    const first = focusables()[0];
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      if (e.shiftKey && document.activeElement === firstEl) {
        e.preventDefault();
        lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault();
        firstEl.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      prev?.focus?.();
    };
  }, [onClose]);

  return (
    <div className="onboarding-backdrop" role="dialog" aria-modal="true" aria-label="Обучение по приложению">
      <div className="onboarding-card card card-pad" ref={cardRef}>
        <button className="onboarding-close btn btn-ghost btn-sm" onClick={onClose} aria-label="Закрыть обучение">
          <IconX size={18} />
        </button>
        <div className="onboarding-icon" aria-hidden="true">
          {slide.icon}
        </div>
        <span className="eyebrow">
          Шаг {index + 1} из {SLIDES.length}
        </span>
        <h2 className="display h2">{slide.title}</h2>
        <p className="lead">{slide.text}</p>
        <div className="onboarding-dots" aria-hidden="true">
          {SLIDES.map((_, i) => (
            <span key={i} className={i === index ? 'active' : ''} />
          ))}
        </div>
        <div className="btn-row onboarding-actions">
          {index > 0 && (
            <button className="btn btn-ghost" onClick={() => setIndex((i) => i - 1)}>
              Назад
            </button>
          )}
          {last ? (
            <button className="btn btn-primary" onClick={onClose}>
              <IconCheck size={18} /> Понятно, начать
            </button>
          ) : (
            <button className="btn btn-primary" onClick={() => setIndex((i) => i + 1)}>
              Далее <IconArrowRight size={18} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
