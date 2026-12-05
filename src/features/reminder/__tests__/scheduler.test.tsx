import { cancelScheduledNotificationAsync, scheduleNotificationAsync } from 'expo-notifications';

import { getNotificationPermission } from '@/features/notifications/permission';

import { BEDTIME_ID, syncBedtimeReminder } from '../scheduler';

jest.mock('expo-notifications', () => ({
  SchedulableTriggerInputTypes: { DATE: 'date' },
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('id'),
  setNotificationHandler: jest.fn(),
}));
jest.mock('@/features/notifications/permission', () => ({
  REMINDER_CHANNEL_ID: 'reminders',
  ensureAndroidChannel: jest.fn().mockResolvedValue(undefined),
  getNotificationPermission: jest.fn(),
}));

const permission = getNotificationPermission as jest.Mock;
const plan = {
  fireAt: new Date(2026, 11, 2, 0, 0),
  title: '10분 뒤 잘 시간이에요',
  body: '지금 자면 7시간 40분 잘 수 있어요 · 오전 7:55 기상',
  wakeAt: new Date(2026, 11, 2, 7, 55),
  key: 'k',
};

beforeEach(() => jest.clearAllMocks());

it('계획이 없으면 예약을 지운다', async () => {
  await expect(syncBedtimeReminder(null)).resolves.toBe('cancelled');
  expect(cancelScheduledNotificationAsync).toHaveBeenCalledWith(BEDTIME_ID);
  expect(scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('권한이 없으면 묻지 않고 건너뛴다', async () => {
  permission.mockResolvedValue('undetermined');
  await expect(syncBedtimeReminder(plan)).resolves.toBe('noPermission');
  expect(scheduleNotificationAsync).not.toHaveBeenCalled();
});

it('기존 예약을 지우고 같은 ID로 한 번만 예약한다', async () => {
  permission.mockResolvedValue('granted');
  await expect(syncBedtimeReminder(plan)).resolves.toBe('scheduled');
  expect(cancelScheduledNotificationAsync).toHaveBeenCalledWith(BEDTIME_ID);
  expect(scheduleNotificationAsync).toHaveBeenCalledWith({
    identifier: BEDTIME_ID,
    content: {
      title: plan.title,
      body: plan.body,
      sound: true,
      data: { url: '/sleep', wakeAt: plan.wakeAt.toISOString() },
    },
    trigger: { type: 'date', date: plan.fireAt, channelId: 'reminders' },
  });
});
