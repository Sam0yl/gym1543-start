import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Onboarding } from './components/Onboarding';
import { ReminderHost } from './components/ReminderHost';
import { applyUpdate, UPDATE_AVAILABLE_EVENT } from './lib/pwa';
import type { Route } from './lib/router';
import { buildHash, parseHash } from './lib/router';
import { BreakScreen } from './components/BreakScreen';
import { Runner } from './components/Runner';
import { SelfCheck } from './components/SelfCheck';
import { Welcome } from './components/Welcome';

// Тяжёлые экраны загружаются по требованию (code splitting), чтобы старт был быстрым
const Admission = lazy(() => import('./components/Admission').then((m) => ({ default: m.Admission })));
const Dynamics = lazy(() => import('./components/Dynamics').then((m) => ({ default: m.Dynamics })));
const ExamPlan = lazy(() => import('./components/ExamPlan').then((m) => ({ default: m.ExamPlan })));
const ExamHub = lazy(() => import('./components/ExamHub').then((m) => ({ default: m.ExamHub })));
const LearnHub = lazy(() => import('./components/LearnHub').then((m) => ({ default: m.LearnHub })));
const MoreHub = lazy(() => import('./components/MoreHub').then((m) => ({ default: m.MoreHub })));
const ProgressHub = lazy(() => import('./components/ProgressHub').then((m) => ({ default: m.ProgressHub })));
const Journal = lazy(() => import('./components/Journal').then((m) => ({ default: m.Journal })));
const Parent = lazy(() => import('./components/Parent').then((m) => ({ default: m.Parent })));
const MasteryMap = lazy(() => import('./components/MasteryMap').then((m) => ({ default: m.MasteryMap })));
const Mentor = lazy(() => import('./components/Mentor').then((m) => ({ default: m.Mentor })));
const Mocks = lazy(() => import('./components/Mocks').then((m) => ({ default: m.Mocks })));
const MockScreen = lazy(() => import('./components/MockScreen').then((m) => ({ default: m.MockScreen })));
const ModuleScreen = lazy(() => import('./components/ModuleScreen').then((m) => ({ default: m.ModuleScreen })));
const Today = lazy(() => import('./components/Today').then((m) => ({ default: m.Today })));
const Oral = lazy(() => import('./components/Oral').then((m) => ({ default: m.Oral })));
const Plan = lazy(() => import('./components/Plan').then((m) => ({ default: m.Plan })));
const Practice = lazy(() => import('./components/Practice').then((m) => ({ default: m.Practice })));
const PracticeRunner = lazy(() => import('./components/PracticeRunner').then((m) => ({ default: m.PracticeRunner })));
const PrintPlan = lazy(() => import('./components/PrintPlan').then((m) => ({ default: m.PrintPlan })));
const Report = lazy(() => import('./components/Report').then((m) => ({ default: m.Report })));
const Results = lazy(() => import('./components/Results').then((m) => ({ default: m.Results })));
const Review = lazy(() => import('./components/Review').then((m) => ({ default: m.Review })));
const Russian = lazy(() => import('./components/Russian').then((m) => ({ default: m.Russian })));
const Search = lazy(() => import('./components/Search').then((m) => ({ default: m.Search })));
const Settings = lazy(() => import('./components/Settings').then((m) => ({ default: m.Settings })));
const Theory = lazy(() => import('./components/Theory').then((m) => ({ default: m.Theory })));
const ReviewQueue = lazy(() => import('./components/ReviewQueue').then((m) => ({ default: m.ReviewQueue })));
const Tutor = lazy(() => import('./components/Tutor').then((m) => ({ default: m.Tutor })));
import { ANALOG_TASKS, filterAnalogs, getAnalog } from './data/analogs';
import type { PracticeFilter } from './data/analogs';
import { getMock, MOCKS } from './data/mocks';
import { ORAL_TICKETS } from './data/oral';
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
import { pickNextTask } from './lib/adaptive';
import { daysUntilExam } from './lib/examPlan';
import { clearHistory, recordMockHistory, recordPracticeHistory } from './lib/history';
import { markLocalChange } from './lib/sync';
import { setJournalReason, toggleJournalResolved } from './lib/journal';
import { computeMastery } from './lib/mastery';
import { getOpenMockTasks, scoreMock } from './lib/mock';
import { clearPhotos } from './lib/photos';
import {
  applyDiagnosticJournal,
  applyMockJournal,
  applyPracticeResult,
} from './lib/progress';
import {
  createProfileMeta,
  getActiveProfileId,
  listProfiles,
  removeProfileMeta,
  setActiveProfileId,
} from './lib/profiles';
import { computeResult } from './lib/score';
import { createInitialState, loadState, loadStateForProfile, saveState } from './lib/storage';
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
  | 'settings'
  | 'russian'
  | 'theory'
  | 'exam'
  | 'parent'
  | 'search'
  | 'admission'
  | 'hub-learn'
  | 'hub-exam'
  | 'hub-progress'
  | 'hub-more'
  | 'dynamics';

type PracticeListBack = 'welcome' | 'results' | 'review' | 'plan' | 'today' | 'mastery' | 'learn';
type PracticeReturn = 'practice' | 'module' | 'review' | 'journal' | 'today';
type HubOrigin = 'welcome' | 'tutor' | 'results' | 'today' | 'learn' | 'exam' | 'progress' | 'more';

const BACK_LABEL: Record<PracticeListBack, string> = {
  welcome: 'На главную',
  results: 'К результатам',
  review: 'К разбору',
  plan: 'К плану',
  today: 'К сегодня',
  mastery: 'К карте навыков',
  learn: 'К учёбе',
};

const HUB_LABEL: Record<HubOrigin, string> = {
  welcome: 'На главную',
  tutor: 'К плану',
  results: 'К результатам',
  today: 'К сегодня',
  learn: 'К учёбе',
  exam: 'К экзамену',
  progress: 'К прогрессу',
  more: 'К меню',
};

function screenFor(origin: string): Screen {
  if (origin === 'learn') return 'hub-learn';
  if (origin === 'exam') return 'hub-exam';
  if (origin === 'progress') return 'hub-progress';
  if (origin === 'more') return 'hub-more';
  return origin as Screen;
}

function AppInner() {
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
  const [masteryOrigin, setMasteryOrigin] = useState<HubOrigin>('today');
  const [dynamicsOrigin, setDynamicsOrigin] = useState<HubOrigin>('progress');
  const [mentorOrigin, setMentorOrigin] = useState<HubOrigin>('today');
  const [mentorTaskId, setMentorTaskId] = useState<string | null>(null);
  const [reportOrigin, setReportOrigin] = useState<HubOrigin>('today');
  const [settingsOrigin, setSettingsOrigin] = useState<HubOrigin>('welcome');
  const [russianOrigin, setRussianOrigin] = useState<HubOrigin>('welcome');
  const [theoryOrigin, setTheoryOrigin] = useState<HubOrigin>('welcome');
  const [examOrigin, setExamOrigin] = useState<HubOrigin>('welcome');
  const [parentOrigin, setParentOrigin] = useState<HubOrigin>('welcome');
  const [searchOrigin, setSearchOrigin] = useState<HubOrigin>('welcome');
  const [admissionOrigin, setAdmissionOrigin] = useState<HubOrigin>('welcome');
  const [activeProfileId, setActiveProfileIdState] = useState(() => getActiveProfileId());
  const [, setProfilesTick] = useState(0);
  const [timedMode, setTimedMode] = useState(() => {
    try {
      return localStorage.getItem('gym1543-start:timing-mode') === '1';
    } catch {
      return false;
    }
  });
  const toggleTimedMode = useCallback(() => {
    setTimedMode((v) => {
      const next = !v;
      try {
        localStorage.setItem('gym1543-start:timing-mode', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);
  const [updateReady, setUpdateReady] = useState(false);
  const suppressPushRef = useRef(false);
  const diagCompletedRef = useRef(state.diagnostic.completed);
  diagCompletedRef.current = state.diagnostic.completed;

  // Отмечаем время последнего локального изменения для предупреждения о конфликте облака
  useEffect(() => {
    markLocalChange();
  }, [state]);

  // Завершённые пробники попадают в дневную историю «Динамики» (с дедупликацией)
  useEffect(() => {
    for (const m of MOCKS) {
      const a = state.mocks.attempts[m.id];
      if (!a || a.phase !== 'done' || !a.finishedAt) continue;
      const res = scoreMock(m, a);
      recordMockHistory({
        key: `${m.id}:${a.finishedAt}`,
        at: a.finishedAt,
        mockId: m.id,
        title: m.title,
        score: res.score,
        max: res.max,
        pct: res.pct,
        timeSec: a.timeSpentSec,
      });
    }
  }, [state.mocks.attempts]);

  // После диагностики главный экран — «Сегодня»
  useEffect(() => {
    if (state.diagnostic.completed && screen === 'welcome') {
      setScreen('today');
    }
  }, [state.diagnostic.completed, screen]);

  // ── Плашка «Доступна новая версия» (безопасное обновление PWA) ──
  useEffect(() => {
    const onUpdate = () => setUpdateReady(true);
    window.addEventListener(UPDATE_AVAILABLE_EVENT, onUpdate);
    return () => window.removeEventListener(UPDATE_AVAILABLE_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    if (!updateReady) return;
    const el = document.createElement('div');
    el.className = 'update-banner';
    el.setAttribute('role', 'status');
    const text = document.createElement('span');
    text.textContent = 'Доступна новая версия приложения';
    const btn = document.createElement('button');
    btn.className = 'btn btn-primary btn-sm';
    btn.textContent = 'Обновить';
    btn.addEventListener('click', () => applyUpdate());
    const later = document.createElement('button');
    later.className = 'btn btn-ghost btn-sm';
    later.textContent = 'Позже';
    later.addEventListener('click', () => el.remove());
    el.append(text, btn, later);
    document.body.appendChild(el);
    return () => el.remove();
  }, [updateReady]);

  // ── Hash-роутинг: deep links, «Назад» браузера, восстановление экрана ──
  const applyRoute = useCallback((r: Route) => {
    switch (r.screen) {
      case 'practice-run': {
        if (r.param && getAnalog(r.param)) {
          setReviewSessionIds(null);
          setPracticeReturn('practice');
          setPracticeTaskId(r.param);
          setPracticeListBack('welcome');
          setScreen('practice-run');
        }
        break;
      }
      case 'module': {
        if (r.param) {
          setActiveModuleSkill(r.param);
          setScreen('module');
        }
        break;
      }
      case 'mock': {
        if (r.param) {
          setActiveMockId(r.param);
          setScreen('mock');
        }
        break;
      }
      case 'mentor': {
        setMentorTaskId(r.param ?? null);
        setMentorOrigin('welcome');
        setScreen('mentor');
        break;
      }
      case 'results':
      case 'review':
      case 'plan': {
        if (diagCompletedRef.current) setScreen(r.screen);
        else setScreen('welcome');
        break;
      }
      default:
        if (r.screen === 'welcome' && diagCompletedRef.current) setScreen('today');
        else setScreen(r.screen as Screen);
    }
  }, []);

  useEffect(() => {
    const onPop = () => {
      const r = parseHash(window.location.hash);
      if (!r) return;
      suppressPushRef.current = true;
      applyRoute(r);
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('hashchange', onPop);
    const initial = parseHash(window.location.hash);
    if (initial) {
      suppressPushRef.current = true;
      applyRoute(initial);
    }
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('hashchange', onPop);
    };
  }, [applyRoute]);

  useEffect(() => {
    const next = buildHash({
      screen,
      taskId: practiceTaskId,
      moduleSkill: activeModuleSkill,
      mockId: activeMockId,
      mentorTaskId,
    });
    if (window.location.hash !== next) {
      if (suppressPushRef.current) {
        window.history.replaceState(null, '', next);
      } else {
        window.history.pushState(null, '', next);
      }
    }
    suppressPushRef.current = false;
  }, [screen, practiceTaskId, activeModuleSkill, activeMockId, mentorTaskId]);

  useEffect(() => {
    saveState(state, activeProfileId);
  }, [state, activeProfileId]);

  useEffect(() => {
    window.scrollTo(0, 0);
    // Доступность: анонс смены экрана обновляем сразу, фокус и skip-link — после отрисовки
    const announcer = document.getElementById('route-announcer');
    if (announcer) announcer.textContent = document.querySelector('h1')?.textContent ?? '';
    const raf = window.requestAnimationFrame(() => {
      const main = document.querySelector('main');
      if (main) {
        if (!main.id) main.id = 'main';
        main.setAttribute('tabindex', '-1');
        if (document.activeElement === document.body) main.focus({ preventScroll: true });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [
    screen,
    practiceTaskId,
    activeModuleSkill,
    activeMockId,
    reviewFocusTaskId,
    state.diagnostic.completed,
    state.diagnostic.startedAt,
    state.profile.name,
  ]);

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
  const adaptivePick = useMemo(() => pickNextTask(state), [state]);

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
    setScreen(screenFor(practiceListBack));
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
      recordPracticeHistory(correct, hintsUsed);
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

  const openMastery = useCallback((origin: HubOrigin = 'today') => {
    setMasteryOrigin(origin);
    setScreen('mastery');
  }, []);

  const openDynamics = useCallback((origin: HubOrigin = 'progress') => {
    setDynamicsOrigin(origin);
    setScreen('dynamics');
  }, []);

  const navigateTab = useCallback((tab: 'today' | 'learn' | 'exam' | 'progress' | 'more') => {
    setScreen(tab === 'today' ? 'today' : (`hub-${tab}` as Screen));
  }, []);

  const openMentor = useCallback((origin: HubOrigin = 'today', taskId: string | null = null) => {
    setMentorOrigin(origin);
    setMentorTaskId(taskId);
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

  const openRussian = useCallback((origin: HubOrigin = 'welcome') => {
    setRussianOrigin(origin);
    setScreen('russian');
  }, []);

  const openTheory = useCallback((origin: HubOrigin = 'welcome') => {
    setTheoryOrigin(origin);
    setScreen('theory');
  }, []);

  const openExam = useCallback((origin: HubOrigin = 'welcome') => {
    setExamOrigin(origin);
    setScreen('exam');
  }, []);

  const openParent = useCallback((origin: HubOrigin = 'welcome') => {
    setParentOrigin(origin);
    setScreen('parent');
  }, []);

  const openSearch = useCallback((origin: HubOrigin = 'welcome') => {
    setSearchOrigin(origin);
    setScreen('search');
  }, []);

  const openAdmission = useCallback((origin: HubOrigin = 'welcome') => {
    setAdmissionOrigin(origin);
    setScreen('admission');
  }, []);

  const openSearchTask = useCallback((taskId: string) => {
    if (getAnalog(taskId)) {
      setReviewSessionIds([taskId]);
      setPracticeReturn('practice');
      setPracticeTaskId(taskId);
      setPracticeListBack('welcome');
      setScreen('practice-run');
    } else {
      openMentor('welcome', taskId);
    }
  }, [openMentor]);

  const openSearchLesson = useCallback(
    (skillId: string) => {
      if (tutorPlan.modules.some((m) => m.skillId === skillId)) {
        setTutorOrigin('welcome');
        openTutorModule(skillId);
      } else {
        openPractice(skillId, 'welcome');
      }
    },
    [tutorPlan.modules, openTutorModule, openPractice],
  );

  const resetTransient = useCallback(() => {
    setPracticeTaskId(null);
    setActiveModuleSkill(null);
    setActiveMockId(null);
    setMentorTaskId(null);
    setReviewSessionIds(null);
    setPracticeReturn('practice');
  }, []);

  const switchProfile = useCallback(
    (id: string) => {
      saveState(state, activeProfileId);
      setActiveProfileId(id);
      setActiveProfileIdState(id);
      const next = loadStateForProfile(id);
      setState(next);
      resetTransient();
      setScreen('parent');
    },
    [state, activeProfileId, resetTransient],
  );

  const createProfile = useCallback(
    (name: string) => {
      const meta = createProfileMeta(name);
      const initial = createInitialState();
      initial.profile.name = name.trim();
      saveState(initial, meta.id);
      saveState(state, activeProfileId);
      setActiveProfileId(meta.id);
      setActiveProfileIdState(meta.id);
      setState(initial);
      resetTransient();
      setProfilesTick((t) => t + 1);
      setScreen('parent');
    },
    [state, activeProfileId, resetTransient],
  );

  const deleteProfile = useCallback(
    (id: string) => {
      removeProfileMeta(id);
      if (id === activeProfileId) {
        setActiveProfileId('default');
        setActiveProfileIdState('default');
        setState(loadStateForProfile('default'));
        resetTransient();
      }
      setProfilesTick((t) => t + 1);
      setScreen('parent');
    },
    [activeProfileId, resetTransient],
  );

  const importState = useCallback(
    (next: AppState) => {
      // Дополнительные данные (профили, настройки) уже применены из резервной копии
      setActiveProfileIdState(getActiveProfileId());
      setState(next);
      resetTransient();
      setProfilesTick((t) => t + 1);
    },
    [resetTransient],
  );

  const resetAll = useCallback(() => {
    void clearPhotos(TASKS.map((t) => t.id));
    clearHistory();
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
        onAction={handleTodayAction}
        onNavigate={navigateTab}
        onOpenSettings={() => openSettings('today')}
      />
    );
  }

  if (screen === 'hub-learn') {
    return (
      <LearnHub
        solvedAnalogs={ANALOG_TASKS.filter((t) => state.practice.attempts[t.id]?.solved).length}
        totalAnalogs={ANALOG_TASKS.length}
        planDone={tutorPlan.doneCount}
        planTotal={tutorPlan.total}
        currentModuleTitle={tutorPlan.current?.lesson.title ?? null}
        theoryMastered={(() => {
          try {
            const t = JSON.parse(localStorage.getItem('gym1543-start:theory') || '{}') as Record<string, { mastered?: boolean }>;
            return Object.values(t).filter((v) => v && v.mastered).length;
          } catch {
            return 0;
          }
        })()}
        dictationsDone={(() => {
          try {
            const r = JSON.parse(localStorage.getItem('gym1543-start:russian') || '{}') as { dictations?: Record<string, unknown> };
            return r.dictations ? Object.keys(r.dictations).length : 0;
          } catch {
            return 0;
          }
        })()}
        onOpenTutor={() => openTutor('learn')}
        onOpenPractice={() => openPractice(null, 'learn')}
        onOpenTheory={() => openTheory('learn')}
        onOpenRussian={() => openRussian('learn')}
        onOpenSettings={() => openSettings('learn')}
        onNavigate={navigateTab}
      />
    );
  }

  if (screen === 'hub-exam') {
    return (
      <ExamHub
        daysLeft={daysUntilExam(state.profile.examDate)}
        mocksCount={MOCKS.length}
        oralCount={ORAL_TICKETS.length}
        onOpenMocks={() => openMocks('exam')}
        onOpenOral={() => openOral('exam')}
        onOpenExamPlan={() => openExam('exam')}
        onOpenAdmission={() => openAdmission('exam')}
        onOpenSettings={() => openSettings('exam')}
        onNavigate={navigateTab}
      />
    );
  }

  if (screen === 'hub-progress') {
    return (
      <ProgressHub
        state={state}
        masteryAvg={mastery.average}
        onOpenDynamics={() => openDynamics('progress')}
        onOpenMastery={() => openMastery('progress')}
        onOpenReviewQueue={() => openReviewQueue('progress')}
        onOpenJournal={() => openJournal('progress')}
        onOpenReport={() => openReport('progress')}
        onOpenResults={() => setScreen('results')}
        onOpenReview={() => {
          setReviewFocusTaskId(null);
          setScreen('review');
        }}
        onOpenSettings={() => openSettings('progress')}
        onNavigate={navigateTab}
      />
    );
  }

  if (screen === 'hub-more') {
    return (
      <MoreHub
        state={state}
        onOpenMentor={() => openMentor('more')}
        onOpenParent={() => openParent('more')}
        onOpenSearch={() => openSearch('more')}
        onOpenSettings={() => openSettings('more')}
        onImportState={importState}
        onResetAll={resetAll}
        onNavigate={navigateTab}
      />
    );
  }

  if (screen === 'dynamics') {
    return (
      <Dynamics
        state={state}
        backLabel={HUB_LABEL[dynamicsOrigin]}
        onBack={() => setScreen(screenFor(dynamicsOrigin))}
        onOpenTutor={() => openTutor('progress')}
        onOpenReport={() => openReport('progress')}
      />
    );
  }

  if (screen === 'exam') {
    return (
      <ExamPlan
        state={state}
        onUpdateProfile={updateProfile}
        onOpenMocks={() => openMocks('today')}
        onOpenOral={() => openOral('today')}
        onOpenToday={openToday}
        onOpenAdmission={() => openAdmission('today')}
        backLabel={HUB_LABEL[examOrigin]}
        onBack={() => setScreen(screenFor(examOrigin))}
      />
    );
  }

  if (screen === 'parent') {
    return (
      <Parent
        state={state}
        profiles={listProfiles()}
        activeProfileId={activeProfileId}
        onSwitchProfile={switchProfile}
        onCreateProfile={createProfile}
        onDeleteProfile={deleteProfile}
        onOpenReport={() => openReport('today')}
        onOpenSettings={() => openSettings('today')}
        onOpenToday={openToday}
        backLabel={HUB_LABEL[parentOrigin]}
        onBack={() => setScreen(screenFor(parentOrigin))}
      />
    );
  }

  if (screen === 'russian') {
    return (
      <Russian
        backLabel={HUB_LABEL[russianOrigin]}
        onBack={() => setScreen(screenFor(russianOrigin))}
      />
    );
  }

  if (screen === 'theory') {
    return (
      <Theory
        backLabel={HUB_LABEL[theoryOrigin]}
        onBack={() => setScreen(screenFor(theoryOrigin))}
      />
    );
  }

  if (screen === 'settings') {
    return (
      <Settings
        backLabel={HUB_LABEL[settingsOrigin]}
        onBack={() => setScreen(screenFor(settingsOrigin))}
      />
    );
  }

  if (screen === 'admission') {
    return (
      <Admission
        backLabel={HUB_LABEL[admissionOrigin]}
        onBack={() => setScreen(screenFor(admissionOrigin))}
      />
    );
  }

  if (screen === 'search') {
    return (
      <Search
        onOpenTask={openSearchTask}
        onOpenLesson={openSearchLesson}
        onOpenTheory={() => openTheory('welcome')}
        onOpenRussian={() => openRussian('welcome')}
        backLabel={HUB_LABEL[searchOrigin]}
        onBack={() => setScreen(screenFor(searchOrigin))}
      />
    );
  }

  if (screen === 'mentor') {
    return (
      <Mentor
        state={state}
        backLabel={HUB_LABEL[mentorOrigin]}
        onBack={() => setScreen(screenFor(mentorOrigin))}
        onOpenSettings={() => openSettings(mentorOrigin)}
        initialTaskId={mentorTaskId}
      />
    );
  }

  if (screen === 'report') {
    return (
      <Report
        state={state}
        backLabel={HUB_LABEL[reportOrigin]}
        onBack={() => setScreen(screenFor(reportOrigin))}
      />
    );
  }

  if (screen === 'mastery') {
    return (
      <MasteryMap
        summary={mastery}
        now={Date.now()}
        backLabel={HUB_LABEL[masteryOrigin]}
        onBack={() => setScreen(screenFor(masteryOrigin))}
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
        nextPick={adaptivePick}
        timedMode={timedMode}
        onToggleTimed={toggleTimedMode}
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
          timeLimitSec={timedMode ? 300 : null}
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
        onBack={() => setScreen(screenFor(queueOrigin))}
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
        onBack={() => setScreen(screenFor(journalOrigin))}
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
        onBack={() => setScreen(screenFor(mocksOrigin))}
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
        onBack={() => setScreen(screenFor(mocksOrigin))}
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
        onBack={() => setScreen(screenFor(oralOrigin))}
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
        onBack={() => setScreen(screenFor(tutorOrigin))}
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
        onHome={() => setScreen('today')}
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
      onOpenRussian={() => openRussian('welcome')}
      onOpenTheory={() => openTheory('welcome')}
      onOpenExam={() => openExam('welcome')}
      onOpenParent={() => openParent('welcome')}
      onOpenSearch={() => openSearch('welcome')}
      onOpenAdmission={() => openAdmission('welcome')}
      onResetDiagnostic={resetDiagnostic}
      onProfileChange={updateProfile}
    />
  );
}

/** Онбординг первого запуска: показывается поверх любого экрана, пока не закрыт. */
function OnboardingGate({ children }: { children: ReactNode }) {
  const [tour, setTour] = useState(() => {
    try {
      return !localStorage.getItem('gym1543-start:onboarded');
    } catch {
      return false;
    }
  });
  useEffect(() => {
    const show = () => setTour(true);
    window.addEventListener('gym1543:show-onboarding', show);
    return () => window.removeEventListener('gym1543:show-onboarding', show);
  }, []);
  function closeTour() {
    try {
      localStorage.setItem('gym1543-start:onboarded', '1');
    } catch {
      // ignore
    }
    setTour(false);
  }
  return (
    <>
      {children}
      {tour && <Onboarding onClose={closeTour} />}
      <ReminderHost />
    </>
  );
}

/** Корневой Suspense: ленивые экраны показывают заглушку, пока грузится чанк. */
export default function App() {
  return (
    <Suspense
      fallback={
        <div className="screen">
          <main className="container narrow">
            <p className="muted">Загрузка…</p>
          </main>
        </div>
      }
    >
      <OnboardingGate>
        <AppInner />
      </OnboardingGate>
    </Suspense>
  );
}
