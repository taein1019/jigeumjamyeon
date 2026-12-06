import type { Preset, Settings } from '@/store/types';

import type { NightPlan } from './night';
import { computeSleep, resolveWakeAt, type CalcResult } from './sleepCalc';

/** 그 밤의 계산 결과. 쉬는 날이거나 루틴이 없으면 null */
export function calcNightResult(
  now: Date,
  night: NightPlan,
  preset: Preset | null,
  settings: Pick<Settings, 'fallAsleepMin' | 'cycleMode'>,
  targetSleepMin: number,
): CalcResult | null {
  if (night.kind !== 'work' || !preset) return null;
  // 직접 정한 기상 시각이 지났거나 범위를 벗어나면 자동 계산으로
  const fixed = night.wakeTime ? resolveWakeAt(now, night.departAt, night.wakeTime) : null;
  return computeSleep({
    now,
    departAt: night.departAt,
    wakeAt: fixed && 'wakeAt' in fixed ? fixed.wakeAt : undefined,
    prepItems: preset.items,
    bufferMin: preset.bufferMin,
    fallAsleepMin: settings.fallAsleepMin,
    targetSleepMin,
    cycleMode: settings.cycleMode,
  });
}
