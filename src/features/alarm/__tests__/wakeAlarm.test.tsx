import { cancelScheduledNotificationAsync, scheduleNotificationAsync } from 'expo-notifications';
import { Platform } from 'react-native';

import { requestNotificationPermission } from '@/features/notifications/permission';

import { cancelWakeAlarm, setWakeAlarm } from '../wakeAlarm';

/** 테스트마다 바꿔 끼우는 네이티브 모듈 (null = Expo Go처럼 모듈이 없음) */
let mockNative: Record<string, jest.Mock> | null = null;
jest.mock('@modules/wake-alarm', () => ({
  get WakeAlarm() {
    return mockNative;
  },
}));
jest.mock('@/features/notifications/permission', () => ({
  REMINDER_CHANNEL_ID: 'reminders',
  ensureAndroidChannel: jest.fn().mockResolvedValue(undefined),
  requestNotificationPermission: jest.fn(),
}));

const notifPermission = requestNotificationPermission as jest.Mock;
const WAKE = new Date(2026, 11, 3, 7, 55);
const input = { wakeAt: WAKE, body: '오전 9:00 출발이에요' };

function iosNative(state = 'authorized') {
  return {
    isAvailable: jest.fn(() => true),
    getAuthorizationState: jest.fn(() => state),
    requestAuthorization: jest.fn().mockResolvedValue('authorized'),
    schedule: jest.fn().mockResolvedValue('UUID-1'),
    cancel: jest.fn().mockResolvedValue(undefined),
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  notifPermission.mockResolvedValue('granted');
  jest.replaceProperty(Platform, 'OS', 'ios');
});

afterEach(() => jest.restoreAllMocks());

describe('iOS 시스템 알람 (AlarmKit)', () => {
  it('권한이 있으면 그 시각으로 예약하고 ID를 남긴다', async () => {
    mockNative = iosNative();
    const res = await setWakeAlarm({ ...input, method: 'iosAlarmKit' });
    expect(mockNative.schedule).toHaveBeenCalledWith(WAKE.getTime(), '일어날 시간이에요');
    expect(res).toEqual({ ok: true, method: 'iosAlarmKit', fellBack: false, externalIds: ['UUID-1'] });
    expect(scheduleNotificationAsync).not.toHaveBeenCalled();
  });

  it('처음이면 권한을 묻는다', async () => {
    mockNative = iosNative('notDetermined');
    await setWakeAlarm({ ...input, method: 'iosAlarmKit' });
    expect(mockNative.requestAuthorization).toHaveBeenCalled();
    expect(mockNative.schedule).toHaveBeenCalled();
  });

  it('거절돼 있으면 실패로 알려준다 (알림으로 몰래 바꾸지 않는다)', async () => {
    mockNative = iosNative('denied');
    await expect(setWakeAlarm({ ...input, method: 'iosAlarmKit' })).resolves.toEqual({
      ok: false,
      reason: 'alarmPermissionDenied',
    });
  });

  it('지난번에 앱이 만든 시스템 알람은 지운다', async () => {
    mockNative = iosNative();
    await setWakeAlarm({
      ...input,
      method: 'iosAlarmKit',
      previous: { id: 'l', wakeAt: '', createdAt: '', method: 'iosAlarmKit', externalIds: ['OLD'] },
    });
    expect(mockNative.cancel).toHaveBeenCalledWith('OLD');
  });

  it('모듈이 없으면(Expo Go, iOS 26 미만) 알림 3번으로 대체', async () => {
    mockNative = null;
    const res = await setWakeAlarm({ ...input, method: 'iosAlarmKit' });
    expect(res).toMatchObject({ ok: true, method: 'localNotification', fellBack: true });
    expect(scheduleNotificationAsync).toHaveBeenCalledTimes(3);
    const dates = (scheduleNotificationAsync as jest.Mock).mock.calls.map((c) => c[0].trigger.date.getMinutes());
    expect(dates).toEqual([55, 58, 1]);
  });

  it('예약이 실패하면 알림으로 대체', async () => {
    mockNative = iosNative();
    mockNative.schedule.mockRejectedValue(new Error('boom'));
    const res = await setWakeAlarm({ ...input, method: 'iosAlarmKit' });
    expect(res).toMatchObject({ ok: true, method: 'localNotification', fellBack: true });
  });
});

describe('Android 시계 앱', () => {
  beforeEach(() => jest.replaceProperty(Platform, 'OS', 'android'));

  it('시계 앱에 시·분과 문구로 알람을 만든다', async () => {
    mockNative = { isAvailable: jest.fn(() => true), setClockAlarm: jest.fn().mockResolvedValue(undefined) };
    const res = await setWakeAlarm({ ...input, method: 'androidClock' });
    expect(mockNative.setClockAlarm).toHaveBeenCalledWith(7, 55, '일어날 시간이에요');
    expect(res).toEqual({ ok: true, method: 'androidClock', fellBack: false });
  });

  it('시계 앱이 없으면 알림으로 대체', async () => {
    mockNative = { isAvailable: jest.fn(() => true), setClockAlarm: jest.fn().mockRejectedValue(new Error('none')) };
    const res = await setWakeAlarm({ ...input, method: 'androidClock' });
    expect(res).toMatchObject({ ok: true, method: 'localNotification', fellBack: true });
  });
});

describe('알림 방식', () => {
  it('직접 고르면 대체가 아니다', async () => {
    mockNative = iosNative();
    const res = await setWakeAlarm({ ...input, method: 'localNotification' });
    expect(res).toMatchObject({ ok: true, method: 'localNotification', fellBack: false });
    expect(mockNative.schedule).not.toHaveBeenCalled();
    expect((scheduleNotificationAsync as jest.Mock).mock.calls[0][0].content).toEqual({
      title: '일어날 시간이에요',
      body: '오전 9:00 출발이에요',
      sound: true,
    });
  });

  it('맞출 때마다 이전 알림 예약을 지운다', async () => {
    mockNative = null;
    await setWakeAlarm({ ...input, method: 'localNotification' });
    expect(cancelScheduledNotificationAsync).toHaveBeenCalledWith('wake-alarm-0');
    expect(cancelScheduledNotificationAsync).toHaveBeenCalledWith('wake-alarm-2');
  });

  it('알림 권한이 없으면 실패', async () => {
    mockNative = null;
    notifPermission.mockResolvedValue('denied');
    await expect(setWakeAlarm({ ...input, method: 'localNotification' })).resolves.toEqual({
      ok: false,
      reason: 'notificationPermissionDenied',
    });
  });
});

describe('알람 끄기', () => {
  it('시스템 알람은 그 ID로 지운다', async () => {
    mockNative = iosNative();
    const ok = await cancelWakeAlarm({
      id: 'l', wakeAt: '', createdAt: '', method: 'iosAlarmKit', externalIds: ['U1'],
    });
    expect(ok).toBe(true);
    expect(mockNative.cancel).toHaveBeenCalledWith('U1');
  });

  it('알림 방식은 예약된 알림을 지운다', async () => {
    mockNative = null;
    await cancelWakeAlarm({ id: 'l', wakeAt: '', createdAt: '', method: 'localNotification' });
    expect(cancelScheduledNotificationAsync).toHaveBeenCalledWith('wake-alarm-0');
  });

  it('안드로이드 시계 앱 알람은 앱이 지울 수 없다', async () => {
    await expect(
      cancelWakeAlarm({ id: 'l', wakeAt: '', createdAt: '', method: 'androidClock' }),
    ).resolves.toBe(false);
  });
});
