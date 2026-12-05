/** 설정 변경 — 순수 함수 (state → 새 state). */
import { TARGET_SLEEP_MAX, TARGET_SLEEP_MIN, TARGET_SLEEP_STEP } from './defaults';
import type {
  AlarmMethod,
  BedtimeReminderMin,
  PersistedState,
  Settings,
  SleepSoundChoice,
  SleepTimerMin,
  ThemeMode,
} from './types';

export const FALL_ASLEEP_MAX = 60;
export const FALL_ASLEEP_STEP = 5;
export const BEDTIME_REMINDER_OPTIONS: BedtimeReminderMin[] = [0, 10, 30];
export const SLEEP_TIMER_OPTIONS: SleepTimerMin[] = [15, 30, 60];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));

function patch(state: PersistedState, p: Partial<Settings>): PersistedState {
  return { ...state, settings: { ...state.settings, ...p } };
}

export function setFallAsleep(state: PersistedState, minutes: number): PersistedState {
  return patch(state, { fallAsleepMin: clamp(minutes, 0, FALL_ASLEEP_MAX) });
}

/** 목표 수면 (6~9시간, 30분 단위). 메인 계산에 쓰는 값도 같이 바꾼다. */
export function setDefaultTargetSleep(state: PersistedState, minutes: number): PersistedState {
  const snapped = Math.round(minutes / TARGET_SLEEP_STEP) * TARGET_SLEEP_STEP;
  const value = clamp(snapped, TARGET_SLEEP_MIN, TARGET_SLEEP_MAX);
  return {
    ...patch(state, { targetSleepMin: value }),
    lastInput: { ...state.lastInput, targetSleepMin: value },
  };
}

export const setCycleMode = (state: PersistedState, on: boolean) => patch(state, { cycleMode: on });
export const setUse24h = (state: PersistedState, on: boolean) => patch(state, { use24h: on });
export const setThemeMode = (state: PersistedState, mode: ThemeMode) => patch(state, { themeMode: mode });
export const setAlarmMethod = (state: PersistedState, method: AlarmMethod) => patch(state, { alarmMethod: method });

/** 잠자리 알림 시간 (정각 / 10분 전 / 30분 전) */
export function setBedtimeReminder(state: PersistedState, minutes: BedtimeReminderMin): PersistedState {
  if (!BEDTIME_REMINDER_OPTIONS.includes(minutes)) return state;
  return patch(state, { bedtimeReminderMin: minutes });
}

/** 잠들기 모드 소리 (끄기 포함) */
export const setSleepSound = (state: PersistedState, choice: SleepSoundChoice) => patch(state, { sleepSound: choice });

/** 잠들기 모드 타이머 (15 / 30 / 60분) */
export function setSleepTimer(state: PersistedState, minutes: SleepTimerMin): PersistedState {
  if (!SLEEP_TIMER_OPTIONS.includes(minutes)) return state;
  return patch(state, { sleepTimerMin: minutes });
}

/** 메인의 취침 알림 스위치 */
export const setBedtimeReminderOn = (state: PersistedState, on: boolean) => patch(state, { bedtimeReminderOn: on });

/** 실제로 쓰는 알림 시점 — 꺼져 있으면 null */
export function activeReminderMin(settings: Settings): BedtimeReminderMin | null {
  return settings.bedtimeReminderOn ? settings.bedtimeReminderMin : null;
}

export const completeOnboarding = (state: PersistedState) => patch(state, { onboardingDone: true });
export const resetOnboarding = (state: PersistedState) => patch(state, { onboardingDone: false });
