import { useToast } from '@/components';
import { formatClock, formatClockA11y } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';

import { ensureReminderPermission } from './ensurePermission';
import { useBedtimePlan } from './useBedtimeReminder';

/** 메인의 종 버튼으로 켤 때 쓰는 기본값 ("자야 할 시간 10분 전") */
export const DEFAULT_REMINDER_MIN = 10;

/** 메인 화면 "취침 알림 받기" 버튼 */
export function useReminderToggle() {
  const reminderMin = useAppStore((s) => s.settings.bedtimeReminderMin);
  const use24h = useAppStore((s) => s.settings.use24h);
  const setReminder = useAppStore((s) => s.setBedtimeReminder);
  const toast = useToast();
  const current = useBedtimePlan();
  const ifEnabled = useBedtimePlan(DEFAULT_REMINDER_MIN);
  const on = reminderMin !== null;

  const toggle = async () => {
    if (on) {
      setReminder(null);
      toast('취침 알림을 껐어요');
      return;
    }
    if (!(await ensureReminderPermission())) return;
    setReminder(DEFAULT_REMINDER_MIN);
    toast(
      ifEnabled
        ? `${formatClock(ifEnabled.fireAt, { use24h })}에 알려드릴게요`
        : '오늘은 이미 지났어요. 다음에 앱을 열면 다시 맞출게요',
    );
  };

  const label = !on
    ? '취침 알림 받기'
    : current
      ? `취침 알림 켜짐, ${formatClockA11y(current.fireAt)}에 알려드려요`
      : '취침 알림 켜짐';

  return {
    on,
    toggle,
    label,
    hint: on ? '눌러서 취침 알림을 꺼요' : '자야 할 시간 10분 전에 알려드려요',
  };
}
