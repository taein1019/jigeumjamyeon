import { useMemo } from 'react';

import { computeSleep, resolveDepartAt, resolveWakeAt } from '@/lib/sleepCalc';
import { useActivePreset, useAppStore } from '@/store/useAppStore';

import { useNow } from './useNow';

/** 저장된 루틴·설정 + 지금 시각 → 계산 결과. 메인 화면과 취침 알림이 같이 쓴다. */
export function useSleepResult() {
  const now = useNow();
  const preset = useActivePreset();
  const settings = useAppStore((s) => s.settings);
  const lastInput = useAppStore((s) => s.lastInput);

  const result = useMemo(() => {
    const { departAt } = resolveDepartAt(now, lastInput.departTime);
    // 직접 정한 기상 시각이 지났거나 범위를 벗어나면 자동 계산으로
    const fixed = lastInput.wakeTime ? resolveWakeAt(now, departAt, lastInput.wakeTime) : null;
    return computeSleep({
      now,
      departAt,
      wakeAt: fixed && 'wakeAt' in fixed ? fixed.wakeAt : undefined,
      prepItems: preset.items,
      bufferMin: preset.bufferMin,
      fallAsleepMin: settings.fallAsleepMin,
      targetSleepMin: lastInput.targetSleepMin,
      cycleMode: settings.cycleMode,
    });
  }, [now, lastInput, preset, settings.fallAsleepMin, settings.cycleMode]);

  return { now, result, preset, settings, lastInput };
}
