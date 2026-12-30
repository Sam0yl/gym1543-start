import type { TaskStatus } from '../lib/score';
import { IconCheck, IconMinus, IconX } from './Icons';

export function DifficultyDots({ n }: { n: 1 | 2 | 3 }) {
  return (
    <span
      className="difficulty"
      title={`Уровень сложности: ${n} из 3`}
      aria-label={`Уровень сложности: ${n} из 3`}
    >
      {[1, 2, 3].map((i) => (
        <span key={i} className={`dot ${i <= n ? 'on' : ''}`} />
      ))}
    </span>
  );
}

export const STATUS_LABEL: Record<TaskStatus, string> = {
  correct: 'Верно',
  partial: 'Частично',
  wrong: 'Ошибка',
  skipped: 'Пропущено',
};

export function StatusBadge({ status }: { status: TaskStatus }) {
  const icon =
    status === 'correct' ? (
      <IconCheck size={15} />
    ) : status === 'partial' ? (
      <IconMinus size={15} />
    ) : (
      <IconX size={15} />
    );
  return (
    <span className={`status-badge status-${status}`}>
      {icon}
      {STATUS_LABEL[status]}
    </span>
  );
}
