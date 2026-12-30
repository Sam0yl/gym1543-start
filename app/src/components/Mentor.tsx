import { useEffect, useMemo, useRef, useState } from 'react';
import { ANALOG_TASKS } from '../data/analogs';
import { SKILLS } from '../data/skills';
import { TASKS } from '../data/tasks';
import type { AppState, Task } from '../data/types';
import { loadDraft, saveDraft } from '../lib/drafts';
import type { GenLevel } from '../lib/generator';
import { GENERATED_SKILLS, GENERATED_SKILL_LABELS, generateTask } from '../lib/generator';
import { activeJournalEntries } from '../lib/journal';
import { computeMastery } from '../lib/mastery';
import type { ChatMessage, MentorConfig, ProofCheck } from '../lib/mentor';
import {
  AI_DAILY_LIMIT,
  analyzeProof,
  askAi,
  askAiStream,
  buildSystemPrompt,
  canUseAi,
  isAiConfigured,
  loadAiChat,
  loadAiUsage,
  loadMentorConfig,
  mentorOpening,
  recordAiUse,
  saveAiChat,
  saveMentorConfig,
  solutionStepText,
  stepQuestion,
} from '../lib/mentor';
import { checkNumeric, parseNumeric } from '../lib/numeric';
import { compressImage } from '../lib/photos';
import {
  isDictationSupported,
  isSpeechSynthesisSupported,
  speak,
  startDictation,
  stopSpeak,
} from '../lib/speech';
import { findAnyTask } from '../lib/tutor';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCamera,
  IconCheck,
  IconInfo,
  IconRefresh,
  IconSpark,
  IconX,
} from './Icons';
import { MathText } from './MathText';

type Tab = 'local' | 'proof' | 'ai' | 'generator';
type Bubble = { from: 'mentor' | 'user'; text: string };

const LETTERS = ['А', 'Б', 'В', 'Г', 'Д'];

export function Mentor({
  state,
  backLabel,
  onBack,
  onOpenSettings,
  initialTaskId = null,
}: {
  state: AppState;
  backLabel: string;
  onBack: () => void;
  onOpenSettings: () => void;
  initialTaskId?: string | null;
}) {
  const mastery = useMemo(() => computeMastery(state), [state]);
  const activeEntries = useMemo(
    () => activeJournalEntries(state.journal.entries),
    [state.journal.entries],
  );

  const defaultTask = useMemo<Task>(() => {
    if (initialTaskId) {
      const preset = findAnyTask(initialTaskId);
      if (preset) return preset;
    }
    for (const e of activeEntries) {
      const t = findAnyTask(e.taskId);
      if (t) return t;
    }
    const weakest = [...mastery.skills].sort((a, b) => a.mastery - b.mastery)[0];
    const analog = weakest ? ANALOG_TASKS.find((t) => t.skill === weakest.skillId) : undefined;
    return analog ?? ANALOG_TASKS[0];
  }, [initialTaskId, activeEntries, mastery]);

  const defaultSkill = useMemo(() => {
    const weakest = [...mastery.skills]
      .sort((a, b) => a.mastery - b.mastery)
      .find((s) => (GENERATED_SKILLS as readonly string[]).includes(s.skillId));
    return weakest?.skillId ?? 'B1';
  }, [mastery]);

  const [taskId, setTaskId] = useState(defaultTask.id);
  const task = useMemo(() => findAnyTask(taskId) ?? defaultTask, [taskId, defaultTask]);
  const [tab, setTab] = useState<Tab>('local');

  // ── Локальный сократический разбор ──
  const [bubbles, setBubbles] = useState<Bubble[]>([{ from: 'mentor', text: mentorOpening(defaultTask) }]);
  const [hintsShown, setHintsShown] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [raw, setRaw] = useState('');
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState<'idle' | 'correct' | 'wrong' | 'revealed'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [showSolution, setShowSolution] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // ── Проверка доказательства ──
  const [proof, setProof] = useState(() => loadDraft(`proof:${defaultTask.id}`));
  const [proofCheck, setProofCheck] = useState<ProofCheck | null>(null);
  const [proofSolution, setProofSolution] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [dictating, setDictating] = useState(false);
  const [speechMsg, setSpeechMsg] = useState<string | null>(null);
  const stopDictationRef = useRef<(() => void) | null>(null);

  // ── AI-диалог ──
  const [cfg, setCfg] = useState<MentorConfig>(() => loadMentorConfig());
  const [cfgDraft, setCfgDraft] = useState<MentorConfig>(cfg);
  const [aiMessages, setAiMessages] = useState<ChatMessage[]>(() => loadAiChat(defaultTask.id));
  const [aiInput, setAiInput] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiPhoto, setAiPhoto] = useState<string | null>(null);
  const [aiPhotoError, setAiPhotoError] = useState<string | null>(null);
  const [aiUsage, setAiUsage] = useState(() => loadAiUsage());
  const [cfgSaved, setCfgSaved] = useState(false);
  const aiFileRef = useRef<HTMLInputElement>(null);

  // ── Генератор ──
  const [genSkill, setGenSkill] = useState(defaultSkill);
  const [genLevel, setGenLevel] = useState<GenLevel>(2);
  const [genTask, setGenTask] = useState<Task | null>(null);
  const [genRaw, setGenRaw] = useState('');
  const [genChoice, setGenChoice] = useState<number | null>(null);
  const [genResult, setGenResult] = useState<'idle' | 'correct' | 'wrong' | 'revealed'>('idle');
  const [genHints, setGenHints] = useState(0);
  const [genSolution, setGenSolution] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const hints = task.hints ?? [];

  function selectTask(id: string) {
    const next = findAnyTask(id);
    if (!next) return;
    stopSpeak();
    setTaskId(id);
    setBubbles([{ from: 'mentor', text: mentorOpening(next) }]);
    setHintsShown(0);
    setStepIndex(0);
    setRaw('');
    setChoice(null);
    setResult('idle');
    setError(null);
    setShowSolution(false);
    setProof(loadDraft(`proof:${next.id}`));
    setProofCheck(null);
    setProofSolution(false);
    setPhoto(null);
    setPhotoError(null);
    setSpeechMsg(null);
    setAiMessages(loadAiChat(next.id));
    setAiInput('');
    setAiError(null);
    setAiPhoto(null);
    setAiPhotoError(null);
  }

  useEffect(() => {
    return () => {
      stopSpeak();
      stopDictationRef.current?.();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ block: 'nearest' });
  }, [bubbles.length, aiMessages.length]);

  // Черновик доказательства переживает перезагрузку
  useEffect(() => {
    saveDraft(`proof:${task.id}`, proof);
  }, [task.id, proof]);

  // История AI-диалога по задаче сохраняется между сессиями
  useEffect(() => {
    if (aiMessages.length > 0) saveAiChat(task.id, aiMessages);
  }, [task.id, aiMessages]);

  function pushBubble(b: Bubble) {
    setBubbles((prev) => [...prev, b]);
  }

  function handleHint() {
    if (hintsShown < hints.length) {
      pushBubble({ from: 'mentor', text: `Подсказка ${hintsShown + 1}: ${hints[hintsShown]}` });
      setHintsShown((n) => n + 1);
      return;
    }
    if (stepIndex < task.solution.length) {
      pushBubble({ from: 'mentor', text: stepQuestion(task, stepIndex) });
      return;
    }
    pushBubble({
      from: 'mentor',
      text: `Подсказки закончились. Главная идея: ${task.takeaway}`,
    });
  }

  function handleNextStep() {
    if (stepIndex >= task.solution.length) {
      pushBubble({ from: 'mentor', text: 'Все шаги уже показаны. Попробуй рассказать решение вслух своими словами.' });
      return;
    }
    pushBubble({ from: 'mentor', text: solutionStepText(task, stepIndex) });
    setStepIndex((i) => i + 1);
  }

  function handleCheck() {
    if (task.kind === 'numeric') {
      const v = raw.trim();
      if (!v) {
        setError('Введи ответ — или попроси подсказку.');
        return;
      }
      if (parseNumeric(v) === null) {
        setError('Не могу разобрать число. Введи, например, 2,5 или 5/2.');
        return;
      }
      const ok =
        task.numeric !== undefined &&
        checkNumeric(v, task.numeric.value, task.numeric.tolerance);
      setError(null);
      pushBubble({ from: 'user', text: `Мой ответ: ${v}` });
      if (ok) {
        setResult('correct');
        pushBubble({
          from: 'mentor',
          text: `Верно! ${task.takeaway} Теперь объясни решение вслух — и задача закрепится.`,
        });
      } else {
        setResult('wrong');
        pushBubble({
          from: 'mentor',
          text: `Пока не сходится. Не спеши: проверь вычисления и условие. ${
            hints[hintsShown - 1] ?? hints[0] ?? task.takeaway
          }`,
        });
      }
      return;
    }
    if (task.kind === 'choice') {
      if (choice === null) {
        setError('Выбери один из вариантов.');
        return;
      }
      const ok = choice === task.correctIndex;
      setError(null);
      pushBubble({ from: 'user', text: `Мой выбор: ${LETTERS[choice] ?? choice + 1}` });
      if (ok) {
        setResult('correct');
        pushBubble({ from: 'mentor', text: `Верно! ${task.takeaway}` });
      } else {
        setResult('wrong');
        pushBubble({
          from: 'mentor',
          text: `Не совсем. Перечитай условие и подумай, какой вариант противоречит правилу. ${task.takeaway}`,
        });
      }
      return;
    }
    setError('Это развёрнутая задача: запиши решение в текстовом поле ниже и нажми «Проверить рассуждение».');
  }

  function handleReveal() {
    setShowSolution(true);
    if (result !== 'correct') setResult('revealed');
    pushBubble({ from: 'mentor', text: `Полный разбор перед тобой. Главная идея: ${task.takeaway}` });
  }

  function handleLocalProofCheck() {
    if (task.kind === 'open') {
      const res = analyzeProof(task, proof);
      setProofCheck(res);
      return;
    }
    setError('Проверка рассуждения доступна во вкладке «Проверка доказательства».');
  }

  // ── Проверка доказательства ──
  function runProofCheck() {
    setProofCheck(analyzeProof(task, proof));
  }

  async function handlePhoto(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    try {
      const dataUrl = await compressImage(file, 1000);
      setPhoto(dataUrl);
    } catch {
      setPhotoError('Не удалось открыть фото. Попробуй другой файл.');
    }
  }

  function toggleDictation(target: 'proof' | 'ai') {
    if (dictating) {
      stopDictationRef.current?.();
      stopDictationRef.current = null;
      setDictating(false);
      return;
    }
    setSpeechMsg(null);
    setDictating(true);
    const stop = startDictation(
      (text) => {
        if (target === 'proof') setProof((p) => (p ? `${p} ${text}` : text));
        else setAiInput((p) => (p ? `${p} ${text}` : text));
        setSpeechMsg('Распознано — проверь текст и при необходимости поправь.');
      },
      (msg) => setSpeechMsg(msg),
      () => {
        setDictating(false);
        stopDictationRef.current = null;
      },
    );
    stopDictationRef.current = stop;
  }

  function handleSpeak() {
    if (!isSpeechSynthesisSupported()) {
      setSpeechMsg('Озвучка не поддерживается этим браузером.');
      return;
    }
    const ok = speak(task.prompt);
    setSpeechMsg(
      ok
        ? 'Читаю условие вслух (если звук не слышен — проверь громкость).'
        : 'Не удалось запустить озвучку.',
    );
  }

  // ── AI-диалог ──
  function saveCfg() {
    const next = {
      apiUrl: cfgDraft.apiUrl.trim() || 'https://api.openai.com/v1/chat/completions',
      model: cfgDraft.model.trim() || 'gpt-4o-mini',
      apiKey: cfgDraft.apiKey.trim(),
    };
    setCfg(next);
    saveMentorConfig(next);
    setCfgSaved(true);
    setAiError(null);
  }

  function clearCfg() {
    const empty = { ...cfg, apiKey: '' };
    setCfg(empty);
    setCfgDraft(empty);
    saveMentorConfig(empty);
    setCfgSaved(false);
    setAiError(null);
  }

  async function sendAi(text: string) {
    const content = text.trim();
    if (!content || aiBusy) return;
    if (!isAiConfigured(cfg)) {
      setAiError('AI-наставник не подключён: укажи API-ключ и модель в настройках.');
      return;
    }
    if (!canUseAi()) {
      setAiError(
        `Лимит AI-запросов на сегодня (${AI_DAILY_LIMIT}) исчерпан. Продолжай в локальном режиме — он работает без ограничений.`,
      );
      return;
    }
    setAiError(null);
    setAiBusy(true);
    const userMsg: ChatMessage = { role: 'user', content };
    const history = [...aiMessages, userMsg];
    setAiMessages(history);
    setAiInput('');
    const photoForRequest = aiPhoto;
    setAiPhoto(null);

    const weak = [...mastery.skills]
      .sort((a, b) => a.mastery - b.mastery)
      .slice(0, 3)
      .map((s) => `${s.title} (${s.mastery}%)`)
      .join(', ');
    const context = `среднее мастерство ${mastery.average}%, слабые темы: ${weak}; ошибок в работе: ${activeEntries.length}.`;
    const system: ChatMessage = { role: 'system', content: buildSystemPrompt(task, context) };
    const apiHistory: ChatMessage[] = history.map((m, i) => {
      if (photoForRequest && i === history.length - 1 && typeof m.content === 'string') {
        return {
          role: m.role,
          content: [
            { type: 'text', text: m.content },
            { type: 'image_url', image_url: { url: photoForRequest } },
          ],
        };
      }
      return m;
    });

    const streamingMsg: ChatMessage = { role: 'assistant', content: '' };
    setAiMessages([...history, streamingMsg]);
    let received = '';
    try {
      const reply = await askAiStream(cfg, [system, ...apiHistory], (delta) => {
        received += delta;
        setAiMessages([...history, { role: 'assistant', content: received }]);
      });
      setAiMessages([...history, { role: 'assistant', content: reply }]);
      recordAiUse();
      setAiUsage(loadAiUsage());
    } catch (e1) {
      try {
        const reply = await askAi(cfg, [system, ...apiHistory]);
        setAiMessages([...history, { role: 'assistant', content: reply }]);
        recordAiUse();
        setAiUsage(loadAiUsage());
      } catch (e2) {
        setAiMessages(history);
        const msg = e2 instanceof Error ? e2.message : e1 instanceof Error ? e1.message : 'Не удалось получить ответ AI.';
        setAiError(msg);
      }
    } finally {
      setAiBusy(false);
    }
  }

  async function handleAiPhoto(file: File | undefined) {
    if (!file) return;
    setAiPhotoError(null);
    try {
      setAiPhoto(await compressImage(file, 1000));
    } catch {
      setAiPhotoError('Не удалось открыть фото. Попробуй другой файл.');
    }
  }

  // ── Генератор ──
  function handleGenerate() {
    const t = generateTask(genSkill, Math.random, genLevel);
    if (!t) return;
    setGenTask(t);
    setGenRaw('');
    setGenChoice(null);
    setGenResult('idle');
    setGenHints(0);
    setGenSolution(false);
    setGenError(null);
  }

  function checkGen() {
    if (!genTask) return;
    if (genTask.kind === 'choice') {
      if (genChoice === null) {
        setGenError('Выбери один из вариантов.');
        return;
      }
      setGenError(null);
      const ok = genChoice === genTask.correctIndex;
      setGenResult(ok ? 'correct' : 'wrong');
      return;
    }
    if (!genTask.numeric) return;
    const v = genRaw.trim();
    if (!v) {
      setGenError('Введи ответ.');
      return;
    }
    if (parseNumeric(v) === null) {
      setGenError('Не могу разобрать число. Введи, например, 2,5 или 5/2.');
      return;
    }
    setGenError(null);
    const ok = checkNumeric(v, genTask.numeric.value, genTask.numeric.tolerance);
    setGenResult(ok ? 'correct' : 'wrong');
  }

  // Группировка задач для выбора
  const journalTasks = activeEntries
    .map((e) => ({ entry: e, task: findAnyTask(e.taskId) }))
    .filter((x): x is { entry: typeof x.entry; task: Task } => Boolean(x.task));
  const journalIds = new Set(journalTasks.map((x) => x.task.id));
  const sortedSkills = [...mastery.skills].sort((a, b) => a.mastery - b.mastery);
  const weakAnalogs = sortedSkills.flatMap((s) =>
    ANALOG_TASKS.filter((t) => t.skill === s.skillId),
  );
  const otherAnalogs = ANALOG_TASKS.filter(
    (t) => !journalIds.has(t.id) && !weakAnalogs.some((w) => w.id === t.id),
  );

  return (
    <div className="screen">
      <header className="topbar">
        <Brand small />
        <button className="btn btn-ghost btn-sm" onClick={onBack}>
          <IconArrowLeft size={17} /> {backLabel}
        </button>
      </header>

      <main className="container narrow mentor">
        <section className="hero compact">
          <span className="eyebrow">Наставник · сократический разбор</span>
          <h1 className="display h2">Не подсказка, а вопрос по шагам</h1>
          <p className="lead">
            Локальный режим работает офлайн: наставник задаёт наводящие вопросы,
            проверяет ответ и открывает шаги только по твоей просьбе. Можно
            подключить AI-диалог или проверить текст доказательства.
          </p>
        </section>

        <section className="card card-pad mentor-picker">
          <label className="field">
            <span className="field-label">Какую задачу разбираем?</span>
            <select
              className="input"
              value={task.id}
              onChange={(e) => selectTask(e.target.value)}
            >
              {journalTasks.length > 0 && (
                <optgroup label="Из журнала ошибок">
                  {journalTasks.map(({ task: t }) => (
                    <option key={t.id} value={t.id}>
                      {SKILLS[t.skill]?.title ?? t.skill} · {t.source}
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Аналоги по слабым навыкам">
                {weakAnalogs
                  .filter((t) => !journalIds.has(t.id))
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title} · {SKILLS[t.skill]?.title ?? t.skill}
                    </option>
                  ))}
              </optgroup>
              <optgroup label="Остальные аналоги">
                {otherAnalogs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} · {SKILLS[t.skill]?.title ?? t.skill}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Задачи диагностики">
                {TASKS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {SKILLS[t.skill]?.title ?? t.skill} · {t.source}
                  </option>
                ))}
              </optgroup>
            </select>
          </label>

          <div className="mentor-task">
            <div className="mentor-task-head">
              <span className="pill">{SKILLS[task.skill]?.title ?? task.skill}</span>
              <span className="pill pill-soft">{task.source}</span>
              {task.verified !== false && (
                <span className="pill pill-verified" title="Условие и решение проверены">
                  ✓ проверено
                </span>
              )}
              {isSpeechSynthesisSupported() && (
                <button className="btn btn-ghost btn-sm" onClick={handleSpeak}>
                  Озвучить условие
                </button>
              )}
            </div>
            <div className="mentor-prompt">
              <MathText text={task.prompt} />
            </div>
            {speechMsg && <p className="field-hint">{speechMsg}</p>}
          </div>
        </section>

        <div className="segmented mentor-tabs" role="tablist" aria-label="Режим наставника">
          {(
            [
              ['local', 'Разбор по шагам'],
              ['proof', 'Проверка доказательства'],
              ['ai', 'AI-диалог'],
              ['generator', 'Генератор аналогов'],
            ] as [Tab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              className={`seg-btn ${tab === id ? 'active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === 'local' && (
          <section className="card card-pad mentor-panel">
            <div className="mentor-chat" aria-live="polite">
              {bubbles.map((b, i) => (
                <div key={i} className={`mentor-bubble ${b.from}`}>
                  <span className="mentor-bubble-who">
                    {b.from === 'mentor' ? 'Наставник' : 'Ты'}
                  </span>
                  <div className="mentor-bubble-text">
                    <MathText text={b.text} />
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {(task.kind === 'numeric' || task.kind === 'choice') && (
              <div className="mentor-answer">
                {task.kind === 'numeric' ? (
                  <label className="field">
                    <span className="field-label">Твой ответ</span>
                    <input
                      className="input"
                      value={raw}
                      onChange={(e) => setRaw(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCheck();
                      }}
                      placeholder="Число или дробь, например 2,5 или 5/2"
                      inputMode="text"
                      autoComplete="off"
                      disabled={result === 'correct'}
                    />
                  </label>
                ) : (
                  <div className="options">
                    {task.options?.map((opt, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`option ${choice === i ? 'selected' : ''}`}
                        onClick={() => setChoice(i)}
                        disabled={result === 'correct'}
                      >
                        <span className="option-letter">{LETTERS[i] ?? i + 1}</span>
                        <span className="option-text">
                          <MathText text={opt} />
                        </span>
                      </button>
                    ))}
                  </div>
                )}
                {error && <p className="mentor-error">{error}</p>}
                {result === 'correct' ? (
                  <p className="mentor-verdict ok">
                    <IconCheck size={16} /> Верно! Задача решена.
                  </p>
                ) : (
                  <div className="btn-row">
                    <button className="btn btn-primary" onClick={handleCheck}>
                      Проверить ответ
                    </button>
                  </div>
                )}
              </div>
            )}

            {task.kind === 'open' && (
              <div className="mentor-proof">
                <label className="field">
                  <span className="field-label">Запиши решение или доказательство</span>
                  <textarea
                    className="input textarea"
                    rows={5}
                    value={proof}
                    onChange={(e) => setProof(e.target.value)}
                    placeholder="Пиши по шагам: что дано, что доказываем, какие теоремы используем…"
                  />
                </label>
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={handleLocalProofCheck}>
                    Проверить рассуждение
                  </button>
                  {isDictationSupported() && (
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => toggleDictation('proof')}
                    >
                      {dictating ? 'Остановить запись' : 'Наговорить'}
                    </button>
                  )}
                </div>
                {proofCheck && <ProofResult check={proofCheck} />}
              </div>
            )}

            <div className="btn-row mentor-actions">
              <button className="btn btn-secondary" onClick={handleHint}>
                <IconSpark size={17} /> Подсказка
              </button>
              <button className="btn btn-secondary" onClick={handleNextStep}>
                Показать следующий шаг
              </button>
              <button className="btn btn-ghost" onClick={handleReveal}>
                Показать разбор
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  selectTask(task.id);
                }}
              >
                <IconRefresh size={16} /> Сначала
              </button>
            </div>

            {showSolution && (
              <div className="mentor-solution">
                <h3>Эталонное решение</h3>
                <ol className="solution-steps">
                  {task.solution.map((s, i) => (
                    <li key={i}>
                      <div className="solution-action">
                        <MathText text={s.action} />
                      </div>
                      <div className="solution-why">
                        <b>Почему:</b> <MathText text={s.why} />
                      </div>
                      {s.trap && (
                        <div className="solution-trap">
                          <b>Ловушка:</b> <MathText text={s.trap} />
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
                <p className="mentor-takeaway">
                  <IconInfo size={16} /> {task.takeaway}
                </p>
              </div>
            )}
          </section>
        )}

        {tab === 'proof' && (
          <section className="card card-pad mentor-panel">
            <h2 className="card-title">Проверка доказательства или решения</h2>
            <p className="field-hint">
              Напиши или наговори текст решения. Локальная проверка — не оценка:
              она подсказывает, что уже есть в рассуждении и чего не хватает по
              сравнению с эталоном. Фото решения можно приложить для себя или
              показать родителю.
            </p>
            <label className="field">
              <span className="field-label">Твоё доказательство / решение</span>
              <textarea
                className="input textarea"
                rows={8}
                value={proof}
                onChange={(e) => setProof(e.target.value)}
                placeholder="Например: «Пусть M — точка пересечения… Так как треугольники равны по двум сторонам и углу между ними, то…»"
              />
            </label>
            <div className="btn-row">
              <button className="btn btn-primary" onClick={runProofCheck}>
                Проверить текст
              </button>
              {isDictationSupported() && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => toggleDictation('proof')}
                >
                  {dictating ? 'Остановить запись' : 'Наговорить'}
                </button>
              )}
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => fileRef.current?.click()}
              >
                <IconCamera size={16} /> Приложить фото
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                aria-label="Приложить фото решения"
                className="visually-hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  void handlePhoto(f);
                }}
              />
            </div>
            {photoError && <p className="mentor-error">{photoError}</p>}
            {speechMsg && <p className="field-hint">{speechMsg}</p>}
            {photo && (
              <div className="mentor-photo">
                <img src={photo} alt="Фото решения" />
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setPhoto(null)}
                >
                  Убрать фото
                </button>
              </div>
            )}
            {proofCheck && <ProofResult check={proofCheck} />}
            <div className="btn-row">
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setProofSolution((v) => !v)}
              >
                {proofSolution ? 'Скрыть эталон' : 'Показать эталон и критерии'}
              </button>
            </div>
            {proofSolution && (
              <div className="mentor-solution">
                <h3>Эталон</h3>
                <ol className="solution-steps">
                  {task.solution.map((s, i) => (
                    <li key={i}>
                      <div className="solution-action">
                        <MathText text={s.action} />
                      </div>
                      <div className="solution-why">
                        <b>Почему:</b> <MathText text={s.why} />
                      </div>
                    </li>
                  ))}
                </ol>
                {task.open?.criteria.length ? (
                  <>
                    <h3>Чек-лист</h3>
                    <ul className="criteria-list">
                      {task.open.criteria.map((c, i) => (
                        <li key={i}>
                          <MathText text={c} />
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                <p className="mentor-takeaway">
                  <IconInfo size={16} /> {task.takeaway}
                </p>
              </div>
            )}
          </section>
        )}

        {tab === 'ai' && (
          <section className="card card-pad mentor-panel">
            <h2 className="card-title">AI-диалог (необязательно)</h2>
            <p className="field-hint">
              Подключи любой OpenAI-совместимый API. Ключ хранится только на
              этом устройстве и отправляется напрямую в выбранный сервис. Без
              ключа пользуйся локальным разбором — он работает офлайн. Где
              бесплатно взять ключ (OpenRouter, Groq, Gemini, Ollama) — в
              настройках.
            </p>
            <div className="btn-row">
              <button className="btn btn-secondary btn-sm" onClick={onOpenSettings}>
                Настройки AI: где взять бесплатный ключ
              </button>
            </div>

            {!isAiConfigured(cfg) && (
              <div className="mentor-ai-setup">
                <label className="field">
                  <span className="field-label">Адрес API (chat completions)</span>
                  <input
                    className="input"
                    value={cfgDraft.apiUrl}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, apiUrl: e.target.value })}
                    placeholder="https://api.openai.com/v1/chat/completions"
                    autoComplete="off"
                  />
                </label>
                <label className="field">
                  <span className="field-label">Модель</span>
                  <input
                    className="input"
                    value={cfgDraft.model}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, model: e.target.value })}
                    placeholder="gpt-4o-mini"
                    autoComplete="off"
                  />
                </label>
                <label className="field">
                  <span className="field-label">API-ключ</span>
                  <input
                    className="input"
                    type="password"
                    value={cfgDraft.apiKey}
                    onChange={(e) => setCfgDraft({ ...cfgDraft, apiKey: e.target.value })}
                    placeholder="sk-…"
                    autoComplete="off"
                  />
                </label>
                <div className="btn-row">
                  <button className="btn btn-primary" onClick={saveCfg}>
                    Сохранить настройки AI
                  </button>
                </div>
              </div>
            )}

            {isAiConfigured(cfg) && (
              <>
                <div className="mentor-ai-status">
                  <span className="pill pill-soft">
                    AI подключён: {cfg.model}
                  </span>
                  <span className="pill pill-soft" title="Дневной лимит запросов">
                    сегодня: {aiUsage.count}/{AI_DAILY_LIMIT}
                  </span>
                  <button className="btn btn-ghost btn-sm" onClick={clearCfg}>
                    Отключить / изменить ключ
                  </button>
                </div>
                <div className="mentor-chat" aria-live="polite">
                  {aiMessages.length === 0 && (
                    <div className="mentor-bubble mentor">
                      <span className="mentor-bubble-who">Наставник</span>
                      <div className="mentor-bubble-text">
                        Нажми «Начать диалог» — AI получит условие и эталон, но
                        будет вести тебя вопросами, а не выдавать готовый ответ.
                      </div>
                    </div>
                  )}
                  {aiMessages.map((m, i) => (
                    <div
                      key={i}
                      className={`mentor-bubble ${m.role === 'assistant' ? 'mentor' : 'user'}`}
                    >
                      <span className="mentor-bubble-who">
                        {m.role === 'assistant' ? 'AI-наставник' : 'Ты'}
                      </span>
                      <div className="mentor-bubble-text">
                        <MathText
                          text={
                            typeof m.content === 'string'
                              ? m.content
                              : m.content
                                  .map((p) => (p.type === 'text' ? p.text : '[фото]'))
                                  .join(' ')
                          }
                        />
                      </div>
                    </div>
                  ))}
                  {aiBusy && aiMessages[aiMessages.length - 1]?.content === '' && (
                    <div className="mentor-bubble mentor">
                      <span className="mentor-bubble-who">AI-наставник</span>
                      <div className="mentor-bubble-text">Думает…</div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
                {aiError && <p className="mentor-error">{aiError}</p>}
                {aiPhotoError && <p className="mentor-error">{aiPhotoError}</p>}
                {speechMsg && <p className="field-hint">{speechMsg}</p>}
                <div className="mentor-ai-input">
                  {aiPhoto && (
                    <div className="mentor-photo">
                      <img src={aiPhoto} alt="Фото решения для AI" />
                      <button className="btn btn-ghost btn-sm" onClick={() => setAiPhoto(null)}>
                        Убрать фото
                      </button>
                    </div>
                  )}
                  <textarea
                    className="input textarea"
                    rows={2}
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Напиши, что уже пробовал(а), или задай вопрос… Можно приложить фото решения."
                  />
                  <div className="btn-row">
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => aiFileRef.current?.click()}
                    >
                      <IconCamera size={16} /> Приложить фото
                    </button>
                    <input
                      ref={aiFileRef}
                      type="file"
                      accept="image/*"
                      aria-label="Приложить фото для AI"
                      className="visually-hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        e.target.value = '';
                        void handleAiPhoto(f);
                      }}
                    />
                    {aiMessages.length === 0 ? (
                      <button
                        className="btn btn-primary"
                        disabled={aiBusy}
                        onClick={() => void sendAi('Помоги мне разобрать эту задачу. Начни с первого наводящего вопроса, не давай готовый ответ.')}
                      >
                        Начать диалог <IconArrowRight size={17} />
                      </button>
                    ) : (
                      <button
                        className="btn btn-primary"
                        disabled={aiBusy || !aiInput.trim()}
                        onClick={() => void sendAi(aiInput)}
                      >
                        Спросить
                      </button>
                    )}
                    {isDictationSupported() && (
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => toggleDictation('ai')}
                      >
                        {dictating ? 'Остановить запись' : 'Наговорить'}
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
            {cfgSaved && !isAiConfigured(cfg) && (
              <p className="mentor-error">Ключ пустой — AI-диалог не подключён.</p>
            )}
          </section>
        )}

        {tab === 'generator' && (
          <section className="card card-pad mentor-panel">
            <h2 className="card-title">Генератор аналогов под слабое место</h2>
            <p className="field-hint">
              Каждый раз — новые числа и новый ответ. Выбери навык, получи задачу,
              реши её сам(а), а потом сверься с подсказками и разбором.
            </p>
            <div className="mentor-gen-controls">
              <label className="field">
                <span className="field-label">Навык</span>
                <select
                  className="input"
                  value={genSkill}
                  onChange={(e) => setGenSkill(e.target.value)}
                >
                  {GENERATED_SKILLS.map((s) => (
                    <option key={s} value={s}>
                      {GENERATED_SKILL_LABELS[s]} ({s})
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span className="field-label">Сложность</span>
                <select
                  className="input"
                  value={genLevel}
                  onChange={(e) => setGenLevel(Number(e.target.value) as GenLevel)}
                >
                  <option value={1}>Лёгкая</option>
                  <option value={2}>Средняя</option>
                  <option value={3}>Сложная</option>
                </select>
              </label>
              <button className="btn btn-primary" onClick={handleGenerate}>
                <IconRefresh size={17} /> {genTask ? 'Ещё задача' : 'Сгенерировать задачу'}
              </button>
            </div>

            {genTask && (
              <div className="mentor-gen-task">
                <div className="mentor-task-head">
                  <span className="pill">{SKILLS[genTask.skill]?.title ?? genTask.skill}</span>
                  <span className="pill pill-soft">{genTask.source}</span>
                </div>
                <div className="mentor-prompt">
                  <MathText text={genTask.prompt} />
                </div>
                {genTask.kind === 'choice' ? (
                  <div className="options">
                    {(genTask.options ?? []).map((opt, i) => (
                      <button
                        key={i}
                        type="button"
                        className={`option ${genChoice === i ? 'selected' : ''}`}
                        onClick={() => {
                          setGenChoice(i);
                          if (genResult !== 'correct') setGenResult('idle');
                        }}
                        disabled={genResult === 'correct'}
                      >
                        <span className="option-letter">{['А', 'Б', 'В', 'Г', 'Д'][i] ?? i + 1}</span>
                        <span className="option-text">
                          <MathText text={opt} />
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <label className="field">
                    <span className="field-label">Твой ответ</span>
                    <input
                      className="input"
                      value={genRaw}
                      onChange={(e) => setGenRaw(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') checkGen();
                      }}
                      placeholder="Число или дробь"
                      inputMode="text"
                      autoComplete="off"
                      disabled={genResult === 'correct'}
                    />
                  </label>
                )}
                {genError && <p className="mentor-error">{genError}</p>}
                {genResult === 'correct' ? (
                  <p className="mentor-verdict ok">
                    <IconCheck size={16} /> Верно! Ответ: {genTask.answerDisplay}
                  </p>
                ) : genResult === 'wrong' ? (
                  <p className="mentor-error">
                    Пока неверно. Попробуй ещё раз или открой подсказку.
                  </p>
                ) : null}
                <div className="btn-row">
                  {genResult !== 'correct' && (
                    <button className="btn btn-primary" onClick={checkGen}>
                      Проверить ответ
                    </button>
                  )}
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setGenHints((n) => Math.min(n + 1, genTask.hints?.length ?? 0))}
                  >
                    Подсказка ({genHints}/{genTask.hints?.length ?? 0})
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => setGenSolution((v) => !v)}
                  >
                    {genSolution ? 'Скрыть разбор' : 'Показать разбор'}
                  </button>
                </div>
                {genHints > 0 && (
                  <ul className="mentor-hints">
                    {(genTask.hints ?? []).slice(0, genHints).map((h, i) => (
                      <li key={i}>
                        <MathText text={h} />
                      </li>
                    ))}
                  </ul>
                )}
                {genSolution && (
                  <div className="mentor-solution">
                    <h3>Разбор</h3>
                    <ol className="solution-steps">
                      {genTask.solution.map((s, i) => (
                        <li key={i}>
                          <div className="solution-action">
                            <MathText text={s.action} />
                          </div>
                          <div className="solution-why">
                            <b>Почему:</b> <MathText text={s.why} />
                          </div>
                          {s.trap && (
                            <div className="solution-trap">
                              <b>Ловушка:</b> <MathText text={s.trap} />
                            </div>
                          )}
                        </li>
                      ))}
                    </ol>
                    <p className="mentor-takeaway">
                      <IconInfo size={16} /> Ответ: {genTask.answerDisplay}. {genTask.takeaway}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

function ProofResult({ check }: { check: ProofCheck }) {
  const label =
    check.score === 'ok'
      ? 'Хорошая структура'
      : check.score === 'partial'
        ? 'Есть за что зацепиться'
        : 'Пока рано оценивать';
  return (
    <div className={`proof-result ${check.score}`}>
      <div className="proof-result-head">
        <b>{label}</b>
        {check.score === 'ok' ? <IconCheck size={18} /> : <IconInfo size={18} />}
      </div>
      <ul className="proof-checks">
        {check.checks.map((c, i) => (
          <li key={i} className={c.ok ? 'ok' : 'todo'}>
            {c.ok ? <IconCheck size={15} /> : <IconX size={15} />}
            <span>{c.label}</span>
          </li>
        ))}
      </ul>
      {check.feedback.length > 0 && (
        <ul className="proof-feedback">
          {check.feedback.map((f, i) => (
            <li key={i}>{f}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
