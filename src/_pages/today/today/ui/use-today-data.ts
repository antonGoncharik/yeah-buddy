"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import type { DayWithMeals, MacroGoals, RecipeLine } from "@/entities/day";
import {
  calendarToday,
  daysUrl,
  readAccountAgeDays,
  readCalendarToday,
  readCopyDays,
  readDay,
  readEarlyHabit,
  readEarlyHabitSnapshot,
  readEnergyGoal,
  readEnergyGoalHint,
  readGymEnabled,
  readHabitBridge,
  readHabitBridgeSnapshot,
  readLastBodyWeight,
  readLastBodyWeightDate,
  readLastWaist,
  readLastWaistDate,
  readMacroGoals,
  readMealTemplateFillPromptDismissed,
  readNamedMeals,
  readPriorFoodLogDays,
  readPriorProteinHits,
  readRecipes,
  readRetentionTail,
  readReviewReady,
  readWeightSteady,
  readYesterdayExists,
  readYesterdayMealTypes,
  rememberDay,
  subscribeDayCache,
} from "@/entities/day";
import type {
  CopyDayHint,
  EnergyGoalOffer,
  MealType,
  NamedMealHint,
} from "@/entities/nutrition";
import type {
  EarlyHabitSnapshot,
  HabitBridgeSnapshot,
} from "@/entities/retention";
import { prefetchGymCache } from "@/entities/workout";
import { cachedGet, peekJson } from "@/shared/api";
import { useFirstLoad } from "@/shared/lib/core";

function sessionsUrl(date: string): string {
  return `/api/sessions?date=${encodeURIComponent(date)}`;
}

export function useTodayData(date: string, onLoadStart?: () => void) {
  const [serverToday, setServerToday] = useState<string | null>(null);
  const today = serverToday ?? calendarToday();
  const [day, setDay] = useState<DayWithMeals | null>(null);
  const [yesterdayExists, setYesterdayExists] = useState(false);
  const [yesterdayMealTypes, setYesterdayMealTypes] = useState<MealType[]>([]);
  const [copyDays, setCopyDays] = useState<CopyDayHint[]>([]);
  const [namedMeals, setNamedMeals] = useState<NamedMealHint[]>([]);
  const [recipes, setRecipes] = useState<{
    rest: RecipeLine[];
    training: RecipeLine[];
  }>({ rest: [], training: [] });
  const [lastBodyWeight, setLastBodyWeight] = useState<number | null>(null);
  const [lastBodyWeightDate, setLastBodyWeightDate] = useState<string | null>(
    null,
  );
  const [lastWaist, setLastWaist] = useState<number | null>(null);
  const [lastWaistDate, setLastWaistDate] = useState<string | null>(null);
  const [accountAgeDays, setAccountAgeDays] = useState<number | null>(null);
  const [goals, setGoals] = useState<MacroGoals>(() => readMacroGoals(null));
  const [weightSteady, setWeightSteady] = useState(false);
  const [priorProteinHits, setPriorProteinHits] = useState(0);
  const [reviewReady, setReviewReady] = useState(false);
  const [retentionTail, setRetentionTail] = useState(false);
  const [earlyHabit, setEarlyHabit] = useState(false);
  const [earlyHabitSnapshot, setEarlyHabitSnapshot] =
    useState<EarlyHabitSnapshot | null>(null);
  const [priorFoodLogDays, setPriorFoodLogDays] = useState(0);
  const [habitBridge, setHabitBridge] = useState(false);
  const [habitBridgeSnapshot, setHabitBridgeSnapshot] =
    useState<HabitBridgeSnapshot | null>(null);
  const [mealTemplateFillPromptDismissed, setMealTemplateFillPromptDismissed] =
    useState(false);
  const [energyGoal, setEnergyGoal] = useState<EnergyGoalOffer | null>(null);
  const [energyGoalHint, setEnergyGoalHint] = useState<string | null>(null);
  const [gymEnabled, setGymEnabled] = useState(true);
  const [workoutState, setWorkoutState] = useState<unknown>(null);
  const [sessionSettled, setSessionSettled] = useState(
    () => peekJson(sessionsUrl(date)) != null,
  );
  const { loading, begin, done, reset } = useFirstLoad();
  const [loadError, setLoadError] = useState(false);
  const [loadedDate, setLoadedDate] = useState<string | null>(null);
  const dateRef = useRef(date);
  dateRef.current = date;

  const applyDayPayload = useCallback(
    (requestedDate: string, data: unknown) => {
      if (dateRef.current !== requestedDate) {
        return true;
      }
      const nextToday = readCalendarToday(data);
      if (nextToday) {
        setServerToday((current) =>
          current == null || nextToday >= current ? nextToday : current,
        );
      }
      setDay(rememberDay(requestedDate, readDay(data)));
      setYesterdayExists(readYesterdayExists(data));
      setYesterdayMealTypes(readYesterdayMealTypes(data));
      setCopyDays(readCopyDays(data));
      setNamedMeals(readNamedMeals(data));
      setRecipes(readRecipes(data));
      setLastBodyWeight(readLastBodyWeight(data));
      setLastBodyWeightDate(readLastBodyWeightDate(data));
      setLastWaist(readLastWaist(data));
      setLastWaistDate(readLastWaistDate(data));
      setAccountAgeDays(readAccountAgeDays(data));
      setGoals(readMacroGoals(data));
      setWeightSteady(readWeightSteady(data));
      setPriorProteinHits(readPriorProteinHits(data));
      setReviewReady(readReviewReady(data));
      setRetentionTail(readRetentionTail(data));
      setEarlyHabit(readEarlyHabit(data));
      setEarlyHabitSnapshot(readEarlyHabitSnapshot(data));
      setPriorFoodLogDays(readPriorFoodLogDays(data));
      setHabitBridge(readHabitBridge(data));
      setHabitBridgeSnapshot(readHabitBridgeSnapshot(data));
      setMealTemplateFillPromptDismissed(
        readMealTemplateFillPromptDismissed(data),
      );
      setEnergyGoal(readEnergyGoal(data));
      setEnergyGoalHint(readEnergyGoalHint(data));
      setGymEnabled(readGymEnabled(data));
      setLoadedDate(requestedDate);
      return true;
    },
    [],
  );

  const cached = loadedDate === date ? null : peekJson(daysUrl(date));
  const contentReady = loadedDate === date || cached != null;
  const viewDay = cached != null ? readDay(cached) : day;
  const shownDay = contentReady && viewDay?.date === date ? viewDay : null;

  const load = useCallback(async () => {
    const requestedDate = date;
    setLoadError(false);
    onLoadStart?.();
    const dayUrl = daysUrl(requestedDate);
    const sessionUrl = sessionsUrl(requestedDate);
    const stillCurrent = () => dateRef.current === requestedDate;
    const showCached = () => {
      if (stillCurrent()) {
        done(true);
      }
    };
    const cachedDay = peekJson(dayUrl);
    const cachedGym =
      cachedDay != null ? readGymEnabled(cachedDay) : gymEnabled;
    if (cachedDay != null || (cachedGym && peekJson(sessionUrl) != null)) {
      showCached();
    } else {
      begin();
    }

    const [dayOk, sessionLoaded] = await Promise.all([
      cachedGet(
        dayUrl,
        (data) => applyDayPayload(requestedDate, data),
        showCached,
      ).then(
        () => true,
        () => false,
      ),
      cachedGet(
        sessionUrl,
        (data) => {
          if (!stillCurrent()) {
            return true;
          }
          setWorkoutState(data);
          setSessionSettled(true);
          return true;
        },
        showCached,
      ).then(
        () => {
          if (stillCurrent()) {
            setSessionSettled(true);
          }
          return true;
        },
        () => {
          if (stillCurrent()) {
            setWorkoutState({ session: null, scheduled_training: false });
            setSessionSettled(true);
          }
          return false;
        },
      ),
    ]);

    if (!stillCurrent()) {
      return;
    }

    const gymOn = readGymEnabled(peekJson(dayUrl));
    if (!gymOn) {
      setWorkoutState(null);
      setSessionSettled(true);
    }
    const sessionOk = gymOn ? sessionLoaded : true;
    const results = [dayOk, sessionOk];

    if (!results.some((ok) => ok)) {
      setLoadError(true);
      setLoadedDate(requestedDate);
      done(false);
      return;
    }

    setLoadedDate(requestedDate);
    done(true);
    const latestGym = readGymEnabled(peekJson(dayUrl));
    if (latestGym) {
      prefetchGymCache();
    }
  }, [applyDayPayload, begin, date, done, gymEnabled, onLoadStart]);

  useLayoutEffect(() => {
    if (date.length > 0) {
      reset();
    }
    const payload = peekJson(daysUrl(date));
    const session = peekJson(sessionsUrl(date));
    const gymOn = payload == null ? true : readGymEnabled(payload);
    setSessionSettled(session != null || (payload != null && !gymOn));
    if (payload != null) {
      applyDayPayload(date, payload);
      setWorkoutState(session);
      return;
    }
    setLoadError(false);
    setDay(null);
    setYesterdayExists(false);
    setYesterdayMealTypes([]);
    setCopyDays([]);
    setLastBodyWeight(null);
    setLastBodyWeightDate(null);
    setLastWaist(null);
    setLastWaistDate(null);
    setAccountAgeDays(null);
    setGoals(readMacroGoals(null));
    setWeightSteady(false);
    setPriorProteinHits(0);
    setReviewReady(false);
    setRetentionTail(false);
    setEarlyHabit(false);
    setEarlyHabitSnapshot(null);
    setPriorFoodLogDays(0);
    setEnergyGoal(null);
    setEnergyGoalHint(null);
    setGymEnabled(true);
    setWorkoutState(null);
  }, [applyDayPayload, date, reset]);

  useEffect(() => {
    return subscribeDayCache((changed, next) => {
      if (changed !== dateRef.current) {
        return;
      }
      setDay(next);
    });
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const cachedSession = cached != null ? peekJson(sessionsUrl(date)) : null;

  return {
    today,
    day,
    setDay,
    yesterdayExists:
      cached != null ? readYesterdayExists(cached) : yesterdayExists,
    yesterdayHasFood:
      (cached != null ? readYesterdayMealTypes(cached) : yesterdayMealTypes)
        .length > 0,
    copyDays: cached != null ? readCopyDays(cached) : copyDays,
    namedMeals: cached != null ? readNamedMeals(cached) : namedMeals,
    setNamedMeals,
    recipes: cached != null ? readRecipes(cached) : recipes,
    lastBodyWeight:
      cached != null ? readLastBodyWeight(cached) : lastBodyWeight,
    lastBodyWeightDate:
      cached != null ? readLastBodyWeightDate(cached) : lastBodyWeightDate,
    lastWaist: cached != null ? readLastWaist(cached) : lastWaist,
    lastWaistDate: cached != null ? readLastWaistDate(cached) : lastWaistDate,
    accountAgeDays:
      cached != null ? readAccountAgeDays(cached) : accountAgeDays,
    goals: cached != null ? readMacroGoals(cached) : goals,
    weightSteady: cached != null ? readWeightSteady(cached) : weightSteady,
    priorProteinHits:
      cached != null ? readPriorProteinHits(cached) : priorProteinHits,
    reviewReady: cached != null ? readReviewReady(cached) : reviewReady,
    retentionTail: cached != null ? readRetentionTail(cached) : retentionTail,
    earlyHabit: cached != null ? readEarlyHabit(cached) : earlyHabit,
    earlyHabitSnapshot:
      cached != null ? readEarlyHabitSnapshot(cached) : earlyHabitSnapshot,
    priorFoodLogDays:
      cached != null ? readPriorFoodLogDays(cached) : priorFoodLogDays,
    habitBridge: cached != null ? readHabitBridge(cached) : habitBridge,
    habitBridgeSnapshot:
      cached != null ? readHabitBridgeSnapshot(cached) : habitBridgeSnapshot,
    mealTemplateFillPromptDismissed:
      cached != null
        ? readMealTemplateFillPromptDismissed(cached)
        : mealTemplateFillPromptDismissed,
    setMealTemplateFillPromptDismissed,
    energyGoal: cached != null ? readEnergyGoal(cached) : energyGoal,
    energyGoalHint:
      cached != null ? readEnergyGoalHint(cached) : energyGoalHint,
    gymEnabled: cached != null ? readGymEnabled(cached) : gymEnabled,
    setEnergyGoal,
    setGoals,
    workoutState: (cached != null ? readGymEnabled(cached) : gymEnabled)
      ? (cachedSession ?? workoutState)
      : null,
    loadError: cached != null ? false : loadError,
    loading,
    sessionSettled,
    contentReady,
    shownDay,
    load,
  };
}
