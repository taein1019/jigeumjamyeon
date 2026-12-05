import { set } from 'date-fns';
import { useEffect, useMemo, useRef } from 'react';

import { calcNightResult, useSleepResult } from '@/hooks/useSleepResult';
import { REST_DAY_CUTOFF_HOUR, resolveNight, toDateKey } from '@/lib/night';
import { planBedtimeReminder, type ReminderPlan } from '@/lib/reminderPlan';
import { activeReminderMin } from '@/store/settingsActions';
import { useAppStore } from '@/store/useAppStore';

import { syncBedtimeReminder } from './scheduler';

/** 피커를 돌리는 동안 매번 다시 예약하지 않도록 잠깐 기다린다 */
const SYNC_DELAY_MS = 500;

/**
 * 알림이 가리키는 밤. 쉬는 날 오전(정오 전)에는 메인·잠들기 모드가 "오늘 아침"(쉬는 밤)을 보지만,
 * 알림은 곧 오는 밤(오늘 정오 기준)으로 맞춘다.
 */
export function useReminderNight() {
  const { now, night, result, settings, lastInput } = useSleepResult();
  const presets = useAppStore((s) => s.presets);
  const restMorning = night.kind === 'rest' && night.date === toDateKey(now);
  return useMemo(() => {
    if (!restMorning) return { now, night, result, settings };
    const noon = set(now, { hours: REST_DAY_CUTOFF_HOUR, minutes: 0, seconds: 0, milliseconds: 0 });
    const upcoming = resolveNight(noon, {
      presets,
      weekSchedule: settings.weekSchedule,
      nightOverride: lastInput.nightOverride,
    });
    const upPreset = upcoming.kind === 'work' ? (presets.find((p) => p.id === upcoming.presetId) ?? null) : null;
    return {
      now,
      night: upcoming,
      result: calcNightResult(now, upcoming, upPreset, settings, lastInput.targetSleepMin),
      settings,
    };
  }, [now, night, result, restMorning, presets, settings, lastInput]);
}

/** 지금 설정으로 오늘 밤 알림 계획 (쉬는 날 밤이면 null) */
export function useBedtimePlan(reminderOverride?: number | null): ReminderPlan | null {
  return useBedtimePlanFor(useReminderNight(), reminderOverride);
}

export function useBedtimePlanFor(
  { now, result, settings }: ReturnType<typeof useReminderNight>,
  reminderOverride?: number | null,
): ReminderPlan | null {
  // 꺼져 있으면 null. override를 주면 스위치를 켰을 때의 계획을 미리 본다
  const reminderMin = reminderOverride === undefined ? activeReminderMin(settings) : reminderOverride;
  return useMemo(
    () =>
      result
        ? planBedtimeReminder({
            now,
            result,
            fallAsleepMin: settings.fallAsleepMin,
            reminderMin,
            use24h: settings.use24h,
          })
        : null,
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
