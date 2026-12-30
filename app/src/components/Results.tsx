import { countAnalogsBySkill } from '../data/analogs';
import type { AppState } from '../data/types';
import type { DiagnosticResult, SkillResult, TrackResult } from '../lib/score';
import { levelLabel } from '../lib/score';
import { formatDate, formatDuration } from '../lib/storage';
import { Brand } from './Brand';
import {
  IconArrowRight,
  IconBook,
  IconClock,
  IconFlag,
  IconHome,
  IconSpark,
  IconTarget,
} from './Icons';

function fmt(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1).replace('.', ',');
}

function Ring({ pct, level }: { pct: number; level: 'high' | 'medium' | 'low' }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const off = c * (1 - Math.max(0, Math.min(100, pct)) / 100);
  return (
    <svg className="ring" viewBox="0 0 120 120" role="img" aria-label={`${Math.round(pct)} процентов`}>
      <circle className="ring-track" cx="60" cy="60" r={r} />
      <circle
        className={`ring-fill level-${level}`}
        cx="60"
        cy="60"
        r={r}
        strokeDasharray={c}
        strokeDashoffset={off}
        transform="rotate(-90 60 60)"
      />
    </svg>
  );
}

function FocusList({ items }: { items: SkillResult[] }) {
  if (items.length === 0) {
    return (
      <p className="track-empty">
        <IconSpark size={16} /> Явных пробелов нет — закрепляй результат
        пробниками и устной защитой.
      </p>
    );
  }
  return (
    <ol className="focus-list">
      {items.map((s) => (
        <li key={s.id}>
          <span className={`focus-dot skill-${s.status}`} />
          <div>
            <b>{s.title}</b>
            <span>
              Урок «{s.lesson.title}» · {s.lesson.what}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

function TrackCard({
  track,
  flag,
}: {
  track: TrackResult;
  flag?: string;
}) {
  return (
    <article className={`track-card level-${track.level} ${flag ? 'active' : ''}`}>
      <div className="track-head">
        <div>
          <span className="eyebrow">Вертикаль</span>
          <h3>{track.title}</h3>
        </div>
        <div className={`track-score level-${track.level}`}>
          <span className="track-score-num">{track.score}%</span>
          <span className="track-score-label">{levelLabel(track.level)}</span>
        </div>
      </div>
      <p className="track-verdict">{track.verdict}</p>
      <div className="track-focus">
        <h4>Что подтянуть в первую очередь</h4>
        <FocusList items={track.focus} />
        <p className="track-note">{track.focusNote}</p>
      </div>
      {flag && (
        <span className="track-flag">
          <IconFlag size={14} /> {flag}
        </span>
      )}
    </article>
  );
}

export function Results({
  state,
  result,
  onReview,
  onPlan,
  onHome,
  onPractice,
  onPracticeSkill,
  onTutor,
  onMocks,
}: {
  state: AppState;
  result: DiagnosticResult;
  onReview: () => void;
  onPlan: () => void;
  onHome: () => void;
  onPractice: () => void;
  onPracticeSkill: (skillId: string) => void;
  onTutor: () => void;
  onMocks: () => void;
}) {
  const name = state.profile.name.trim();
  const diag = state.diagnostic;
  const overallLevel = result.pct >= 75 ? 'high' : result.pct >= 50 ? 'medium' : 'low';

  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
        <button className="btn btn-ghost btn-sm" onClick={onHome}>
          <IconHome size={17} /> На главную
        </button>
      </header>

      <main className="container">
        <section className="hero compact">
          <span className="eyebrow">
            Диагностика завершена · {formatDate(diag.finishedAt)}
          </span>
          <h1 className="display h2">
            {name ? `${name}, вот твой старт` : 'Твой старт: результаты диагностики'}
          </h1>
          <p className="lead">
            {fmt(result.totalScore)} из {result.totalMax} баллов. Это не оценка —
            карта навыков: что уже получается, что подтянуть и с чего начать для
            математического и физико-химического классов.
          </p>
        </section>

        <section className="results-top">
          <div className="card card-pad summary-card">
            <div className="ring-wrap">
              <Ring pct={result.pct} level={overallLevel} />
              <div className="ring-center">
                <div className="ring-num">{Math.round(result.pct)}%</div>
                <div className="ring-sub">
                  {fmt(result.totalScore)} / {result.totalMax}
                </div>
              </div>
            </div>
            <div className="summary-stats">
              <div className="summary-stat">
                <IconClock size={17} />
                <div>
                  <b>{formatDuration(result.timeSpentSec)}</b>
                  <span>время в деле</span>
                </div>
              </div>
              <div className="summary-stat">
                <IconTarget size={17} />
                <div>
                  <b>
                    {result.counts.correct} из {result.totalMax}
                  </b>
                  <span>задач решено верно</span>
                </div>
              </div>
              <div className="summary-stat">
                <IconBook size={17} />
                <div>
                  <b>
                    {result.counts.errors === 0
                      ? 'Без ошибок'
                      : `${result.counts.errors} ${plural(result.counts.errors, 'задача', 'задачи', 'задач')} для роста`}
                  </b>
                  <span>
                    ошибки, частичные и пропуски
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="card card-pad blocks-card">
            <h3 className="card-title">По блокам</h3>
            <div className="blocks-list">
              {result.blocks.map((b) => (
                <div className="block-row" key={b.id}>
                  <div className="block-row-head">
                    <span className="block-row-title">{b.title}</span>
                    <span className="block-row-score">
                      {fmt(b.score)}/{b.max}
                    </span>
                  </div>
                  <div className="bar">
                    <div
                      className={`bar-fill level-${b.level}`}
                      style={{ width: `${b.pct}%` }}
                    />
                  </div>
                  <div className="block-row-foot">
                    <span className={`level-text level-${b.level}`}>
                      {levelLabel(b.level)}
                    </span>
                    <span className="muted">{Math.round(b.pct)}%</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="legend">
              <span className="legend-dot level-high" /> 75%+ — уверенно
              <span className="legend-dot level-medium" /> 50–74% — есть база
              <span className="legend-dot level-low" /> &lt;50% — подтянуть
            </p>
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Обе вертикали</span>
              <h2 className="section-title">Математический и физико-химический</h2>
            </div>
            <p className="section-sub">
              Готовность оценена по разным предметам: в матклассе важны
              письменная и устная математика, в физ-химе — физика письменно и
              устно.
            </p>
          </div>
          <div className="tracks-grid">
            <TrackCard
              track={result.tracks.math}
              flag={
                state.profile.track === 'both'
                  ? 'обе вертикали в фокусе'
                  : state.profile.track === 'math'
                    ? 'выбранный трек'
                    : undefined
              }
            />
            <TrackCard
              track={result.tracks.physchem}
              flag={
                state.profile.track === 'both'
                  ? 'обе вертикали в фокусе'
                  : state.profile.track === 'physchem'
                    ? 'выбранный трек'
                    : undefined
              }
            />
          </div>
        </section>

        <section className="section">
          <div className="section-head">
            <div>
              <span className="eyebrow">Первый маршрут</span>
              <h2 className="section-title">С чего начать занятия</h2>
            </div>
            <p className="section-sub">
              Порядок подсказан результатами: сначала — самые «дорогие» пробелы,
              по одному уроку за раз.
            </p>
          </div>

          {result.topLessons.length > 0 ? (
            <ol className="route-list">
              {result.topLessons.map((s, i) => (
                <li className="route-item" key={s.id}>
                  <span className="route-num">{i + 1}</span>
                  <div className="route-body">
                    <div className="route-title">{s.lesson.title}</div>
                    <div className="route-skill">
                      {s.title} · {s.lesson.what}
                    </div>
                    <div className="route-meta">
                      {s.taskSources.map((src) => (
                        <span className="pill pill-soft" key={src}>
                          {src}
                        </span>
                      ))}
                      {s.status === 'gap' && (
                        <span className="route-tag">сейчас — пробел</span>
                      )}
                      {s.status === 'partial' && (
                        <span className="route-tag route-tag-partial">
                          есть база, нужна практика
                        </span>
                      )}
                    </div>
                    {countAnalogsBySkill(s.id) > 0 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm route-practice"
                        onClick={() => onPracticeSkill(s.id)}
                      >
                        <IconTarget size={16} /> Похожие задачи:{' '}
                        {countAnalogsBySkill(s.id)}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <div className="note note-success">
              <IconSpark size={20} />
              <div>
                <b>Отличный результат — явных пробелов нет.</b> Дальше —
                пробники прошлых лет с таймером, разбор ошибок и устная защита.
                План на две недели уже готов.
              </div>
            </div>
          )}
        </section>

        <div className="results-actions">
          <button className="btn btn-primary btn-lg" onClick={onTutor}>
            Открыть план обучения <IconArrowRight size={20} />
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onReview}>
            Разобрать все задачи
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onPractice}>
            Тренажёр: похожие задачи
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onMocks}>
            Пробник с таймером
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onPlan}>
            План на 2 недели
          </button>
          <button className="btn btn-ghost btn-lg" onClick={onHome}>
            На главную
          </button>
        </div>

        <p className="micro center results-foot">
          Разбор открывает каждую задачу: твой ответ, верный ответ, главную идею и
          шаги решения с ловушками. Оценки развёрнутых ответов можно изменить —
          баллы пересчитаются автоматически.
        </p>
      </main>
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
