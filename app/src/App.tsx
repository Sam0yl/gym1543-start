import { useCallback, useEffect, useMemo, useState } from 'react';
import { BreakScreen } from './components/BreakScreen';
import { ModuleScreen } from './components/ModuleScreen';
import { Plan } from './components/Plan';
import { Practice } from './components/Practice';
import { PracticeRunner } from './components/PracticeRunner';
import { PrintPlan } from './components/PrintPlan';
import { Results } from './components/Results';
import { Review } from './components/Review';
import { Runner } from './components/Runner';
import { SelfCheck } from './components/SelfCheck';
import { Tutor } from './components/Tutor';
import { Welcome } from './components/Welcome';
import { ANALOG_TASKS, filterAnalogs, getAnalog } from './data/analogs';
import type { PracticeFilter } from './data/analogs';
import { MATH_COUNT, OPEN_TASKS, TASKS } from './data/tasks';
import type { Answer, AppState, SelfScore } from './data/types';
import { clearPhotos } from './lib/photos';
import { computeResult } from './lib/score';
import { loadState, saveState } from './lib/storage';
import { buildTutorPlan } from './lib/tutor';

type Screen =
  | 'welcome'
  | 'runner'
  | 'break'
  | 'selfcheck'
  | 'results'
  | 'review'
  | 'plan'
  | 'practice'
  | 'practice-run'
  | 'tutor'
  | 'module'
  | 'print';

type PracticeListBack = 'welcome' | 'results' | 'review' | 'plan';
type PracticeReturn = 'practice' | 'module';

const BACK_LABEL: Record<PracticeListBack, string> = {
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
  const [practiceReturn, setPracticeReturn] = useState<PracticeReturn>('practice');
  const [practiceListBack, setPracticeListBack] =
    useState<PracticeListBack>('welcome');
  const [tutorOrigin, setTutorOrigin] = useState<'welcome' | 'results'>('welcome');
  const [activeModuleSkill, setActiveModuleSkill] = useState<string | null>(null);

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, practiceTaskId, activeModuleSkill]);

  const result = useMemo(
    () => computeResult(state.diagnostic),
    [state.diagnostic],
  );

  const tutorPlan = useMemo(
    () => buildTutorPlan(state),
    [state.diagnostic, state.practice, state.tutor],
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

  /** Сбросить только прогресс диагностики и вернуться к чистой главной странице */
  const resetDiagnostic = useCallback(() => {
    void clearPhotos(TASKS.map((t) => t.id));
    setState((prev) => ({
      ...prev,
      diagnostic: {
        startedAt: null,
        finishedAt: null,
        currentIndex: 0,
        answers: {},
        selfChecks: {},
        timeSpentSec: 0,
        completed: false,
      },
    }));
    setScreen('welcome');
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
    (skill: string | null = null, origin: PracticeListBack = 'welcome') => {
      setPracticeFilter({ block: 'all', skill });
      setPracticeListBack(origin);
      setScreen('practice');
    },
    [],
  );

  const goPracticeListBack = useCallback(() => {
    setScreen(practiceListBack);
  }, [practiceListBack]);

  /** Показать задачу тренажёра, не меняя точку возврата */
  const showPracticeTask = useCallback((taskId: string) => {
    setPracticeTaskId(taskId);
    setScreen('practice-run');
  }, []);

  /** Открыть задачу из списка свободного тренажёра (возврат — в список) */
  const openPracticeTask = useCallback(
    (taskId: string) => {
      setPracticeReturn('practice');
      showPracticeTask(taskId);
    },
    [showPracticeTask],
  );

  /** Выход из задачи: в список тренажёра или в модуль плана */
  const goPracticeReturn = useCallback(() => {
    setScreen(practiceReturn === 'module' ? 'module' : 'practice');
  }, [practiceReturn]);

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

  // ───────────────────────────── Режим репетитора ─────────────────────────────

  const openTutor = useCallback((origin: 'welcome' | 'results' = 'welcome') => {
    setTutorOrigin(origin);
    setScreen('tutor');
  }, []);

  const openTutorModule = useCallback((skillId: string) => {
    setActiveModuleSkill(skillId);
    setScreen('module');
  }, []);

  /** Открыть практику конкретного модуля (первую нерешённую или указанную задачу) */
  const openPracticeForModule = useCallback(
    (skillId: string, taskId?: string) => {
      setActiveModuleSkill(skillId);
      const skillTasks = ANALOG_TASKS.filter((t) => t.skill === skillId);
      if (skillTasks.length === 0) return;
      const target =
        (taskId && skillTasks.find((t) => t.id === taskId)) ||
        skillTasks.find((t) => !state.practice.attempts[t.id]?.solved) ||
        skillTasks[0];
      setPracticeFilter({ block: 'all', skill: skillId });
      setPracticeReturn('module');
      setPracticeTaskId(target.id);
      setScreen('practice-run');
    },
    [state.practice.attempts],
  );

  const continueTutor = useCallback(() => {
    const cur = tutorPlan.current;
    if (!cur) return;
    if (tutorPlan.currentAction === 'practice') {
      openPracticeForModule(cur.skillId);
    } else {
      openTutorModule(cur.skillId);
    }
  }, [tutorPlan, openPracticeForModule, openTutorModule]);

  const markLessonDone = useCallback((skillId: string) => {
    setState((prev) => ({
      ...prev,
      tutor: {
        ...prev.tutor,
        lessonDone: { ...prev.tutor.lessonDone, [skillId]: true },
        startedAt: prev.tutor.startedAt ?? Date.now(),
      },
    }));
  }, []);

  const toggleOralDone = useCallback((skillId: string) => {
    setState((prev) => ({
      ...prev,
      tutor: {
        ...prev.tutor,
        oralDone: {
          ...prev.tutor.oralDone,
          [skillId]: !prev.tutor.oralDone[skillId],
        },
        startedAt: prev.tutor.startedAt ?? Date.now(),
      },
    }));
  }, []);

  const goToDiagnosticFromTutor = useCallback(() => {
    if (state.diagnostic.startedAt && !state.diagnostic.completed) {
      setScreen('runner');
    } else {
      startDiagnostic();
    }
  }, [state.diagnostic, startDiagnostic]);

  const diag = state.diagnostic;
  const started = Boolean(diag.startedAt);

  // ───────────────────────────── Тренажёр (свободный доступ) ─────────────────────────────

  if (screen === 'practice') {
    return (
      <Practice
        attempts={state.practice.attempts}
        filter={practiceFilter}
        onFilterChange={changePracticeFilter}
        onOpenTask={openPracticeTask}
        onBack={goPracticeListBack}
        backLabel={BACK_LABEL[practiceListBack]}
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
          exitLabel={practiceReturn === 'module' ? 'К модулю' : 'К тренажёру'}
          onCheck={(correct, hintsUsed) =>
            recordPractice(task.id, correct, hintsUsed)
          }
          onReveal={(hintsUsed) => recordPractice(task.id, false, hintsUsed)}
          onNext={() => {
            if (next) showPracticeTask(next.id);
            else goPracticeReturn();
          }}
          onExit={goPracticeReturn}
        />
      );
    }
  }

  // ───────────────────────────── Режим репетитора: экраны ─────────────────────────────

  if (screen === 'tutor') {
    return (
      <Tutor
        state={state}
        plan={tutorPlan}
        backLabel={tutorOrigin === 'results' ? 'К результатам' : 'На главную'}
        onBack={() => setScreen(tutorOrigin)}
        onOpenModule={openTutorModule}
        onContinue={continueTutor}
        onStartPractice={(skillId) => openPracticeForModule(skillId)}
        onOpenPrint={() => setScreen('print')}
        onDiagnostic={goToDiagnosticFromTutor}
      />
    );
  }

  if (screen === 'module') {
    const mod = tutorPlan.modules.find((m) => m.skillId === activeModuleSkill);
    if (mod) {
      const idx = tutorPlan.modules.findIndex(
        (m) => m.skillId === mod.skillId,
      );
      const next = idx >= 0 ? tutorPlan.modules[idx + 1] : undefined;
      return (
        <ModuleScreen
          module={mod}
          totalModules={tutorPlan.modules.length}
          attempts={state.practice.attempts}
          hasNext={Boolean(next)}
          nextTitle={next?.lesson.title}
          onOpenPracticeTask={(taskId) =>
            openPracticeForModule(mod.skillId, taskId)
          }
          onStartPractice={() => openPracticeForModule(mod.skillId)}
          onLessonDone={() => markLessonDone(mod.skillId)}
          onToggleOral={() => toggleOralDone(mod.skillId)}
          onNextModule={() => {
            if (next) openTutorModule(next.skillId);
            else setScreen('tutor');
          }}
          onOpenPrint={() => setScreen('print')}
          onBack={() => setScreen('tutor')}
        />
      );
    }
  }

  if (screen === 'print') {
    return (
      <PrintPlan
        state={state}
        plan={tutorPlan}
        onBack={() => setScreen('tutor')}
      />
    );
  }

  // ───────────────────────────── Диагностика ─────────────────────────────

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
        onTutor={() => openTutor('results')}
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
        onTutor={() => openTutor('results')}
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
      onOpenTutor={() => openTutor('welcome')}
      onResetDiagnostic={resetDiagnostic}
      onProfileChange={updateProfile}
    />
  );
}
