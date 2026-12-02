/**
 * 상태 변경 로직 — 순수 함수 (state → 새 state). 저장소(zustand)와 분리해서 테스트한다.
 */
import { parseHHmm } from '@/lib/sleepCalc';

import { ALARM_LOG_LIMIT, TARGET_SLEEP_MAX, TARGET_SLEEP_MIN } from './defaults';
import type { AlarmLog, HHmm, PersistedState, Preset } from './types';

/** 알람 기록은 최근 것부터 ALARM_LOG_LIMIT개만 남긴다. */
export function addAlarmLog(state: PersistedState, log: AlarmLog): PersistedState {
  const alarmLogs = [log, ...state.alarmLogs]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, ALARM_LOG_LIMIT);
  return { ...state, alarmLogs };
}

/** "알람 끄기" — 기록은 남기고 끈 시각만 적는다. */
export function cancelAlarmLog(state: PersistedState, id: string, at: Date): PersistedState {
  return {
    ...state,
    alarmLogs: state.alarmLogs.map((l) => (l.id === id ? { ...l, cancelledAt: at.toISOString() } : l)),
  };
}

export function activePreset(state: PersistedState): Preset {
  return state.presets.find((p) => p.id === state.settings.activePresetId) ?? state.presets[0];
}

/** 메인에서 바꾼 출발 시간은 lastInput에만 저장한다 (프리셋 기본값은 그대로). */
export function setDepartTime(state: PersistedState, departTime: HHmm): PersistedState {
  parseHHmm(departTime); // 형식 검증
  return { ...state, lastInput: { ...state.lastInput, departTime } };
}

/** 기상 시각을 직접 정한다. null이면 자동 계산(출발 − 준비)으로 되돌린다. */
export function setWakeTime(state: PersistedState, wakeTime: HHmm | null): PersistedState {
  const { wakeTime: _old, ...rest } = state.lastInput;
  if (wakeTime === null) return { ...state, lastInput: rest };
  parseHHmm(wakeTime); // 형식 검증
  return { ...state, lastInput: { ...rest, wakeTime } };
}

export function setTargetSleep(state: PersistedState, minutes: number): PersistedState {
  const clamped = Math.min(TARGET_SLEEP_MAX, Math.max(TARGET_SLEEP_MIN, minutes));
  return { ...state, lastInput: { ...state.lastInput, targetSleepMin: clamped } };
}

/** 프리셋을 고르면 그 프리셋의 기본 출발 시간이 메인에 들어간다. */
export function selectPreset(state: PersistedState, presetId: string): PersistedState {
  const preset = state.presets.find((p) => p.id === presetId);
  if (!preset) return state;
  return {
    ...state,
    settings: { ...state.settings, activePresetId: preset.id },
    lastInput: { ...state.lastInput, departTime: preset.defaultDepartTime },
  };
}
