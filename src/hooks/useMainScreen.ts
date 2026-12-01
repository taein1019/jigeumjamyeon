import { useMemo } from 'react';

import { buildMainViewModel } from '@/lib/mainViewModel';
import { computeSleep, resolveDepartAt } from '@/lib/sleepCalc';
import { useActivePreset, useAppStore } from '@/store/useAppStore';

import { useNow } from './useNow';

/** 저장된 루틴·설정 + 지금 시각 → 메인 화면 뷰 모델 */
export function useMainScreen() {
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

  const vm = useMemo(
    () => buildMainViewModel(result, { targetSleepMin: lastInput.targetSleepMin, use24h: settings.use24h }),
    [result, lastInput.targetSleepMin, settings.use24h],
  );

  return { vm, result, preset, settings, lastInput };
}
