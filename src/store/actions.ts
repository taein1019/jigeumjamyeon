/**
 * 상태 변경 로직 — 순수 함수 (state → 새 state). 저장소(zustand)와 분리해서 테스트한다.
 */
import { currentNight } from '@/lib/currentNight';
import { DINO_HINT_TAPS } from '@/lib/dinoHint';
import { dayPlan, toDateKey, type NightInput } from '@/lib/night';
import { parseHHmm, resolveDepartAt } from '@/lib/sleepCalc';

import { ALARM_LOG_LIMIT, TARGET_SLEEP_MAX, TARGET_SLEEP_MIN } from './defaults';
import type { AlarmLog, HHmm, NightOverride, PersistedState, Preset, Weekday } from './types';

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

export function setTargetSleep(state: PersistedState, minutes: number): PersistedState {
  const clamped = Math.min(TARGET_SLEEP_MAX, Math.max(TARGET_SLEEP_MIN, minutes));
  return { ...state, lastInput: { ...state.lastInput, targetSleepMin: clamped } };
}

/** 루틴 화면에서 편집할 루틴을 고른다. 계산(요일표·그 밤 예외)에는 영향이 없다. */
export function selectPreset(state: PersistedState, presetId: string): PersistedState {
  const preset = state.presets.find((p) => p.id === presetId);
  if (!preset) return state;
  return { ...state, settings: { ...state.settings, activePresetId: preset.id } };
}

/** 요일 하나를 루틴에 넣거나(presetId) 쉬는 날(null)로. 그 밤 예외는 그대로 둔다. */
export function setWeekday(state: PersistedState, weekday: Weekday, presetId: string | null): PersistedState {
  if (presetId !== null && !state.presets.some((p) => p.id === presetId)) return state;
  const weekSchedule = [...state.settings.weekSchedule];
  weekSchedule[weekday] = presetId;
  return { ...state, settings: { ...state.settings, weekSchedule } };
}

// ── 그 밤 예외 ────────────────────────────────────────
// 예외는 하나만 둔다 (새 예외가 이전 것을 덮는다). 결과가 요일표와 같아지면 예외를 지운다.

function nightInput(state: PersistedState): NightInput {
  return {
    presets: state.presets,
    weekSchedule: state.settings.weekSchedule,
    nightOverride: state.lastInput.nightOverride,
  };
}

/** 'yyyy-MM-dd' → 그 날 정오 (로컬) */
function dayOf(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

/** 예외가 그 날의 요일표 계획과 똑같은가 */
function sameAsSchedule(state: PersistedState, o: NightOverride): boolean {
  const plan = dayPlan(dayOf(o.date), { presets: state.presets, weekSchedule: state.settings.weekSchedule });
  if (o.kind === 'rest') return plan.kind === 'rest';
  return (
    plan.kind === 'work' &&
    plan.presetId === o.presetId &&
    (o.departTime === undefined || o.departTime === plan.departTime) &&
    o.wakeTime === undefined
  );
}

function withOverride(state: PersistedState, override: NightOverride | null): PersistedState {
  const { nightOverride: _old, ...lastInput } = state.lastInput;
  if (override === null || sameAsSchedule(state, override)) return { ...state, lastInput };
  return { ...state, lastInput: { ...lastInput, nightOverride: override } };
}

/** 지금 그 날짜에 있는 출근 예외 (없으면 undefined) */
function workOverrideOn(state: PersistedState, date: string) {
  const o = state.lastInput.nightOverride;
  return o?.kind === 'work' && o.date === date ? o : undefined;
}

/**
 * 메인에서 나가는 시간을 바꾼다 → 그 밤(고른 시각이 지금보다 이르면 내일 아침)의 출근 예외.
 * 루틴: 그 날짜 계획의 루틴 → 지금 결과의 루틴 → 편집 중인 루틴. 같은 날짜 예외의 기상 시각은 유지.
 */
export function setNightDepart(state: PersistedState, now: Date, departTime: HHmm): PersistedState {
  const { departAt } = resolveDepartAt(now, departTime); // 형식 검증 포함
  const date = toDateKey(departAt);
  const input = nightInput(state);
  const plan = dayPlan(departAt, input);
  const night = currentNight(now, state);
  const presetId =
    plan.kind === 'work' ? plan.presetId : night.kind === 'work' ? night.presetId : state.settings.activePresetId;
  const wakeTime = workOverrideOn(state, date)?.wakeTime;
  // 그 루틴의 기본 시간과 같으면 "바꾼 시간"이 아니다 (기상 시각 예외가 남아 있어도 메모가 뜨지 않게)
  const routineDefault = state.presets.find((p) => p.id === presetId)?.defaultDepartTime;
  return withOverride(state, {
    date,
    kind: 'work',
    presetId,
    ...(departTime === routineDefault ? {} : { departTime }),
    ...(wakeTime ? { wakeTime } : {}),
  });
}

/** 기상 시각을 직접 정한다(null이면 자동으로). 지금 결과가 쉬는 날이면 아무것도 안 한다. */
export function setNightWake(state: PersistedState, now: Date, wakeTime: HHmm | null): PersistedState {
  if (wakeTime !== null) parseHHmm(wakeTime); // 형식 검증
  const night = currentNight(now, state);
  if (night.kind === 'rest') return state;
  const { wakeTime: _old, ...base } = workOverrideOn(state, night.date) ?? {
    date: night.date,
    kind: 'work' as const,
    presetId: night.presetId,
  };
  return withOverride(state, wakeTime === null ? base : { ...base, wakeTime });
}

/** "내일은 쉬어요" — 지금 결과가 출근일 때만, 그 날짜를 쉬는 날로. */
export function setNightRest(state: PersistedState, now: Date): PersistedState {
  const night = currentNight(now, state);
  if (night.kind === 'rest') return state;
  return withOverride(state, { date: night.date, kind: 'rest' });
}

/** "내일은 나가요" — 지금 결과가 쉬는 날일 때만, 그 날짜를 그 루틴(기본 나가는 시간)으로. */
export function setNightWork(state: PersistedState, now: Date, presetId: string): PersistedState {
  if (!state.presets.some((p) => p.id === presetId)) return state;
  const night = currentNight(now, state);
  if (night.kind === 'work') return state;
  return withOverride(state, { date: night.date, kind: 'work', presetId });
}

/** "루틴 시간으로 돌리기" — 그 밤 출근 예외에서 나가는 시간만 지운다 (기상 시각·루틴은 유지). */
export function resetNightDepart(state: PersistedState): PersistedState {
  const o = state.lastInput.nightOverride;
  if (o?.kind !== 'work' || o.departTime === undefined) return state;
  const { departTime: _depart, ...rest } = o;
  return withOverride(state, rest);
}

/** 그 밤 예외를 지운다 (루틴 시간으로 돌리기 · 원래대로 나가요) */
export function clearNightOverride(state: PersistedState): PersistedState {
  return withOverride(state, null);
}

/** 공룡을 한 번 눌렀다 — DINO_HINT_TAPS에서 멈춘다. */
export function recordDinoTap(state: PersistedState): PersistedState {
  return { ...state, dinoTaps: Math.min(DINO_HINT_TAPS, state.dinoTaps + 1) };
}
