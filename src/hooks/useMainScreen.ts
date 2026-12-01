import { useMemo } from 'react';

import { buildMainViewModel } from '@/lib/mainViewModel';

import { useSleepResult } from './useSleepResult';

/** 저장된 루틴·설정 + 지금 시각 → 메인 화면 뷰 모델 */
export function useMainScreen() {
  const { now, result, preset, settings, lastInput } = useSleepResult();

  const vm = useMemo(
    () => buildMainViewModel(result, { targetSleepMin: lastInput.targetSleepMin, use24h: settings.use24h }),
    [result, lastInput.targetSleepMin, settings.use24h],
  );

  return { vm, now, result, preset, settings, lastInput };
}
