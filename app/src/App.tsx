import { useCallback, useEffect, useMemo, useState } from 'react';
import { BreakScreen } from './components/BreakScreen';
import { Plan } from './components/Plan';
import { Practice } from './components/Practice';
import { PracticeRunner } from './components/PracticeRunner';
import { Results } from './components/Results';
import { Review } from './components/Review';
import { Runner } from './components/Runner';
import { SelfCheck } from './components/SelfCheck';
import { Welcome } from './components/Welcome';
import { filterAnalogs, getAnalog } from './data/analogs';
import type { PracticeFilter } from './data/analogs';
import { MATH_COUNT, OPEN_TASKS, TASKS } from './data/tasks';
import type { Answer, AppState, SelfScore } from './data/types';
import { clearPhotos } from './lib/photos';
import { computeResult } from './lib/score';
import { loadState, saveState } from './lib/storage';

type Screen =
  | 'welcome'
  | 'runner'
  | 'break'
  | 'selfcheck'
  | 'results'
  | 'review'
  | 'plan'
  | 'practice'
  | 'practice-run';

type PracticeBack = 'welcome' | 'results' | 'review' | 'plan';

const BACK_LABEL: Record<PracticeBack, string> = {
  welcome: 'На главную',
  results: 'К результатам',
  review: 'К разбору',
  plan: 'К плану',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [screen, setScreen] = useState<Screen>('welcome');
  const [practiceFilter, setPracticeFilter] = useState<PracticeFilter>({
    block: 'all',
    skill: null,
  });
  const [practiceTaskId, setPracticeTaskId] = useState<string | null>(null);
  const [practiceBack, setPracticeBack] = useState<PracticeBack>('welcome');

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, practiceTaskId]);

  const result = useMemo(
    () => computeResult(state.diagnostic),
    [state.diagnostic],
  );

  const startDiagnostic = useCallback(() => {
    void clearPhotos(TASKS.map((t) => t.id));
    setState((prev) => ({
      ...prev,
      diagnostic: {
        startedAt: Date.now(),
        finishedAt: null,
        currentIndex: 0,
        answers: {},
        selfChecks: {},
        timeSpentSec: 0,
        completed: false,
      },
    }));
    setScreen('runner');
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<AppState['profile']>) => {
      setState((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }));
    },
    [],
  );

  const addTime = useCallback((sec: number) => {
    setState((prev) => {
      const d = prev.diagnostic;
      if (!d.startedAt || d.completed || sec <= 0) return prev;
      return {
        ...prev,
        diagnostic: { ...d, timeSpentSec: d.timeSpentSec + sec },
      };
    });
  }, []);

  const submitAnswer = useCallback(
    (answer: Answer) => {
      const idx = state.diagnostic.currentIndex;
      const task = TASKS[idx];
      if (!task) return;
      const hasNext = idx + 1 < TASKS.length;
      setState((prev) => {
        const d = prev.diagnostic;
        return {
          ...prev,
          diagnostic: {
            ...d,
            answers: { ...d.answers, [task.id]: answer },
            currentIndex: hasNext ? idx + 1 : d.currentIndex,
          },
        };
      });
      if (!hasNext) {
        setScreen('selfcheck');
      } else if (idx === MATH_COUNT - 1) {
        setScreen('break');
      }
    },
    [state.diagnostic.currentIndex],
  );

  const goBack = useCallback(() => {
    setState((prev) => {
      const d = prev.diagnostic;
      if (d.currentIndex <= 0) return prev;
      return {
        ...prev,
        diagnostic: { ...d, currentIndex: d.currentIndex - 1 },
      };
    });
  }, []);

  const setSelfCheck = useCallback((taskId: string, value: SelfScore) => {
    setState((prev) => ({
      ...prev,
      diagnostic: {
        ...prev.diagnostic,
        selfChecks: { ...prev.diagnostic.selfChecks, [taskId]: value },
      },
    }));
  }, []);

  const finishDiagnostic = useCallback(() => {
    setState((prev) => ({
      ...prev,
      diagnostic: {
        ...prev.diagnostic,
        completed: true,
        finishedAt: Date.now(),
        currentIndex: Math.min(prev.diagnostic.currentIndex, TASKS.length - 1),
      },
    }));
    setScreen('results');
  }, []);

  // ───────────────────────────── Тренажёр аналогов ─────────────────────────────

  const openPractice = useCallback(
    (skill: string | null = null, back: PracticeBack = 'welcome') => {
      setPracticeFilter({ block: 'all', skill });
      setPracticeBack(back);
      setScreen('practice');
    },
    [],
  );

  const goPracticeBack = useCallback(() => {
    setScreen(practiceBack);
  }, [practiceBack]);

  const openPracticeTask = useCallback((taskId: string) => {
    setPracticeTaskId(taskId);
    setScreen('practice-run');
  }, []);

  const changePracticeFilter = useCallback((patch: Partial<PracticeFilter>) => {
    setPracticeFilter((prev) => ({ ...prev, ...patch }));
  }, []);

  const recordPractice = useCallback(
    (taskId: string, correct: boolean, hintsUsed: number) => {
      setState((prev) => {
        const prevAttempt = prev.practice.attempts[taskId];
        return {
          ...prev,
          practice: {
            attempts: {
              ...prev.practice.attempts,
              [taskId]: {
                tries: (prevAttempt?.tries ?? 0) + 1,
                solved: Boolean(prevAttempt?.solved) || correct,
                hintsUsed: Math.max(prevAttempt?.hintsUsed ?? 0, hintsUsed),
                updatedAt: Date.now(),
              },
            },
          },
        };
      });
    },
    [],
  );

  const diag = state.diagnostic;
  const started = Boolean(diag.startedAt);

  // Тренажёр доступен независимо от состояния диагностики
  if (screen === 'practice') {
    return (
      <Practice
        attempts={state.practice.attempts}
        filter={practiceFilter}
        onFilterChange={changePracticeFilter}
        onOpenTask={openPracticeTask}
        onBack={goPracticeBack}
        backLabel={BACK_LABEL[practiceBack]}
      />
    );
  }

  if (screen === 'practice-run') {
    const task = practiceTaskId ? getAnalog(practiceTaskId) : undefined;
    if (task) {
      const list = filterAnalogs(practiceFilter);
      const idx = list.findIndex((t) => t.id === task.id);
      const next = idx >= 0 && idx + 1 < list.length ? list[idx + 1] : null;
      return (
        <PracticeRunner
          key={task.id}
          task={task}
          position={{ index: Math.max(0, idx), total: list.length }}
          nextTaskId={next?.id ?? null}
          onCheck={(correct, hintsUsed) =>
            recordPractice(task.id, correct, hintsUsed)
          }
          onReveal={(hintsUsed) => recordPractice(task.id, false, hintsUsed)}
          onNext={() => {
            if (next) openPracticeTask(next.id);
            else setScreen('practice');
          }}
          onExit={() => setScreen('practice')}
        />
      );
    }
  }

  if (screen === 'runner' && started && !diag.completed) {
    const idx = Math.max(0, Math.min(diag.currentIndex, TASKS.length - 1));
    const task = TASKS[idx];
    return (
      <Runner
        key={`${task.id}:${idx}`}
        task={task}
        index={idx}
        total={TASKS.length}
        initialAnswer={diag.answers[task.id]}
        onSubmit={submitAnswer}
        onBack={goBack}
        onExit={() => setScreen('welcome')}
        onTimeSpent={addTime}
      />
    );
  }

  if (screen === 'break' && started && !diag.completed) {
    return (
      <BreakScreen
        mathCount={MATH_COUNT}
        physicsCount={TASKS.length - MATH_COUNT}
        timeSpentSec={diag.timeSpentSec}
        onContinue={() => setScreen('runner')}
        onExit={() => setScreen('welcome')}
      />
    );
  }

  if (screen === 'selfcheck' && started && !diag.completed) {
    return (
      <SelfCheck
        state={state}
        openTasks={OPEN_TASKS}
        onRate={setSelfCheck}
        onFinish={finishDiagnostic}
      />
    );
  }

  if (diag.completed && screen === 'results') {
    return (
      <Results
        state={state}
        result={result}
        onReview={() => setScreen('review')}
        onPlan={() => setScreen('plan')}
        onHome={() => setScreen('welcome')}
        onPractice={() => openPractice(null, 'results')}
        onPracticeSkill={(skillId) => openPractice(skillId, 'results')}
      />
    );
  }

  if (diag.completed && screen === 'review') {
    return (
      <Review
        state={state}
        result={result}
        onSelfCheck={setSelfCheck}
        onBack={() => setScreen('results')}
        onPlan={() => setScreen('plan')}
        onPracticeSkill={(skillId) => openPractice(skillId, 'review')}
      />
    );
  }

  if (diag.completed && screen === 'plan') {
    return (
      <Plan
        state={state}
        result={result}
        onBack={() => setScreen('results')}
        onReview={() => setScreen('review')}
        onPracticeSkill={(skillId) => openPractice(skillId, 'plan')}
      />
    );
  }

  return (
    <Welcome
      state={state}
      result={result}
      onStart={startDiagnostic}
      onResume={() => setScreen('runner')}
      onOpenResults={() => setScreen('results')}
      onOpenReview={() => setScreen('review')}
      onOpenPlan={() => setScreen('plan')}
      onOpenPractice={() => openPractice(null, 'welcome')}
      onProfileChange={updateProfile}
    />
  );
}
