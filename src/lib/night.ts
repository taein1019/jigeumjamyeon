import { addDays, format, set } from 'date-fns';

import type { HHmm, NightOverride, Preset, WeekSchedule } from '@/store/types';

import { parseHHmm, resolveDepartAt } from './sleepCalc';

/** 쉬는 날 아침은 이 시각 전까지 "오늘 아침"으로 본다 (자정 넘겨 깨어 있는 사람용) */
export const REST_DAY_CUTOFF_HOUR = 12;

export interface NightInput {
  presets: Preset[];
  weekSchedule: WeekSchedule;
  nightOverride?: NightOverride;
}

export type DayPlan =
  | { kind: 'work'; presetId: string; departTime: HHmm; wakeTime?: HHmm; source: 'schedule' | 'override' }
  | { kind: 'rest'; source: 'schedule' | 'override' };

export type NightPlan =
  | ({ kind: 'work'; date: string; departAt: Date } & Omit<Extract<DayPlan, { kind: 'work' }>, 'kind'>)
  | { kind: 'rest'; date: string; source: 'schedule' | 'override' };

/** 로컬 'yyyy-MM-dd' */
export function toDateKey(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

/** 그 날의 계획: 그 날짜의 예외 → 요일표 순. 가리키는 루틴이 없으면 쉬는 날 */
export function dayPlan(day: Date, input: NightInput): DayPlan {
  const { presets, weekSchedule, nightOverride } = input;
  const override = nightOverride && nightOverride.date === toDateKey(day) ? nightOverride : undefined;
  if (override?.kind === 'rest') return { kind: 'rest', source: 'override' };

  const source = override ? 'override' : 'schedule';
  const presetId = override ? override.presetId : weekSchedule[day.getDay()];
  const preset = presetId ? presets.find((p) => p.id === presetId) : undefined;
  if (!preset) return { kind: 'rest', source };

  const plan: DayPlan = {
    kind: 'work',
    presetId: preset.id,
    departTime: override?.departTime ?? preset.defaultDepartTime,
    source,
  };
  if (override?.wakeTime) plan.wakeTime = override.wakeTime;
  return plan;
}

function nightOf(day: Date, plan: DayPlan): NightPlan {
  const date = toDateKey(day);
  if (plan.kind === 'rest') return { kind: 'rest', date, source: plan.source };
  const { hours, minutes } = parseHHmm(plan.departTime);
  const departAt = set(day, { hours, minutes, seconds: 0, milliseconds: 0 });
  return { ...plan, date, departAt };
}

/**
 * 지금 자면 "다음 아침"은 어느 날인가.
 * 오늘이 출근이고 출발 시각이 아직 안 지났으면 오늘, 오늘이 쉬는 날이고 정오 전이면 오늘,
 * 아니면 내일.
 */
export function resolveNight(now: Date, input: NightInput): NightPlan {
  const today = dayPlan(now, input);
  if (today.kind === 'work') {
    const { departAt } = resolveDepartAt(now, today.departTime);
    if (toDateKey(departAt) === toDateKey(now)) return nightOf(now, today);
  } else if (now.getHours() < REST_DAY_CUTOFF_HOUR) {
    return nightOf(now, today);
  }
  const tomorrow = addDays(now, 1);
  return nightOf(tomorrow, dayPlan(tomorrow, input));
}
