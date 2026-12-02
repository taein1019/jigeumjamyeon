import { useEffect, useMemo, useRef } from 'react';

import { useSleepResult } from '@/hooks/useSleepResult';
import { planBedtimeReminder, type ReminderPlan } from '@/lib/reminderPlan';
import { activeReminderMin } from '@/store/settingsActions';
import { useAppStore } from '@/store/useAppStore';

import { syncBedtimeReminder } from './scheduler';

/** 피커를 돌리는 동안 매번 다시 예약하지 않도록 잠깐 기다린다 */
const SYNC_DELAY_MS = 500;

/** 지금 설정으로 오늘 밤 알림 계획 */
export function useBedtimePlan(reminderOverride?: number | null): ReminderPlan | null {
  const { now, result, settings } = useSleepResult();
  // 꺼져 있으면 null. override를 주면 스위치를 켰을 때의 계획을 미리 본다
  const reminderMin = reminderOverride === undefined ? activeReminderMin(settings) : reminderOverride;
  return useMemo(
    () =>
      planBedtimeReminder({
        now,
        result,
        fallAsleepMin: settings.fallAsleepMin,
        reminderMin,
        use24h: settings.use24h,
      }),
    [now, result, settings.fallAsleepMin, reminderMin, settings.use24h],
  );
}

/**
 * 출발 시간·루틴·설정이 바뀔 때마다 오늘 밤 취침 알림을 다시 맞춘다.
 * 앱 최상단에 한 번만 둔다. 계획 문구·시각이 같으면 다시 예약하지 않는다.
 */
export function useBedtimeReminderSync(): void {
  const onboardingDone = useAppStore((s) => s.settings.onboardingDone);
  const plan = useBedtimePlan();
  const active = onboardingDone ? plan : null;
  const key = active?.key ?? 'none';

  const latest = useRef(active);
  useEffect(() => {
    latest.current = active;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      syncBedtimeReminder(latest.current).catch(() => {
        // 예약 실패는 다음 변경 때 다시 시도된다
      });
    }, SYNC_DELAY_MS);
    return () => clearTimeout(timer);
  }, [key]);
}
