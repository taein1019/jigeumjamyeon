import {
  cancelScheduledNotificationAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationHandler,
} from 'expo-notifications';

import type { ReminderPlan } from '@/lib/reminderPlan';

import { ensureAndroidChannel, getNotificationPermission, REMINDER_CHANNEL_ID } from '../notifications/permission';

/** 취침 알림은 항상 하나만 둔다. 같은 ID로 덮어쓴다. */
export const BEDTIME_ID = 'bedtime-reminder';

/** 앱이 앞에 떠 있을 때도 배너·소리를 보여준다. 앱 시작 시 한 번 호출. */
export function installForegroundHandler(): void {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export type SyncOutcome = 'scheduled' | 'cancelled' | 'noPermission';

/**
 * 계획대로 맞춘다. 계획이 없으면 예약을 지운다.
 * 권한이 없으면 묻지 않고 건너뛴다 (권한 요청은 사용자가 버튼을 눌렀을 때만).
 */
export async function syncBedtimeReminder(plan: ReminderPlan | null): Promise<SyncOutcome> {
  await cancelScheduledNotificationAsync(BEDTIME_ID);
  if (!plan) return 'cancelled';
  if ((await getNotificationPermission()) !== 'granted') return 'noPermission';
  await ensureAndroidChannel();
  await scheduleNotificationAsync({
    identifier: BEDTIME_ID,
    content: {
      title: plan.title,
      body: plan.body,
      sound: true,
      data: { url: '/sleep', wakeAt: plan.wakeAt.toISOString() },
    },
    trigger: { type: SchedulableTriggerInputTypes.DATE, date: plan.fireAt, channelId: REMINDER_CHANNEL_ID },
  });
  return 'scheduled';
}
