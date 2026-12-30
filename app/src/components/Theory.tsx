import { useMemo, useState } from 'react';
import { BLOCKS, BLOCK_ORDER } from '../data/skills';
import type { BlockId } from '../data/types';
import { THEORY_CARDS } from '../data/theory';
import type { TheoryCard } from '../data/theory';
import { isSpeechSynthesisSupported, speak, stopSpeak } from '../lib/speech';
import { Brand } from './Brand';
import { IconArrowLeft, IconCheck, IconRefresh, IconSpark, IconX } from './Icons';
import { MathText } from './MathText';

const KEY = 'gym1543-start:theory';
const INTERVALS = [1, 3, 7, 14, 30];
const DAY = 24 * 60 * 60 * 1000;

interface TheoryItem {
  intervalIndex: number;
  dueAt: number;
  mastered: boolean;
}

type TheoryProgress = Record<string, TheoryItem>;

function load(): TheoryProgress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const obj = JSON.parse(raw) as TheoryProgress;
    return obj && typeof obj === 'object' ? obj : {};
  } catch {
    return {};
  }
}

function save(p: TheoryProgress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

function isDue(item: TheoryItem | undefined, now: number): boolean {
  return !item || item.dueAt <= now;
}

export function Theory({ backLabel, onBack }: { backLabel: string; onBack: () => void }) {
  const [progress, setProgress] = useState<TheoryProgress>(() => load());
  const [block, setBlock] = useState<BlockId | 'all'>('all');
  const [onlyDue, setOnlyDue] = useState(true);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const now = Date.now();

  const cards = useMemo(() => {
    const list = THEORY_CARDS.filter(
      (c) => (block === 'all' || c.block === block) && (!onlyDue || isDue(progress[c.id], now)),
    );
    return list;
  }, [block, onlyDue, progress, now]);

  const current: TheoryCard | undefined = cards[index % Math.max(1, cards.length)];
  const dueTotal = THEORY_CARDS.filter((c) => isDue(progress[c.id], now)).length;
  const masteredTotal = Object.values(progress).filter((p) => p.mastered).length;

  function rate(known: boolean) {
    if (!current) return;
    const prev = progress[current.id];
    let intervalIndex = 0;
    let mastered = false;
    if (known) {
      intervalIndex = prev ? Math.min(prev.intervalIndex + 1, INTERVALS.length - 1) : 0;
      mastered = Boolean(prev && prev.intervalIndex >= INTERVALS.length - 1);
      if (prev && prev.intervalIndex >= INTERVALS.length - 1) intervalIndex = INTERVALS.length - 1;
    }
    const next: TheoryProgress = {
      ...progress,
      [current.id]: {
        intervalIndex,
        dueAt: now + INTERVALS[intervalIndex] * DAY,
        mastered,
      },
    };
    setProgress(next);
    save(next);
    setRevealed(false);
    setIndex((i) => (cards.length <= 1 ? 0 : (i + 1) % cards.length));
  }

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow theory">
        <section className="hero compact">
          <span className="eyebrow">Устная теория · карточки с интервалами</span>
          <h1 className="display h2">Определения, теоремы и формулы</h1>
          <p className="lead">
            {THEORY_CARDS.length} карточек по математике и физике. Отвечай вслух,
            затем открывай ответ и честно отмечай: «знаю» — карточка вернётся
            через 1, 3, 7, 14 или 30 дней, «не знаю» — завтра.
          </p>
          <div className="meta-row">
            <span className="meta-chip">
              <IconSpark size={16} /> пора повторить: {dueTotal}
            </span>
            <span className="meta-chip">
              <IconCheck size={16} /> усвоено: {masteredTotal} из {THEORY_CARDS.length}
            </span>
          </div>
        </section>

        <section className="card card-pad theory-filters">
          <div className="segmented" role="group" aria-label="Раздел теории">
            {(['all', ...BLOCK_ORDER] as (BlockId | 'all')[]).map((b) => (
              <button
                key={b}
                type="button"
                className={`seg-btn ${block === b ? 'active' : ''}`}
                onClick={() => {
                  setBlock(b);
                  setIndex(0);
                  setRevealed(false);
                }}
              >
                {b === 'all' ? 'Все' : BLOCKS[b].short}
              </button>
            ))}
          </div>
          <label className="theory-only-due">
            <input
              type="checkbox"
              checked={onlyDue}
              onChange={(e) => {
                setOnlyDue(e.target.checked);
                setIndex(0);
                setRevealed(false);
              }}
            />{' '}
            Только карточки, которые пора повторить
          </label>
        </section>

        {current ? (
          <section className="card card-pad theory-card">
            <div className="theory-card-head">
              <span className="pill pill-soft">{BLOCKS[current.block].short}</span>
              <span className="muted">
                {cards.length > 0 ? (index % cards.length) + 1 : 1} из {cards.length}
              </span>
            </div>
            <h2 className="theory-question">
              <MathText text={current.question} />
            </h2>
            {isSpeechSynthesisSupported() && (
              <div className="btn-row">
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => speak(current.question)}
                >
                  Озвучить вопрос
                </button>
              </div>
            )}
            {!revealed ? (
              <div className="btn-row">
                <button className="btn btn-primary" onClick={() => setRevealed(true)}>
                  Показать ответ
                </button>
              </div>
            ) : (
              <>
                <div className="theory-answer">
                  <MathText text={current.answer} />
                </div>
                <div className="btn-row theory-rate">
                  <button className="btn btn-secondary" onClick={() => rate(false)}>
                    <IconX size={17} /> Не знаю — повторить завтра
                  </button>
                  <button className="btn btn-primary" onClick={() => rate(true)}>
                    <IconCheck size={17} /> Знаю — дальше
                  </button>
                </div>
              </>
            )}
          </section>
        ) : (
          <section className="card card-pad theory-empty">
            <h2 className="card-title">На сегодня всё повторено!</h2>
            <p className="field-hint">
              Карточки вернутся по расписанию интервалов. Можно снять галочку
              «Только карточки, которые пора повторить» и потренироваться
              дополнительно.
            </p>
            <div className="btn-row">
              <button
                className="btn btn-primary"
                onClick={() => {
                  stopSpeak();
                  setOnlyDue(false);
                  setIndex(0);
                }}
              >
                <IconRefresh size={16} /> Показать все карточки
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
