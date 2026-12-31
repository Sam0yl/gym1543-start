import { MOCKS } from '../data/mocks';
import type { MockAttempt } from '../data/types';
import { mockLevelLabel, scoreMock } from '../lib/mock';
import { formatDuration } from '../lib/storage';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconInfo,
  IconList,
  IconPen,
  IconTarget,
} from './Icons';

export function Mocks({
  attempts,
  backLabel,
  onBack,
  onStartMock,
  onOpenMock,
}: {
  attempts: Record<string, MockAttempt>;
  backLabel: string;
  onBack: () => void;
  onStartMock: (mockId: string) => void;
  onOpenMock: (mockId: string) => void;
}) {
  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">Пробники · письменный экзамен</span>
          <h1 className="display h2">Проверь себя в формате экзамена</h1>
          <p className="lead">
            Шестнадцать пробников: десять письменных вариантов на 120 минут
            (по 8–9 задач, включая официальные варианты 2019 и 2022 годов и
            демоверсии маткласса и физ-хим) и шесть физических на 45–60 минут,
            включая два пробника с качественными задачами «объясни явление».
            Без подсказок и правильных ответов: таймер идёт до конца, ответы
            сохраняются автоматически, а развёрнутые задачи оцениваются по
            эталону сразу после пробника.
          </p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconList size={16} /> {MOCKS.length} пробников
            </span>
            <span className="meta-chip">
              <IconClock size={16} /> письменные · 120 минут
            </span>
            <span className="meta-chip">
              <IconTarget size={16} /> физика · 45–60 минут
            </span>
            <span className="meta-chip">
              <IconPen size={16} /> разбор после пробника
            </span>
          </div>
        </section>

        <section className="card card-pad mock-criteria">
          <h2 className="card-title">
            <IconInfo size={18} /> Критерии оценивания
          </h2>
          <p className="field-hint">
            В приложении каждая задача пробника весит <b>1 балл</b>: числовой
            ответ и выбор проверяются автоматически, развёрнутая задача — по
            эталону и чек-листу (0 / 0,5 / 1). На реальном экзамене 1543 задачи
            оцениваются в баллах (ориентировочно до 4 баллов за задачу), а
            итоговая шкала зависит от года и класса. Точные критерии и
            разбалловку уточняйте у школы на собрании или у учителя — после
            этого мы сможем перенести их в приложение.
          </p>
          <p className="field-hint">
            Ориентир по готовности: <b>≥ 70%</b> — уверенный уровень,{' '}
            <b>≥ 50%</b> — есть база, ниже — нужно подтягивать темы.
          </p>
        </section>

        <div className="mock-list">
          {MOCKS.map((mock) => {
            const attempt = attempts[mock.id];
            const inProgress =
              attempt && (attempt.phase === 'exam' || attempt.phase === 'selfcheck');
            const done = attempt && attempt.phase === 'done';
            const res = done ? scoreMock(mock, attempt) : null;
            return (
              <article className="card card-pad mock-card" key={mock.id}>
                <div className="mock-card-head">
                  <div>
                    <span className="eyebrow">{mock.year}</span>
                    <h2>{mock.title}</h2>
                  </div>
                  {res && (
                    <div className={`track-score level-${res.level}`}>
                      <span className="track-score-num">
                        {fmt(res.score)}/{res.max}
                      </span>
                      <span className="track-score-label">
                        {mockLevelLabel(res.level)}
                      </span>
                    </div>
                  )}
                </div>
                <p className="mock-desc">{mock.description}</p>
                <div className="mock-meta">
                  <span>
                    <IconList size={15} /> {mock.taskIds.length} задач
                  </span>
                  <span>
                    <IconClock size={15} /> {mock.durationMin} минут
                  </span>
                  {attempt && attempt.phase === 'exam' && (
                    <span className="mock-meta-warn">пробник не завершен</span>
                  )}
                  {attempt && attempt.phase === 'selfcheck' && (
                    <span className="mock-meta-warn">нужно оценить развёрнутые ответы</span>
                  )}
                </div>
                {res && (
                  <div className="mock-last">
                    <IconCheck size={16} /> Лучший результат: {fmt(res.score)} из{' '}
                    {res.max} · время {formatDuration(res.timeSpentSec)} · верно{' '}
                    {res.correct} из {res.max}
                  </div>
                )}
                <div className="btn-row">
                  {!attempt && (
                    <button
                      className="btn btn-primary btn-lg"
                      onClick={() => onStartMock(mock.id)}
                    >
                      Начать пробник <IconArrowRight size={20} />
                    </button>
                  )}
                  {inProgress && (
                    <button
                      className="btn btn-primary btn-lg"
                      onClick={() => onOpenMock(mock.id)}
                    >
                      Продолжить пробник <IconArrowRight size={20} />
                    </button>
                  )}
                  {done && (
                    <>
                      <button
                        className="btn btn-primary btn-lg"
                        onClick={() => onOpenMock(mock.id)}
                      >
                        Открыть результат и разбор
                      </button>
                      <button
                        className="btn btn-secondary btn-lg"
                        onClick={() => onStartMock(mock.id)}
                      >
                        Пересдать
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="note note-info review-note">
          <IconTarget size={20} />
          <div>
            <b>Как оценивается пробник.</b> Каждая задача даёт 1 балл;
            развёрнутый ответ оценивается по эталону и чек-листу: полностью — 1,
            частично — 0,5, не решил — 0. Ориентир: 70% и выше — уверенно, 50–69%
            — есть база, ниже 50% — нужно подтянуть. Все ошибки пробника
            попадают в журнал ошибок, а задачи — в план и тренажёр.
          </div>
        </div>
      </main>
    </div>
  );
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}
