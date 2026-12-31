import { useEffect, useMemo, useRef, useState } from 'react';
import { AUDIO_DICTATIONS, GAP_TASKS, RUSSIAN_RULES } from '../data/russian';
import type { DictationCheck } from '../lib/dictation';
import { checkDictationText } from '../lib/dictation';
import { isSpeechSynthesisSupported, speak, stopSpeak } from '../lib/speech';
import { Brand } from './Brand';
import { IconArrowLeft, IconArrowRight, IconCheck, IconInfo, IconRefresh, IconX } from './Icons';

type Tab = 'rules' | 'gaps' | 'dictation';

interface RuProgress {
  solved: Record<string, boolean>;
  dictations: Record<string, { accuracy: number; date: number }>;
}

const RU_KEY = 'gym1543-start:russian';

function loadProgress(): RuProgress {
  try {
    const raw = localStorage.getItem(RU_KEY);
    if (!raw) return { solved: {}, dictations: {} };
    const obj = JSON.parse(raw) as Partial<RuProgress>;
    return {
      solved: obj.solved && typeof obj.solved === 'object' ? obj.solved : {},
      dictations: obj.dictations && typeof obj.dictations === 'object' ? obj.dictations : {},
    };
  } catch {
    return { solved: {}, dictations: {} };
  }
}

function saveProgress(p: RuProgress): void {
  try {
    localStorage.setItem(RU_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

function WordDiff({ wrong, right }: { wrong: string; right: string }) {
  let p = 0;
  while (p < wrong.length && p < right.length && wrong[p] === right[p]) p++;
  let s = 0;
  while (
    s < wrong.length - p &&
    s < right.length - p &&
    wrong[wrong.length - 1 - s] === right[right.length - 1 - s]
  ) {
    s++;
  }
  const wPre = wrong.slice(0, p);
  const wMid = wrong.slice(p, wrong.length - s);
  const wPost = wrong.slice(wrong.length - s);
  const rPre = right.slice(0, p);
  const rMid = right.slice(p, right.length - s);
  const rPost = right.slice(right.length - s);
  return (
    <span className="ru-worddiff">
      <span className="ru-wrong">
        {wPre}
        <mark>{wMid}</mark>
        {wPost}
      </span>{' '}
      →{' '}
      <span className="ru-right">
        {rPre}
        <mark>{rMid}</mark>
        {rPost}
      </span>
    </span>
  );
}

export function Russian({ backLabel, onBack }: { backLabel: string; onBack: () => void }) {
  const [tab, setTab] = useState<Tab>('rules');
  const [progress, setProgress] = useState<RuProgress>(() => loadProgress());
  const [gapIndex, setGapIndex] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [gapResult, setGapResult] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [dictId, setDictId] = useState(AUDIO_DICTATIONS[0].id);
  const [dictText, setDictText] = useState('');
  const [dictResult, setDictResult] = useState<DictationCheck | null>(null);
  const [speechMsg, setSpeechMsg] = useState<string | null>(null);
  const [showText, setShowText] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const startedAt = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);

  const gap = GAP_TASKS[gapIndex];
  const optionOrder = useMemo(() => {
    const seed = [...gap.id].reduce((a, ch) => a + ch.charCodeAt(0), 0);
    const shift = seed % gap.options.length;
    return gap.options.map((_, i) => (i + shift) % gap.options.length);
  }, [gap.id, gap.options]);
  const rule = RUSSIAN_RULES.find((r) => r.id === gap.ruleId);
  const solvedCount = Object.values(progress.solved).filter(Boolean).length;
  const dict = AUDIO_DICTATIONS.find((d) => d.id === dictId) ?? AUDIO_DICTATIONS[0];
  const dictDone = progress.dictations[dictId];

  useEffect(
    () => () => {
      const a = audioRef.current;
      if (a) a.pause();
      stopSpeak();
    },
    [],
  );

  useEffect(() => {
    if (tab !== 'dictation' || dictResult) return;
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [tab, dictResult, dictId]);

  function updateProgress(p: RuProgress) {
    setProgress(p);
    saveProgress(p);
  }

  function selectGap(i: number) {
    setGapIndex(i);
    setChoice(null);
    setGapResult('idle');
  }

  function checkGap() {
    if (choice === null) return;
    const ok = choice === gap.correctIndex;
    setGapResult(ok ? 'correct' : 'wrong');
    if (ok) {
      updateProgress({ ...progress, solved: { ...progress.solved, [gap.id]: true } });
    }
  }

  function stopAudio() {
    const a = audioRef.current;
    if (a) {
      a.pause();
      try {
        a.currentTime = 0;
      } catch {
        // ignore
      }
    }
    setAudioPlaying(false);
  }

  function stopEverything() {
    stopAudio();
    stopSpeak();
  }

  function playAudio(rate: number) {
    stopSpeak();
    const a = audioRef.current;
    if (!a) {
      speakDictation();
      return;
    }
    try {
      a.pause();
      a.currentTime = 0;
      a.playbackRate = rate;
      setSpeechMsg(
        rate < 1
          ? 'Читаю встроенную запись медленнее — слушай и записывай.'
          : 'Читаю встроенную запись диктанта. Слушай и записывай в поле ниже.',
      );
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.then(() => setAudioPlaying(true)).catch(() => {
          setAudioPlaying(false);
          setSpeechMsg('Не удалось включить аудио — попробуй «Озвучка браузера».');
        });
      } else {
        setAudioPlaying(true);
      }
    } catch {
      setAudioPlaying(false);
      setSpeechMsg('Не удалось включить аудио — попробуй «Озвучка браузера».');
    }
  }

  function speakDictation() {
    stopAudio();
    if (!isSpeechSynthesisSupported()) {
      setSpeechMsg('Озвучка не поддерживается этим браузером — текст можно показать кнопкой «Показать текст» (для самопроверки).');
      return;
    }
    stopSpeak();
    const ok = speak(dict.text);
    setSpeechMsg(ok ? 'Читаю диктант голосом браузера. Слушай и записывай в поле ниже, затем проверь.' : 'Не удалось запустить озвучку.');
  }

  function checkDictation() {
    stopEverything();
    if (dictText.trim().length === 0) {
      setSpeechMsg('Сначала запиши текст диктанта в поле ниже.');
      return;
    }
    const res = checkDictationText(dict.text, dictText);
    setDictResult(res);
    setSpeechMsg(null);
    updateProgress({
      ...progress,
      dictations: { ...progress.dictations, [dictId]: { accuracy: res.accuracy, date: Date.now() } },
    });
  }

  function resetDictation(id: string) {
    setDictId(id);
    setDictText('');
    setDictResult(null);
    setSpeechMsg(null);
    setShowText(false);
    startedAt.current = Date.now();
    setElapsed(0);
    stopEverything();
  }

  const dictList = useMemo(() => AUDIO_DICTATIONS, []);

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow russian">
        <section className="hero compact">
          <span className="eyebrow">Русский язык · диктант и правила</span>
          <h1 className="display h2">Готовимся к диктанту по-настоящему</h1>
          <p className="lead">
            Правила 7 класса, тренажёр пропусков и аудио-диктанты: встроенная
            запись читает текст вслух даже без интернета, а затем приложение
            проверяет твою запись и показывает пропущенные и лишние слова.
          </p>
        </section>

        <div className="segmented russian-tabs" role="tablist" aria-label="Разделы русского языка">
          {(
            [
              ['rules', `Правила (${RUSSIAN_RULES.length})`],
              ['gaps', `Пропуски (${solvedCount}/${GAP_TASKS.length})`],
              ['dictation', 'Аудио-диктант'],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`seg-btn ${tab === id ? 'active' : ''}`}
              onClick={() => {
                stopEverything();
                setTab(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'rules' && (
          <div className="ru-rules">
            {RUSSIAN_RULES.map((r) => (
              <article className="card card-pad ru-rule" key={r.id}>
                <h2 className="card-title">{r.title}</h2>
                <p>{r.rule}</p>
                <ul className="ru-examples">
                  {r.examples.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
                <p className="ru-trap">
                  <IconInfo size={15} /> <b>Ловушка:</b> {r.trap}
                </p>
              </article>
            ))}
          </div>
        )}

        {tab === 'gaps' && (
          <section className="card card-pad ru-gap">
            <div className="progress-head">
              <span className="progress-title">
                Задание {gapIndex + 1} из {GAP_TASKS.length}
              </span>
              <span className="muted">Решено верно: {solvedCount}</span>
            </div>
            <div className="progress">
              <div className="progress-bar" style={{ width: `${(solvedCount / GAP_TASKS.length) * 100}%` }} />
            </div>
            {rule && <span className="pill pill-soft">{rule.title}</span>}
            <p className="ru-gap-sentence">{gap.sentence}</p>
            <div className="options">
              {optionOrder.map((optIndex, pos) => {
                const opt = gap.options[optIndex];
                return (
                  <button
                    key={optIndex}
                    type="button"
                    className={`option ${choice === optIndex ? 'selected' : ''}`}
                    onClick={() => {
                      setChoice(optIndex);
                      if (gapResult !== 'idle') setGapResult('idle');
                    }}
                    disabled={gapResult === 'correct'}
                  >
                    <span className="option-letter">{['А', 'Б', 'В'][pos] ?? pos + 1}</span>
                    <span className="option-text">{opt.trim()}</span>
                  </button>
                );
              })}
            </div>
            {gapResult === 'correct' && (
              <p className="ru-feedback ok">
                <IconCheck size={16} /> Верно! {gap.explanation}
              </p>
            )}
            {gapResult === 'wrong' && (
              <p className="ru-feedback error">
                <IconX size={16} /> Пока неверно. Вспомни правило и попробуй ещё раз.
              </p>
            )}
            <div className="btn-row">
              {gapResult !== 'correct' ? (
                <button className="btn btn-primary" onClick={checkGap} disabled={choice === null}>
                  Проверить
                </button>
              ) : (
                <button
                  className="btn btn-primary"
                  onClick={() => selectGap((gapIndex + 1) % GAP_TASKS.length)}
                >
                  Следующее задание <IconArrowRight size={17} />
                </button>
              )}
              <button className="btn btn-ghost" onClick={() => selectGap((gapIndex + 1) % GAP_TASKS.length)}>
                Пропустить
              </button>
            </div>
            {gapResult === 'correct' && (
              <p className="field-hint">{gap.explanation}</p>
            )}
          </section>
        )}

        {tab === 'dictation' && (
          <div className="ru-dict">
            <section className="card card-pad">
              <details className="ru-dict-picker">
                <summary>
                  <span>
                    <b>Диктант:</b> {dict.title}
                    {dictDone ? ` · ${dictDone.accuracy}%` : ''}
                  </span>
                  <span className="ru-dict-picker-right">
                    <span className="muted small">{dictList.length} текстов · сменить</span>
                    <span className="data-chevron" aria-hidden="true" />
                  </span>
                </summary>
                <div className="btn-row ru-dict-pick">
                  {dictList.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      className={`btn btn-sm ${d.id === dictId ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => resetDictation(d.id)}
                    >
                      {d.title}
                      {progress.dictations[d.id] ? ` · ${progress.dictations[d.id].accuracy}%` : ''}
                    </button>
                  ))}
                </div>
              </details>
              <p className="field-hint">
                Нажми «Слушать диктант» — включится встроенная запись, которая
                работает офлайн. Слушать можно несколько раз (обычно диктант
                читают 2–3 раза); кнопка «Медленнее» замедляет чтение, а
                «Озвучка браузера» — запасной вариант голосом устройства.
                Проверка сравнивает слова без учёта регистра и знаков
                препинания; за пунктуацию сверяйся с эталоном.
              </p>
              <details className="ru-criteria">
                <summary>Критерии оценивания диктанта (ориентировочно)</summary>
                <ul>
                  <li><b>«5»</b> — без ошибок (допускается одна негрубая);</li>
                  <li><b>«4»</b> — 1–2 орфографические/пунктуационные ошибки;</li>
                  <li><b>«3»</b> — 3–4 ошибки;</li>
                  <li><b>«2»</b> — 5 и более ошибок.</li>
                </ul>
                <p className="field-hint">
                  Точность в процентах — ориентир по словам; пунктуация и
                  исправления проверяются по эталону. Точные критерии уточняйте
                  у учителя русского языка.
                </p>
              </details>
              <div className="btn-row">
                <button className="btn btn-primary" onClick={() => playAudio(1)}>
                  Слушать диктант
                </button>
                <button className="btn btn-secondary" onClick={() => playAudio(0.82)}>
                  Медленнее
                </button>
                <button className="btn btn-secondary" onClick={stopEverything}>
                  Остановить чтение
                </button>
                <button className="btn btn-ghost" onClick={speakDictation}>
                  Озвучка браузера
                </button>
                <button className="btn btn-ghost" onClick={() => setShowText((v) => !v)}>
                  {showText ? 'Скрыть эталон' : 'Показать эталон'}
                </button>
                {dictResult && (
                  <button className="btn btn-ghost" onClick={() => resetDictation(dictId)}>
                    <IconRefresh size={16} /> Заново
                  </button>
                )}
              </div>
              <audio
                ref={audioRef}
                src={`${import.meta.env.BASE_URL}audio/${dict.id}.m4a`}
                preload="none"
                className="visually-hidden"
                onEnded={() => {
                  setAudioPlaying(false);
                  setSpeechMsg('Чтение закончено. Проверь записанный текст.');
                }}
                onError={() => {
                  setAudioPlaying(false);
                  setSpeechMsg('Встроенная запись не загрузилась — попробуй «Озвучка браузера».');
                }}
              />
              {speechMsg && (
                <p className="field-hint">
                  {speechMsg}
                  {audioPlaying ? ' · идёт чтение…' : ''}
                </p>
              )}
              {showText && <p className="ru-dict-ref">{dict.text}</p>}
            </section>

            <section className="card card-pad">
              <label className="field">
                <span className="field-label">
                  Твой текст{' '}
                  {!dictResult && (
                    <span className="muted">
                      · ⏱ {Math.floor(elapsed / 60)}:{(elapsed % 60).toString().padStart(2, '0')}
                    </span>
                  )}
                </span>
                <textarea
                  className="input textarea"
                  rows={7}
                  value={dictText}
                  onChange={(e) => setDictText(e.target.value)}
                  placeholder="Пиши здесь под диктовку…"
                />
              </label>
              <div className="btn-row">
                <button className="btn btn-primary" onClick={checkDictation}>
                  Проверить диктант
                </button>
                {dictDone && (
                  <span className="pill pill-soft">
                    Лучший/последний результат: {dictDone.accuracy}%
                  </span>
                )}
              </div>
              {dictResult && (
                <div className={`ru-dict-result ${dictResult.accuracy >= 90 ? 'ok' : 'partial'}`}>
                  <div className="ru-dict-score">
                    <b>{dictResult.accuracy}%</b>
                    <span>
                      {dictResult.accuracy >= 95
                        ? 'Отлично! Уровень «5»'
                        : dictResult.accuracy >= 90
                          ? 'Хорошо, близко к «5»'
                          : dictResult.accuracy >= 75
                            ? 'Есть над чем поработать (уровень «4»/«3»)'
                            : 'Нужно повторить правила и послушать ещё раз'}
                    </span>
                  </div>
                  {dictResult.spelling.length > 0 && (
                    <div className="ru-dict-spelling">
                      <b>Орфографические ошибки ({dictResult.spelling.length}):</b>
                      <ul>
                        {dictResult.spelling.slice(0, 20).map((sp, i) => (
                          <li key={i}>
                            <WordDiff wrong={sp.got} right={sp.ref} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {dictResult.missed.length > 0 && (
                    <p className="ru-dict-missed">
                      <b>Пропущено слов:</b> {dictResult.missed.slice(0, 25).join(', ')}
                    </p>
                  )}
                  {dictResult.extra.length > 0 && (
                    <p className="ru-dict-extra">
                      <b>Лишние слова:</b> {dictResult.extra.slice(0, 25).join(', ')}
                    </p>
                  )}
                  <details>
                    <summary>Показать эталон для сверки пунктуации</summary>
                    <p className="ru-dict-ref">{dict.text}</p>
                  </details>
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
