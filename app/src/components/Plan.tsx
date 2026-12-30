import type { ReactNode } from 'react';
import { countAnalogsBySkill } from '../data/analogs';
import type { AppState } from '../data/types';
import type { DiagnosticResult, PlanKind } from '../lib/score';
import { buildPlan, PLAN_KIND_LABEL } from '../lib/score';
import { formatDate } from '../lib/storage';
import { Brand } from './Brand';
import {
  IconArrowLeft,
  IconBook,
  IconCheck,
  IconClock,
  IconFlag,
  IconInfo,
  IconArrowRight,
  IconList,
  IconRefresh,
  IconTarget,
} from './Icons';

const KIND_ICON: Record<PlanKind, ReactNode> = {
  lesson: <IconBook size={18} />,
  review: <IconRefresh size={18} />,
  checkpoint: <IconList size={18} />,
  exam: <IconClock size={18} />,
  oral: <IconTarget size={18} />,
  rest: <IconCheck size={18} />,
};

export function Plan({
  state,
  result,
  onBack,
  onReview,
  onPracticeSkill,
  onTutor,
}: {
  state: AppState;
  result: DiagnosticResult;
  onBack: () => void;
  onReview: () => void;
  onPracticeSkill: (skillId: string) => void;
  onTutor: () => void;
}) {
  const plan = buildPlan(
    result,
    state.diagnostic.answers,
    state.diagnostic.selfChecks,
  );
  const name = state.profile.name.trim();

  return (
    <div className="screen">
      <header className="topbar">
        <Brand />
        <div className="topbar-actions">
          <button className="btn btn-ghost btn-sm" onClick={onBack}>
            <IconArrowLeft size={17} /> К результатам
          </button>
        </div>
      </header>

      <main className="container narrow">
        <section className="hero compact">
          <span className="eyebrow">
            План на две недели · по диагностике от {formatDate(state.diagnostic.finishedAt)}
          </span>
          <h1 className="display h2">
            {name ? `${name}, первые шаги расписаны` : 'Первые шаги расписаны'}
          </h1>
          <p className="lead">
            Четыре занятия в неделю по 45–60 минут, один мини-срез в субботу и
            отдых в воскресенье. Всё — по слабым местам из диагностики.
          </p>
        </section>

        <div className="plan-grid">
          {plan.weeks.map((week, wi) => (
            <section className="card card-pad plan-week" key={week.title}>
              <div className="plan-week-head">
                <span className="plan-week-num">{wi + 1}</span>
                <div>
                  <h2 className="card-title">{week.title}</h2>
                  <p className="muted">{week.subtitle}</p>
                </div>
              </div>
              <ol className="plan-items">
                {week.items.map((item, i) => (
                  <li className={`plan-item kind-${item.kind}`} key={i}>
                    <span className="plan-item-icon">{KIND_ICON[item.kind]}</span>
                    <div>
                      <span className="plan-kind">{PLAN_KIND_LABEL[item.kind]}</span>
                      <div className="plan-item-title">{item.title}</div>
                      {item.detail && (
                        <p className="plan-item-detail">{item.detail}</p>
                      )}
                      {item.skillId && countAnalogsBySkill(item.skillId) > 0 && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm plan-practice"
                          onClick={() => onPracticeSkill(item.skillId as string)}
                        >
                          Похожие задачи:{' '}
                          {countAnalogsBySkill(item.skillId)}{' '}
                          <IconArrowRight size={15} />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>

        <div className="note note-info">
          <IconClock size={20} />
          <div>
            <b>Как заниматься.</b> {plan.note}
          </div>
        </div>

        <div className="note">
          <IconFlag size={20} />
          <div>
            <b>Чек-поинт в конце недели.</b> Если за мини-срез решено меньше
            половины задач по теме — не иди дальше, а перечитай конспект урока и
            реши ещё 2–3 похожие задачи. Если больше 80% — тема в порядке,
            возвращайся к ней через неделю.
          </div>
        </div>

        <div className="note">
          <IconInfo size={20} />
          <div>
            <b>Родителю.</b> Достаточно 10–15 минут в четверг и в субботу:
            попросите сына рассказать одну задачу вслух и задайте один вопрос
            «почему?». Это лучшая тренировка устной части.
          </div>
        </div>

        <div className="results-actions">
          <button className="btn btn-primary btn-lg" onClick={onTutor}>
            Режим репетитора: план обучения{' '}
            <IconArrowRight size={20} />
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onReview}>
            Открыть разбор задач
          </button>
          <button className="btn btn-secondary btn-lg" onClick={onBack}>
            <IconArrowLeft size={18} /> К результатам
          </button>
        </div>
      </main>
    </div>
  );
}
