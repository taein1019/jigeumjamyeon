import { useMemo } from 'react';

import { computeSleep, resolveDepartAt } from '@/lib/sleepCalc';
import { useActivePreset, useAppStore } from '@/store/useAppStore';

import { useNow } from './useNow';

/** 저장된 루틴·설정 + 지금 시각 → 계산 결과. 메인 화면과 취침 알림이 같이 쓴다. */
export function useSleepResult() {
  const now = useNow();
  const preset = useActivePreset();
  const settings = useAppStore((s) => s.settings);
  const lastInput = useAppStore((s) => s.lastInput);

  const result = useMemo(
    () =>
      computeSleep({
        now,
        departAt: resolveDepartAt(now, lastInput.departTime).departAt,
        prepItems: preset.items,
        bufferMin: preset.bufferMin,
        fallAsleepMin: settings.fallAsleepMin,
        targetSleepMin: lastInput.targetSleepMin,
        cycleMode: settings.cycleMode,
      }),
    [now, lastInput, preset, settings.fallAsleepMin, settings.cycleMode],
  );

  return { now, result, preset, settings, lastInput };
}
