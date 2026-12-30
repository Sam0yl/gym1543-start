import { formatDuration } from '../lib/storage';
import { Brand } from './Brand';
import { IconArrowRight, IconCheck, IconClock } from './Icons';

export function BreakScreen({
  mathCount,
  physicsCount,
  timeSpentSec,
  onContinue,
  onExit,
}: {
  mathCount: number;
  physicsCount: number;
  timeSpentSec: number;
  onContinue: () => void;
  onExit: () => void;
}) {
  return (
    <div className="screen break-screen">
      <header className="topbar">
        <Brand />
      </header>
      <main className="container break-container">
        <section className="card card-pad break-card">
          <div className="big-check" aria-hidden="true">
            <IconCheck size={34} />
          </div>
          <span className="eyebrow">Половина пути</span>
          <h1 className="display h2">Математическая часть пройдена</h1>
          <p className="lead center">
            Позади {mathCount} задач по математике — это самая большая часть
            диагностики. Осталось {physicsCount} задачи по физике, примерно 15–20
            минут.
          </p>

          <div className="break-route">
            <div className="break-route-item done">
              <span className="break-dot">
                <IconCheck size={16} />
              </span>
              <div>
                <b>Математика · {mathCount} задач</b>
                <span>вычисления, текстовые, геометрия, логика</span>
              </div>
              <span className="muted small">
                <IconClock size={14} /> {formatDuration(timeSpentSec)}
              </span>
            </div>
            <div className="break-route-item">
              <span className="break-dot next">→</span>
              <div>
                <b>Физика · {physicsCount} задачи</b>
                <span>молекулы, скорость, давление, Архимед</span>
              </div>
              <span className="muted small">≈ 20 мин</span>
            </div>
          </div>

          <div className="btn-row center-row">
            <button className="btn btn-primary btn-lg" onClick={onContinue}>
              Продолжить с физики <IconArrowRight size={20} />
            </button>
            <button className="btn btn-secondary btn-lg" onClick={onExit}>
              Сохранить и выйти
            </button>
          </div>
          <p className="micro center">
            Устал? Сделай перерыв или вернись позже — ответы уже сохранены на
            этом устройстве.
          </p>
        </section>
      </main>
    </div>
  );
}
