import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { BLOCKS, SKILLS } from '../data/skills';
import type { Answer, Task } from '../data/types';
import { compressImage, loadPhoto, removePhoto, savePhoto } from '../lib/photos';
import { formatClock } from '../lib/storage';
import { DifficultyDots } from './Bits';
import {
  IconArrowLeft,
  IconArrowRight,
  IconCamera,
  IconClock,
  IconTrash,
  IconX,
} from './Icons';
import { MathText } from './MathText';

const LETTERS = ['А', 'Б', 'В', 'Г', 'Д', 'Е'];

export function Runner({
  task,
  index,
  total,
  initialAnswer,
  onSubmit,
  onBack,
  onExit,
  onTimeSpent,
}: {
  task: Task;
  index: number;
  total: number;
  initialAnswer?: Answer;
  onSubmit: (answer: Answer) => void;
  onBack: () => void;
  onExit: () => void;
  onTimeSpent: (sec: number) => void;
}) {
  const [raw, setRaw] = useState(initialAnswer?.raw ?? '');
  const [choice, setChoice] = useState<number | null>(
    typeof initialAnswer?.choice === 'number' ? initialAnswer.choice : null,
  );
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const startRef = useRef(Date.now());
  const fileRef = useRef<HTMLInputElement>(null);
  const timeFnRef = useRef(onTimeSpent);
  timeFnRef.current = onTimeSpent;

  useEffect(() => {
    if (initialAnswer?.hasPhoto) {
      loadPhoto(task.id).then((v) => {
        if (v) setPhoto(v);
      });
    }
  }, [task.id, initialAnswer?.hasPhoto]);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    const started = startRef.current;
    return () => {
      window.clearInterval(t);
      const sec = Math.max(0, Math.round((Date.now() - started) / 1000));
      if (sec > 0) timeFnRef.current(sec);
    };
  }, []);

  const elapsed = Math.max(0, Math.floor((now - startRef.current) / 1000));
  const isLast = index === total - 1;

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Подойдёт только файл изображения (фото или скриншот).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError('Фото слишком большое (до 15 МБ). Попробуй сфотографировать ещё раз.');
      return;
    }
    setPhotoBusy(true);
    setError(null);
    try {
      const dataUrl = await compressImage(file);
      await savePhoto(task.id, dataUrl);
      setPhoto(dataUrl);
    } catch {
      setError('Не удалось прикрепить фото. Попробуй ещё раз или запиши ответ текстом.');
    } finally {
      setPhotoBusy(false);
    }
  }

  async function dropPhoto() {
    await removePhoto(task.id);
    setPhoto(null);
  }

  function submit() {
    if (task.kind === 'numeric') {
      const v = raw.trim();
      if (!v) {
        setError('Введи ответ — или нажми «Не знаю», чтобы пропустить задачу.');
        return;
      }
      onSubmit({ raw: v });
      return;
    }
    if (task.kind === 'choice') {
      if (choice === null) {
        setError('Выбери один из вариантов — или нажми «Не знаю».');
        return;
      }
      onSubmit({ choice });
      return;
    }
    const text = raw.trim();
    if (!text && !photo) {
      setError('Запиши ответ, прикрепи фото решения — или нажми «Не знаю».');
      return;
    }
    onSubmit({
      raw: text || undefined,
      hasPhoto: Boolean(photo),
      photoAt: photo ? Date.now() : undefined,
    });
  }

  function skip() {
    onSubmit({ skipped: true });
  }

  return (
    <div className="screen runner-screen">
      <header className="runner-top">
        <button className="btn btn-ghost btn-sm" onClick={onExit}>
          <IconX size={18} /> Выйти
        </button>
        <div className="timer" aria-label="Время диагностики">
          <IconClock size={16} /> {formatClock(elapsed)}
        </div>
      </header>

      <main className="container runner-container">
        <div className="progress-head">
          <span className="progress-title">
            Задача {index + 1} из {total}
          </span>
          <span className="muted">
            {task.subject === 'math' ? 'Математика' : 'Физика'} ·{' '}
            {BLOCKS[task.block].short}
          </span>
        </div>
        <div className="progress">
          <div
            className="progress-bar"
            style={{ width: `${(index / total) * 100}%` }}
          />
        </div>

        <section className="card task-card" key={task.id}>
          <div className="task-meta">
            <span className="pill">{task.source}</span>
            <DifficultyDots n={task.difficulty} />
            <span className="skill-tag">{SKILLS[task.skill]?.title}</span>
          </div>

          <div className="prompt">
            <MathText text={task.prompt} />
          </div>
          {task.note && <p className="task-note">{task.note}</p>}

          {task.kind === 'numeric' && (
            <div className="answer-area">
              <label className="field-label" htmlFor="answer-input">
                Твой ответ
              </label>
              <input
                id="answer-input"
                className="input answer-input"
                value={raw}
                onChange={(e) => {
                  setRaw(e.target.value);
                  if (error) setError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    submit();
                  }
                }}
                placeholder={task.inputHint ?? 'Число или дробь'}
                inputMode="text"
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="done"
              />
              <p className="field-hint">
                Можно вводить целые, десятичные (2,5 или 2.5) и обыкновенные
                дроби (5/2).
              </p>
            </div>
          )}

          {task.kind === 'choice' && task.options && (
            <div className="answer-area">
              <span className="field-label">Выбери верный вариант</span>
              <div className="options" role="radiogroup" aria-label="Варианты ответа">
                {task.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    role="radio"
                    aria-checked={choice === i}
                    className={`option ${choice === i ? 'selected' : ''}`}
                    onClick={() => {
                      setChoice(i);
                      if (error) setError(null);
                    }}
                  >
                    <span className="option-letter">{LETTERS[i]}</span>
                    <span className="option-text">
                      <MathText text={opt} />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {task.kind === 'open' && (
            <div className="answer-area">
              <label className="field-label" htmlFor="open-answer">
                Твоё решение или ответ
              </label>
              <textarea
                id="open-answer"
                className="textarea"
                value={raw}
                onChange={(e) => {
                  setRaw(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Можно записать кратко или подробно: главное — успеть зафиксировать идею. На бумаге тоже удобно — тогда прикрепи фото."
                rows={5}
              />
              <div className="photo-row">
                {photo ? (
                  <>
                    <a
                      className="photo-thumb"
                      href={photo}
                      target="_blank"
                      rel="noreferrer"
                      title="Открыть фото"
                    >
                      <img src={photo} alt="Фото решения" />
                    </a>
                    <div className="photo-actions">
                      <span className="photo-ok">Фото прикреплено</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={dropPhoto}
                      >
                        <IconTrash size={16} /> Убрать
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => fileRef.current?.click()}
                      disabled={photoBusy}
                    >
                      <IconCamera size={18} />{' '}
                      {photoBusy ? 'Обрабатываю фото…' : 'Прикрепить фото решения'}
                    </button>
                    <span className="muted small">
                      необязательно · камера или галерея
                    </span>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*"
                      aria-label="Приложить фото решения"
                      className="visually-hidden"
                      onChange={handleFile}
                    />
                  </>
                )}
              </div>
              <p className="field-hint">
                На экзамене решение записывают на бумаге. Здесь можно писать
                текстом, сфотографировать листок или сделать и то и другое.
              </p>
            </div>
          )}

          {error && (
            <p className="input-error" role="alert">
              {error}
            </p>
          )}
        </section>

        <div className="runner-actions">
          <button
            className="btn btn-ghost"
            onClick={onBack}
            disabled={index === 0}
          >
            <IconArrowLeft size={18} /> Назад
          </button>
          <button className="btn btn-primary btn-lg" onClick={submit}>
            {task.kind === 'open' ? 'Сохранить ответ' : 'Ответить'}
            {!isLast && <IconArrowRight size={20} />}
          </button>
        </div>

        <div className="runner-skip">
          <button className="skip-link" onClick={skip}>
            Не знаю — пропустить задачу
          </button>
        </div>
        <p className="micro center">
          Во время диагностики правильные ответы не показываются — весь разбор
          будет после завершения.
        </p>
      </main>
    </div>
  );
}
