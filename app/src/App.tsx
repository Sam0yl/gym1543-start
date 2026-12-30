import { useCallback, useEffect, useMemo, useState } from 'react';
import { BreakScreen } from './components/BreakScreen';
import { Journal } from './components/Journal';
import { MasteryMap } from './components/MasteryMap';
import { Mentor } from './components/Mentor';
import { Mocks } from './components/Mocks';
import { MockScreen } from './components/MockScreen';
import { ModuleScreen } from './components/ModuleScreen';
import { Today } from './components/Today';
import { Oral } from './components/Oral';
import { Plan } from './components/Plan';
import { Practice } from './components/Practice';
import { PracticeRunner } from './components/PracticeRunner';
import { PrintPlan } from './components/PrintPlan';
import { Report } from './components/Report';
import { Results } from './components/Results';
import { Review } from './components/Review';
import { Settings } from './components/Settings';
import { ReviewQueue } from './components/ReviewQueue';
import { Runner } from './components/Runner';
import { SelfCheck } from './components/SelfCheck';
import { Tutor } from './components/Tutor';
import { Welcome } from './components/Welcome';
import { ANALOG_TASKS, filterAnalogs, getAnalog } from './data/analogs';
import type { PracticeFilter } from './data/analogs';
import { getMock } from './data/mocks';
import { MATH_COUNT, OPEN_TASKS, TASKS } from './data/tasks';
import type {
  Answer,
  AppState,
  ErrorReason,
  MockAttempt,
  OralAttempt,
  SelfScore,
  Task,
} from './data/types';
import { touchActivity } from './lib/activity';
import { setJournalReason, toggleJournalResolved } from './lib/journal';
import { computeMastery } from './lib/mastery';
import { getOpenMockTasks, scoreMock } from './lib/mock';
import { clearPhotos } from './lib/photos';
import {
  applyDiagnosticJournal,
  applyMockJournal,
  applyPracticeResult,
} from './lib/progress';
import { computeResult } from './lib/score';
import { createInitialState, loadState, saveState } from './lib/storage';
import type { TodayAction } from './lib/today';
import { buildTodayPlan } from './lib/today';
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
  | 'print'
  | 'review-queue'
  | 'journal'
  | 'mocks'
  | 'mock'
  | 'oral'
  | 'today'
  | 'mastery'
  | 'mentor'
  | 'report'
  | 'settings';

type PracticeListBack = 'welcome' | 'results' | 'review' | 'plan' | 'today' | 'mastery';
type PracticeReturn = 'practice' | 'module' | 'review' | 'journal' | 'today';
type HubOrigin = 'welcome' | 'tutor' | 'results' | 'today';

const BACK_LABEL: Record<PracticeListBack, string> = {
  welcome: 'На главную',
  results: 'К результатам',
  review: 'К разбору',
  plan: 'К плану',
  today: 'К сегодня',
  mastery: 'К карте навыков',
};

const HUB_LABEL: Record<HubOrigin, string> = {
  welcome: 'На главную',
  tutor: 'К плану',
  results: 'К результатам',
  today: 'К сегодня',
};

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [screen, setScreen] = useState<Screen>('welcome');

  // Тренажёр и режим репетитора
  const [practiceFilter, setPracticeFilter] = useState<PracticeFilter>({
    block: 'all',
    skill: null,
  });
  const [practiceTaskId, setPracticeTaskId] = useState<string | null>(null);
  const [practiceReturn, setPracticeReturn] = useState<PracticeReturn>('practice');
  const [practiceListBack, setPracticeListBack] =
    useState<PracticeListBack>('welcome');
  const [reviewSessionIds, setReviewSessionIds] = useState<string[] | null>(null);
  const [tutorOrigin, setTutorOrigin] = useState<HubOrigin>('welcome');
  const [activeModuleSkill, setActiveModuleSkill] = useState<string | null>(null);

  // Повторение, журнал, пробники, устный экзамен
  const [queueOrigin, setQueueOrigin] = useState<HubOrigin>('welcome');
  const [journalOrigin, setJournalOrigin] = useState<HubOrigin>('welcome');
  const [mocksOrigin, setMocksOrigin] = useState<HubOrigin>('welcome');
  const [oralOrigin, setOralOrigin] = useState<HubOrigin>('welcome');
  const [reviewFocusTaskId, setReviewFocusTaskId] = useState<string | null>(null);
  const [activeMockId, setActiveMockId] = useState<string | null>(null);
  const [masteryOrigin, setMasteryOrigin] = useState<'today' | 'welcome'>('today');
  const [mentorOrigin, setMentorOrigin] = useState<HubOrigin>('today');
  const [reportOrigin, setReportOrigin] = useState<HubOrigin>('today');
  const [settingsOrigin, setSettingsOrigin] = useState<HubOrigin>('welcome');

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen, practiceTaskId, activeModuleSkill, activeMockId, reviewFocusTaskId]);

  const result = useMemo(
    () => computeResult(state.diagnostic),
    [state.diagnostic],
  );

  const tutorPlan = useMemo(
    () => buildTutorPlan(state),
    [state.diagnostic, state.practice, state.tutor],
  );

  const todayPlan = useMemo(() => buildTodayPlan(state), [state]);
  const mastery = useMemo(() => computeMastery(state), [state]);

  // ───────────────────────────── Диагностика ─────────────────────────────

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
    setState((prev) => {
      const now = Date.now();
      const finished: AppState = {
        ...prev,
        diagnostic: {
          ...prev.diagnostic,
          completed: true,
          finishedAt: now,
          currentIndex: Math.min(prev.diagnostic.currentIndex, TASKS.length - 1),
        },
      };
      return applyDiagnosticJournal(finished, now);
    });
    setScreen('results');
  }, []);

  // ───────────────────────────── Тренажёр аналогов ─────────────────────────────

  const openPractice = useCallback(
    (skill: string | null = null, origin: PracticeListBack = 'welcome') => {
      setReviewSessionIds(null);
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
      setReviewSessionIds(null);
      setPracticeReturn('practice');
      showPracticeTask(taskId);
    },
    [showPracticeTask],
  );

  /** Выход из задачи: в список тренажёра, модуль, повторение или журнал */
  const goPracticeReturn = useCallback(() => {
    if (practiceReturn === 'module') {
      setScreen('module');
    } else if (practiceReturn === 'review') {
      setReviewSessionIds(null);
      setScreen('review-queue');
    } else if (practiceReturn === 'journal') {
      setReviewSessionIds(null);
      setScreen('journal');
    } else if (practiceReturn === 'today') {
      setReviewSessionIds(null);
      setScreen('today');
    } else {
      setScreen('practice');
    }
  }, [practiceReturn]);

  const changePracticeFilter = useCallback((patch: Partial<PracticeFilter>) => {
    setPracticeFilter((prev) => ({ ...prev, ...patch }));
  }, []);

  /** Единая точка: попытка → повторение → журнал ошибок */
  const recordPractice = useCallback(
    (taskId: string, correct: boolean, hintsUsed: number) => {
      setState((prev) => applyPracticeResult(prev, taskId, correct, hintsUsed));
    },
    [],
  );

  // ───────────────────────────── Режим репетитора ─────────────────────────────

  const openTutor = useCallback((origin: HubOrigin = 'welcome') => {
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
      setReviewSessionIds(null);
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
      activity: touchActivity(prev.activity),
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
      activity: touchActivity(prev.activity),
    }));
  }, []);

  const goToDiagnosticFromTutor = useCallback(() => {
    if (state.diagnostic.startedAt && !state.diagnostic.completed) {
      setScreen('runner');
    } else {
      startDiagnostic();
    }
  }, [state.diagnostic, startDiagnostic]);

  // ───────────────────────────── Повторение ─────────────────────────────

  const openReviewQueue = useCallback((origin: HubOrigin = 'welcome') => {
    setQueueOrigin(origin);
    setScreen('review-queue');
  }, []);

  const startReviewSession = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    setReviewSessionIds(ids);
    setPracticeFilter({ block: 'all', skill: null });
    setPracticeReturn('review');
    setPracticeTaskId(ids[0]);
    setScreen('practice-run');
  }, []);

  // ───────────────────────────── Журнал ошибок ─────────────────────────────

  const openJournal = useCallback((origin: HubOrigin = 'welcome') => {
    setJournalOrigin(origin);
    setScreen('journal');
  }, []);

  const handleSetReason = useCallback((taskId: string, reason: ErrorReason) => {
    setState((prev) => ({
      ...prev,
      journal: {
        entries: setJournalReason(prev.journal.entries, taskId, reason),
      },
    }));
  }, []);

  const handleToggleResolved = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      journal: {
        entries: toggleJournalResolved(
          prev.journal.entries,
          taskId,
          Date.now(),
        ),
      },
    }));
  }, []);

  const openDiagnosticFromJournal = useCallback((taskId: string) => {
    setReviewFocusTaskId(taskId);
    setScreen('review');
  }, []);

  const openAnalogFromJournal = useCallback((taskId: string) => {
    setReviewSessionIds([taskId]);
    setPracticeReturn('journal');
    setPracticeTaskId(taskId);
    setScreen('practice-run');
  }, []);

  // ───────────────────────────── Пробники ─────────────────────────────

  const openMocks = useCallback((origin: HubOrigin = 'welcome') => {
    setMocksOrigin(origin);
    setScreen('mocks');
  }, []);

  const startMock = useCallback((mockId: string) => {
    const mock = getMock(mockId);
    if (!mock) return;
    const now = Date.now();
    setState((prev) => ({
      ...prev,
      mocks: {
        attempts: {
          ...prev.mocks.attempts,
          [mockId]: {
            mockId,
            startedAt: now,
            deadlineAt: now + mock.durationMin * 60 * 1000,
            phase: 'exam',
            currentIndex: 0,
            answers: {},
            selfChecks: {},
            finishedAt: null,
            timeSpentSec: 0,
          },
        },
      },
    }));
    setActiveMockId(mockId);
    setScreen('mock');
  }, []);

  const openMockExisting = useCallback((mockId: string) => {
    setActiveMockId(mockId);
    setScreen('mock');
  }, []);

  const updateMockAttempt = useCallback(
    (patch: Partial<MockAttempt>) => {
      if (!activeMockId) return;
      const id = activeMockId;
      setState((prev) => {
        const a = prev.mocks.attempts[id];
        if (!a) return prev;
        return {
          ...prev,
          mocks: {
            attempts: { ...prev.mocks.attempts, [id]: { ...a, ...patch } },
          },
        };
      });
    },
    [activeMockId],
  );

  const abortMock = useCallback(() => {
    if (!activeMockId) return;
    const id = activeMockId;
    setState((prev) => {
      const attempts = { ...prev.mocks.attempts };
      delete attempts[id];
      return { ...prev, mocks: { attempts } };
    });
    setActiveMockId(null);
    setScreen('mocks');
  }, [activeMockId]);

  const finishMockExam = useCallback(() => {
    if (!activeMockId) return;
    const id = activeMockId;
    setState((prev) => {
      const a = prev.mocks.attempts[id];
      const mock = getMock(id);
      if (!a || !mock || a.phase !== 'exam') return prev;
      const now = Date.now();
      const spent = Math.min(
        mock.durationMin * 60,
        Math.max(1, Math.round((now - a.startedAt) / 1000)),
      );
      const open = getOpenMockTasks(mock);
      const phase: MockAttempt['phase'] = open.length > 0 ? 'selfcheck' : 'done';
      const next: MockAttempt = {
        ...a,
        finishedAt: now,
        timeSpentSec: spent,
        phase,
      };
      let s: AppState = {
        ...prev,
        mocks: { attempts: { ...prev.mocks.attempts, [id]: next } },
        activity: touchActivity(prev.activity, now),
      };
      if (phase === 'done') {
        const res = scoreMock(mock, next);
        s = applyMockJournal(
          s,
          res.results.map((r) => ({ taskId: r.task.id, ok: r.score >= 1 })),
          id,
          now,
        );
      }
      return s;
    });
  }, [activeMockId]);

  const finishMockSelfCheck = useCallback(() => {
    if (!activeMockId) return;
    const id = activeMockId;
    setState((prev) => {
      const a = prev.mocks.attempts[id];
      const mock = getMock(id);
      if (!a || !mock) return prev;
      const now = Date.now();
      const next: MockAttempt = { ...a, phase: 'done' };
      let s: AppState = {
        ...prev,
        mocks: { attempts: { ...prev.mocks.attempts, [id]: next } },
        activity: touchActivity(prev.activity, now),
      };
      const res = scoreMock(mock, next);
      s = applyMockJournal(
        s,
        res.results.map((r) => ({ taskId: r.task.id, ok: r.score >= 1 })),
        id,
        now,
      );
      return s;
    });
  }, [activeMockId]);

  const retakeMock = useCallback(() => {
    if (activeMockId) startMock(activeMockId);
  }, [activeMockId, startMock]);

  // ───────────────────────────── Устный экзамен ─────────────────────────────

  const openOral = useCallback((origin: HubOrigin = 'welcome') => {
    setOralOrigin(origin);
    setScreen('oral');
  }, []);

  const saveOralAttempt = useCallback((attempt: OralAttempt) => {
    setState((prev) => ({
      ...prev,
      oral: { history: [...prev.oral.history, attempt] },
      activity: touchActivity(prev.activity),
    }));
  }, []);

  // ───────────────────────────── Сегодня и мастерство ─────────────────────────────

  const openToday = useCallback(() => {
    setScreen('today');
  }, []);

  const openMastery = useCallback((origin: 'today' | 'welcome' = 'today') => {
    setMasteryOrigin(origin);
    setScreen('mastery');
  }, []);

  const openMentor = useCallback((origin: HubOrigin = 'today') => {
    setMentorOrigin(origin);
    setScreen('mentor');
  }, []);

  const openReport = useCallback((origin: HubOrigin = 'today') => {
    setReportOrigin(origin);
    setScreen('report');
  }, []);

  const openSettings = useCallback((origin: HubOrigin = 'welcome') => {
    setSettingsOrigin(origin);
    setScreen('settings');
  }, []);

  const importState = useCallback((next: AppState) => {
    setState(next);
  }, []);

  const resetAll = useCallback(() => {
    void clearPhotos(TASKS.map((t) => t.id));
    setState(createInitialState());
    setScreen('welcome');
  }, []);

  const handleTodayAction = useCallback(
    (action: TodayAction) => {
      switch (action.type) {
        case 'diagnostic':
          goToDiagnosticFromTutor();
          break;
        case 'review':
          setQueueOrigin('today');
          startReviewSession(action.ids);
          break;
        case 'module-lesson':
          setTutorOrigin('today');
          openTutorModule(action.skillId);
          break;
        case 'module-practice':
          setTutorOrigin('today');
          openPracticeForModule(action.skillId);
          break;
        case 'task':
          setReviewSessionIds([action.taskId]);
          setPracticeReturn('today');
          setPracticeTaskId(action.taskId);
          setScreen('practice-run');
          break;
        case 'journal':
          openJournal('today');
          break;
        case 'mock':
          openMocks('today');
          break;
        case 'oral':
          openOral('today');
          break;
      }
    },
    [
      goToDiagnosticFromTutor,
      startReviewSession,
      openPracticeForModule,
      openJournal,
      openMocks,
      openOral,
    ],
  );

  const diag = state.diagnostic;
  const started = Boolean(diag.startedAt);

  // ───────────────────────────── Рендер экранов ─────────────────────────────

  if (screen === 'today') {
    return (
      <Today
        state={state}
        plan={todayPlan}
        backLabel="На главную"
        onBack={() => setScreen('welcome')}
        onAction={handleTodayAction}
        onOpenMastery={() => openMastery('today')}
        onOpenTutor={() => openTutor('today')}
        onOpenPractice={() => openPractice(null, 'today')}
        onOpenMentor={() => openMentor('today')}
        onOpenReport={() => openReport('today')}
        onOpenSettings={() => openSettings('today')}
        onImportState={importState}
        onResetAll={resetAll}
      />
    );
  }

  if (screen === 'settings') {
    return (
      <Settings
        backLabel={HUB_LABEL[settingsOrigin]}
        onBack={() => setScreen(settingsOrigin)}
      />
    );
  }

  if (screen === 'mentor') {
    return (
      <Mentor
        state={state}
        backLabel={HUB_LABEL[mentorOrigin]}
        onBack={() => setScreen(mentorOrigin)}
        onOpenSettings={() => openSettings(mentorOrigin)}
      />
    );
  }

  if (screen === 'report') {
    return (
      <Report
        state={state}
        backLabel={HUB_LABEL[reportOrigin]}
        onBack={() => setScreen(reportOrigin)}
      />
    );
  }

  if (screen === 'mastery') {
    return (
      <MasteryMap
        summary={mastery}
        now={Date.now()}
        backLabel={masteryOrigin === 'welcome' ? 'На главную' : 'К сегодня'}
        onBack={() => setScreen(masteryOrigin)}
        onOpenSkill={(skillId) => openPractice(skillId, 'mastery')}
        onOpenToday={() => setScreen('today')}
      />
    );
  }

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
      const list: Task[] = reviewSessionIds
        ? reviewSessionIds
            .map((id) => getAnalog(id))
            .filter((t): t is Task => Boolean(t))
        : filterAnalogs(practiceFilter);
      const idx = list.findIndex((t) => t.id === task.id);
      const next = idx >= 0 && idx + 1 < list.length ? list[idx + 1] : null;
      const exitLabel =
        practiceReturn === 'module'
          ? 'К модулю'
          : practiceReturn === 'review'
            ? 'К повторению'
            : practiceReturn === 'journal'
              ? 'К журналу'
              : practiceReturn === 'today'
                ? 'К сегодня'
                : 'К тренажёру';
      return (
        <PracticeRunner
          key={task.id}
          task={task}
          position={{ index: Math.max(0, idx), total: list.length }}
          nextTaskId={next?.id ?? null}
          exitLabel={exitLabel}
          onCheck={(correct, hintsUsed) =>
            recordPractice(task.id, correct, hintsUsed)
          }
          onReveal={(hintsUsed) => recordPractice(task.id, false, hintsUsed)}
          onNext={() => {
            if (next) showPracticeTask(next.id);
            else goPracticeReturn();
          }}
          onExit={goPracticeReturn}
          onReason={(reason) => handleSetReason(task.id, reason)}
        />
      );
    }
  }

  if (screen === 'review-queue') {
    return (
      <ReviewQueue
        items={state.review.items}
        now={Date.now()}
        backLabel={HUB_LABEL[queueOrigin]}
        onBack={() => setScreen(queueOrigin)}
        onStartReview={startReviewSession}
        onOpenPractice={() => openPractice(null, 'welcome')}
      />
    );
  }

  if (screen === 'journal') {
    return (
      <Journal
        entries={state.journal.entries}
        backLabel={HUB_LABEL[journalOrigin]}
        onBack={() => setScreen(journalOrigin)}
        onSetReason={handleSetReason}
        onToggleResolved={handleToggleResolved}
        onOpenDiagnosticTask={openDiagnosticFromJournal}
        onOpenAnalogTask={openAnalogFromJournal}
        onOpenMock={(mockId) => openMockExisting(mockId)}
        onOpenPractice={() => openPractice(null, 'welcome')}
      />
    );
  }

  if (screen === 'mocks') {
    return (
      <Mocks
        attempts={state.mocks.attempts}
        backLabel={HUB_LABEL[mocksOrigin]}
        onBack={() => setScreen(mocksOrigin)}
        onStartMock={startMock}
        onOpenMock={openMockExisting}
      />
    );
  }

  if (screen === 'mock') {
    const mock = activeMockId ? getMock(activeMockId) : undefined;
    const attempt = activeMockId
      ? state.mocks.attempts[activeMockId]
      : undefined;
    if (mock && attempt) {
      return (
        <MockScreen
          mock={mock}
          attempt={attempt}
          onChange={updateMockAttempt}
          onAbort={abortMock}
          onFinishExam={finishMockExam}
          onFinishSelfCheck={finishMockSelfCheck}
          onExitToList={() => setScreen('mocks')}
          onRetake={retakeMock}
        />
      );
    }
    return (
      <Mocks
        attempts={state.mocks.attempts}
        backLabel={HUB_LABEL[mocksOrigin]}
        onBack={() => setScreen(mocksOrigin)}
        onStartMock={startMock}
        onOpenMock={openMockExisting}
      />
    );
  }

  if (screen === 'oral') {
    return (
      <Oral
        history={state.oral.history}
        backLabel={HUB_LABEL[oralOrigin]}
        onBack={() => setScreen(oralOrigin)}
        onSaveAttempt={saveOralAttempt}
      />
    );
  }

  if (screen === 'tutor') {
    return (
      <Tutor
        state={state}
        plan={tutorPlan}
        backLabel={HUB_LABEL[tutorOrigin]}
        onBack={() => setScreen(tutorOrigin)}
        onOpenModule={openTutorModule}
        onContinue={continueTutor}
        onStartPractice={(skillId) => openPracticeForModule(skillId)}
        onOpenPrint={() => setScreen('print')}
        onDiagnostic={goToDiagnosticFromTutor}
        onOpenMocks={() => openMocks('tutor')}
        onOpenOral={() => openOral('tutor')}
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

  // ───────────────────────────── Диагностика: экраны ─────────────────────────────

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
        onReview={() => {
          setReviewFocusTaskId(null);
          setScreen('review');
        }}
        onPlan={() => setScreen('plan')}
        onHome={() => setScreen('welcome')}
        onPractice={() => openPractice(null, 'results')}
        onPracticeSkill={(skillId) => openPractice(skillId, 'results')}
        onTutor={() => openTutor('results')}
        onMocks={() => openMocks('results')}
      />
    );
  }

  if (diag.completed && screen === 'review') {
    return (
      <Review
        key={reviewFocusTaskId ?? 'review-default'}
        state={state}
        result={result}
        initialTaskId={reviewFocusTaskId}
        onSelfCheck={setSelfCheck}
        onBack={() => {
          setReviewFocusTaskId(null);
          setScreen('results');
        }}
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
        onReview={() => {
          setReviewFocusTaskId(null);
          setScreen('review');
        }}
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
      onOpenReview={() => {
        setReviewFocusTaskId(null);
        setScreen('review');
      }}
      onOpenPlan={() => setScreen('plan')}
      onOpenPractice={() => openPractice(null, 'welcome')}
      onOpenTutor={() => openTutor('welcome')}
      onOpenMocks={() => openMocks('welcome')}
      onOpenOral={() => openOral('welcome')}
      onOpenReviewQueue={() => openReviewQueue('welcome')}
      onOpenJournal={() => openJournal('welcome')}
      onOpenToday={openToday}
      onOpenMastery={() => openMastery('welcome')}
      onOpenMentor={() => openMentor('welcome')}
      onOpenReport={() => openReport('welcome')}
      onOpenSettings={() => openSettings('welcome')}
      onResetDiagnostic={resetDiagnostic}
      onProfileChange={updateProfile}
    />
  );
}
