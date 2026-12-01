/** 설정 변경 — 순수 함수 (state → 새 state). */
import { TARGET_SLEEP_MAX, TARGET_SLEEP_MIN, TARGET_SLEEP_STEP } from './defaults';
import type { AlarmMethod, BedtimeReminderMin, PersistedState, Settings, ThemeMode } from './types';

export const FALL_ASLEEP_MAX = 60;
export const BEDTIME_REMINDER_OPTIONS: BedtimeReminderMin[] = [null, 0, 10, 30];

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));

function patch(state: PersistedState, p: Partial<Settings>): PersistedState {
  return { ...state, settings: { ...state.settings, ...p } };
}

export function setFallAsleep(state: PersistedState, minutes: number): PersistedState {
  return patch(state, { fallAsleepMin: clamp(minutes, 0, FALL_ASLEEP_MAX) });
}

/** 기본 목표 수면을 바꾸면 메인에서 쓰는 목표도 같이 바꾼다 (바로 결과에 반영). */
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

export function setBedtimeReminder(state: PersistedState, minutes: BedtimeReminderMin): PersistedState {
  if (!BEDTIME_REMINDER_OPTIONS.includes(minutes)) return state;
  return patch(state, { bedtimeReminderMin: minutes });
}

export const completeOnboarding = (state: PersistedState) => patch(state, { onboardingDone: true });
export const resetOnboarding = (state: PersistedState) => patch(state, { onboardingDone: false });
