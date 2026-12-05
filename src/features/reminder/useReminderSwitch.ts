import { useToast } from '@/components';
import { formatClock } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';
import type { BedtimeReminderMin } from '@/store/types';

import { ensureReminderPermission } from './ensurePermission';
import { useBedtimePlanFor, useReminderNight } from './useBedtimeReminder';

/** 설정의 "잠자리 알림 시간"에 맞춘 스위치 라벨 */
export function reminderSwitchLabel(min: BedtimeReminderMin): string {
  return min === 0 ? '잘 시간에 알려주기' : `자기 ${min}분 전에 알려주기`;
}

/** 메인 화면 취침 알림 스위치 */
export function useReminderSwitch() {
  const on = useAppStore((s) => s.settings.bedtimeReminderOn);
  const min = useAppStore((s) => s.settings.bedtimeReminderMin);
  const use24h = useAppStore((s) => s.settings.use24h);
  const setOn = useAppStore((s) => s.setBedtimeReminderOn);
  const toast = useToast();
  const reminderNight = useReminderNight();
  const { night } = reminderNight;
  const plan = useBedtimePlanFor(reminderNight, min);

  const toggle = async (next: boolean) => {
    if (!next) {
      setOn(false);
      return;
    }
    if (!(await ensureReminderPermission())) return;
    setOn(true);
    if (plan) toast(`${formatClock(plan.fireAt, { use24h })}에 알려드릴게요`);
    else if (night.kind === 'rest') toast('쉬는 날 밤엔 알림이 없어요. 다음 나가는 날부터 알려 드려요');
    else toast('오늘은 이미 지났어요. 다음에 앱을 열면 다시 맞출게요');
  };

  return { on, label: reminderSwitchLabel(min), toggle };
}
