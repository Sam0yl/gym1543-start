import { useState } from 'react';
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
    text: '54 задачи-аналога с подсказками, 9 пробников с таймером (математика и физика), 11 устных билетов с записью рассказа. Ошибки попадают в журнал и на повторение.',
  },
  {
    icon: '🧠',
    title: 'Наставник, теория, русский язык',
    text: 'Наставник разбирает задачу по шагам, проверяет доказательства и генерирует новые аналоги. Карточки теории, правила и аудио-диктанты по русскому, недельный отчёт родителю — всё работает офлайн.',
  },
];

export function Onboarding({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];
  const last = index === SLIDES.length - 1;

  return (
    <div className="onboarding-backdrop" role="dialog" aria-modal="true" aria-label="Обучение по приложению">
      <div className="onboarding-card card card-pad">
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
