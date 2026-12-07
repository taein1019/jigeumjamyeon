import { addMinutes, subDays } from 'date-fns';

import type { PersistedState } from '@/store/types';

import { resolveNight, type NightPlan } from './night';
import { calcNightResult } from './nightResult';

export type CurrentNightState = Pick<PersistedState, 'presets' | 'settings' | 'lastInput' | 'sleepLogs'>;

/**
 * 지금 보여 줄 밤. resolveNight는 출근 날이면 출발 시각까지 그 밤으로 보지만,
 * 이미 일어난 아침에 "지금 자면 0분, 바로 누워요"가 나오지 않도록 출근 밤은 일찍 끝낸다:
 * - 그 밤의 기상 시각(직접 정했으면 그 시각, 아니면 출발 − 준비)이 되었거나
 * - 그날 아침 수면 기록(기록 또는 건너뛰기)이 있으면
 * 다음 밤으로 넘어간다. 쉬는 밤은 그대로 정오까지.
 * 메인 화면·잠들기 모드·위젯·그 밤 예외를 바꾸는 동작이 모두 이 밤을 쓴다.
 */
export function currentNight(now: Date, state: CurrentNightState): NightPlan {
  const input = {
    presets: state.presets,
    weekSchedule: state.settings.weekSchedule,
    nightOverride: state.lastInput.nightOverride,
  };
  const night = resolveNight(now, input);
  if (night.kind !== 'work') return night;

  const woke = state.sleepLogs.some((l) => l.date === night.date);
  const wakeAt = woke ? null : nightWakeAt(night, state);
  if (!woke && (wakeAt === null || now.getTime() < wakeAt.getTime())) return night;
  return resolveNight(addMinutes(night.departAt, 1), input);
}

/** 그 밤의 기상 시각. 직접 정한 시각이 "지났는지"와 상관없이 정해 둔 값 그대로 (루틴이 없으면 null) */
function nightWakeAt(night: Extract<NightPlan, { kind: 'work' }>, state: CurrentNightState): Date | null {
  const preset = state.presets.find((p) => p.id === night.presetId) ?? null;
  // 하루 전 시각으로 계산하면 직접 정한 기상 시각이 "이미 지남"으로 버려지지 않는다
  const r = calcNightResult(subDays(night.departAt, 1), night, preset, state.settings, state.lastInput.targetSleepMin);
  return r ? r.wakeAt : null;
}
