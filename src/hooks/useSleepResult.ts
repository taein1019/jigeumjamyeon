import { useMemo } from 'react';

import { currentNight } from '@/lib/currentNight';
import { calcNightResult } from '@/lib/nightResult';
import { useAppStore } from '@/store/useAppStore';

import { useNow } from './useNow';

export { calcNightResult };

/**
 * 요일표·그 밤 예외 + 지금 시각 → 다음 아침(night)과 계산 결과.
 * 메인 화면·잠자리 알림·잠들기 모드·시간 시트가 같이 쓴다. 쉬는 날이면 result·preset은 null.
 */
export function useSleepResult() {
  const now = useNow();
  const presets = useAppStore((s) => s.presets);
  const settings = useAppStore((s) => s.settings);
  const lastInput = useAppStore((s) => s.lastInput);
  const sleepLogs = useAppStore((s) => s.sleepLogs);

  // 이미 일어난 아침(기상 시각이 지났거나 그날 기록이 있으면)은 다음 밤을 보여 준다
  const night = useMemo(
    () => currentNight(now, { presets, settings, lastInput, sleepLogs }),
    [now, presets, settings, lastInput, sleepLogs],
  );
  // 쉬는 날이 아니면 currentNight가 있는 루틴만 돌려준다
  const preset = night.kind === 'work' ? (presets.find((p) => p.id === night.presetId) ?? null) : null;

  const result = useMemo(
    () => calcNightResult(now, night, preset, settings, lastInput.targetSleepMin),
    [now, night, preset, lastInput.targetSleepMin, settings],
  );

  return { now, night, result, preset, settings, lastInput };
}
