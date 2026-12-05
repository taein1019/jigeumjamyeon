import { useMemo } from 'react';

import { resolveNight, type NightPlan } from '@/lib/night';
import { computeSleep, resolveWakeAt, type CalcResult } from '@/lib/sleepCalc';
import type { Preset, Settings } from '@/store/types';
import { useAppStore } from '@/store/useAppStore';

import { useNow } from './useNow';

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

/**
 * 요일표·그 밤 예외 + 지금 시각 → 다음 아침(night)과 계산 결과.
 * 메인 화면·잠자리 알림·잠들기 모드·시간 시트가 같이 쓴다. 쉬는 날이면 result·preset은 null.
 */
export function useSleepResult() {
  const now = useNow();
  const presets = useAppStore((s) => s.presets);
  const settings = useAppStore((s) => s.settings);
  const lastInput = useAppStore((s) => s.lastInput);

  const night = useMemo(
    () => resolveNight(now, { presets, weekSchedule: settings.weekSchedule, nightOverride: lastInput.nightOverride }),
    [now, presets, settings.weekSchedule, lastInput.nightOverride],
  );
  // 쉬는 날이 아니면 resolveNight가 있는 루틴만 돌려준다
  const preset = night.kind === 'work' ? (presets.find((p) => p.id === night.presetId) ?? null) : null;

  const result = useMemo(
    () => calcNightResult(now, night, preset, settings, lastInput.targetSleepMin),
    [now, night, preset, lastInput.targetSleepMin, settings],
  );

  return { now, night, result, preset, settings, lastInput };
}
