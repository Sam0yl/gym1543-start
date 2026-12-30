import { BLOCKS, BLOCK_ORDER } from '../data/skills';
import {
  masteryStatusLabel,
  type MasteryStatus,
  type MasterySummary,
} from '../lib/mastery';
import { formatReviewDue } from '../lib/review';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconTarget,
} from './Icons';

function statusClass(status: MasteryStatus): string {
  if (status === 'mastered') return 'diag-maint';
  if (status === 'partial') return 'diag-partial';
  if (status === 'gap') return 'diag-gap';
  return 'diag-none';
}

function barClass(status: MasteryStatus): string {
  if (status === 'mastered') return 'level-high';
  if (status === 'partial') return 'level-medium';
  if (status === 'gap') return 'level-low';
  return 'level-none';
}

export function MasteryMap({
  summary,
  now,
  backLabel,
  onBack,
  onOpenSkill,
  onOpenToday,
}: {
  summary: MasterySummary;
  now: number;
  backLabel: string;
  onBack: () => void;
  onOpenSkill: (skillId: string) => void;
  onOpenToday: () => void;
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
          <span className="eyebrow">Карта мастерства · 23 навыка</span>
          <h1 className="display h2">Видно, что уже освоено, а что — нет</h1>
          <p className="lead">
            Мастерство навыка — от 0 до 100%. Оно растёт, когда ты решаешь
            задачи сам(а): диагностика даёт стартовый срез (вес 0,6), каждый
            решённый аналог — 1,0 без подсказок, 0,85 с одной подсказкой, 0,7 с
            двумя и более. Пройденные интервалы повторения закрепляют результат,
            а без практики дольше двух недель мастерство мягко снижается.
          </p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconCheck size={16} /> освоено: {summary.masteredCount} из{' '}
              {summary.skills.length}
            </span>
            <span className="meta-chip">
              <IconTarget size={16} /> среднее: {summary.average}%
            </span>
          </div>
        </section>

        <section className="card card-pad mastery-summary-card">
          <div className="mastery-big">
            <div className="mastery-big-num">{summary.average}%</div>
            <div className="mastery-big-label">среднее мастерство по всем навыкам</div>
            <div className="bar mastery-big-bar">
              <div
                className={`bar-fill ${
                  summary.average >= 80
                    ? 'level-high'
                    : summary.average >= 50
                      ? 'level-medium'
                      : 'level-low'
                }`}
                style={{ width: `${summary.average}%` }}
              />
            </div>
          </div>
          <div className="mastery-counters">
            <div className="mastery-counter">
              <b>{summary.masteredCount}</b>
              <span>освоено · 80%+</span>
            </div>
            <div className="mastery-counter">
              <b>{summary.partialCount}</b>
              <span>закрепляется · 50–79%</span>
            </div>
            <div className="mastery-counter">
              <b>{summary.gapCount}</b>
              <span>пробелы · меньше 50%</span>
            </div>
            <div className="mastery-counter">
              <b>{summary.notStartedCount}</b>
              <span>не начато</span>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">По блокам</span>
              <h2 className="section-title">Где ты сейчас</h2>
            </div>
            <p className="section-sub">
              Среднее по всем навыкам блока; не начатые навыки считаются за 0%.
            </p>
          </div>
          <div className="card card-pad">
            <div className="blocks-list">
              {summary.byBlock.map((b) => (
                <div className="block-row" key={b.block}>
                  <div className="block-row-head">
                    <span className="block-row-title">{b.title}</span>
                    <span className="block-row-score">
                      {b.mastery}% · освоено {b.mastered}/{b.total}
                    </span>
                  </div>
                  <div className="bar">
                    <div
                      className={`bar-fill ${
                        b.mastery >= 80
                          ? 'level-high'
                          : b.mastery >= 50
                            ? 'level-medium'
                            : 'level-low'
                      }`}
                      style={{ width: `${Math.max(2, b.mastery)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {BLOCK_ORDER.map((block) => {
          const list = summary.skills.filter((s) => s.block === block);
          if (list.length === 0) return null;
          return (
            <section className="section mastery-block" key={block}>
              <div className="section-head">
                <div>
                  <span className="eyebrow">{BLOCKS[block].short}</span>
                  <h2 className="section-title">{BLOCKS[block].title}</h2>
                </div>
                <p className="section-sub">
                  {list.filter((s) => s.status === 'mastered').length} из{' '}
                  {list.length} навыков освоено
                </p>
              </div>
              <div className="card mastery-skill-list">
                {list.map((s) => (
                  <div className="mastery-skill" key={s.skillId}>
                    <div className="mastery-skill-head">
                      <div className="mastery-skill-title">
                        <b>{s.title}</b>
                        <span className={`diag-label ${statusClass(s.status)}`}>
                          {masteryStatusLabel(s.status)}
                        </span>
                      </div>
                      <div className="mastery-skill-score">
                        <span>{s.mastery}%</span>
                        {s.practice.total > 0 && (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => onOpenSkill(s.skillId)}
                          >
                            Тренировать <IconArrowRight size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="bar">
                      <div
                        className={`bar-fill ${barClass(s.status)}`}
                        style={{ width: `${Math.max(2, s.mastery)}%` }}
                      />
                    </div>
                    <div className="mastery-skill-meta">
                      {s.diagnostic && (
                        <span>
                          Диагностика {fmt(s.diagnostic.score)}/{s.diagnostic.max}
                        </span>
                      )}
                      <span>
                        Практика {s.practice.solved}/{s.practice.total}
                      </span>
                      <span className={s.lessonsDone ? 'ok' : ''}>
                        {s.lessonsDone && <IconCheck size={13} />} Урок{' '}
                        {s.lessonsDone ? 'изучен' : '—'}
                      </span>
                      <span className={s.oralDone ? 'ok' : ''}>
                        {s.oralDone && <IconCheck size={13} />} Устно{' '}
                        {s.oralDone ? 'рассказано' : '—'}
                      </span>
                      {s.nextReviewAt && (
                        <span>
                          Повторение: {formatReviewDue(s.nextReviewAt, now)}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        <div className="results-actions">
          <button className="btn btn-primary btn-lg" onClick={onOpenToday}>
            К плану на сегодня <IconArrowRight size={20} />
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onBack}>
            <IconArrowLeft size={18} /> {backLabel}
          </button>
        </div>
      </main>
    </div>
  );
}

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}
