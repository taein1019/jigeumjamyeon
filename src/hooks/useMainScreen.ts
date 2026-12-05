import { useMemo } from 'react';

import { buildMainViewModel } from '@/lib/mainViewModel';

import { useSleepResult } from './useSleepResult';

/** 저장된 루틴·설정 + 지금 시각 → 메인 화면 뷰 모델 (쉬는 날이면 vm은 null) */
export function useMainScreen() {
  const { now, night, result, preset, settings, lastInput } = useSleepResult();

  const vm = useMemo(
    () =>
      result
        ? buildMainViewModel(result, {
            now,
            targetSleepMin: lastInput.targetSleepMin,
            fallAsleepMin: settings.fallAsleepMin,
            use24h: settings.use24h,
            cycleMode: settings.cycleMode,
          })
        : null,
    [result, now, lastInput.targetSleepMin, settings.fallAsleepMin, settings.use24h, settings.cycleMode],
  );

  return { vm, now, night, result, preset, settings, lastInput };
}
