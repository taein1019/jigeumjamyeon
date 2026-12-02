/**
 * 기상 알람 맞추기 — 설정의 방식대로 하되, 안 되면 알림으로 대체한다.
 *  - iosAlarmKit: 시스템 알람 (iOS 26+). 무음 모드에서도 울린다. 이전에 앱이 만든 알람은 지운다.
 *  - androidClock: 기본 시계 앱에 알람 생성. 앱이 지울 수 없어 기록으로 중복을 안내한다.
 *  - localNotification: 로컬 알림 3번 (정각, +3분, +6분). 무음·집중 모드에선 소리가 안 날 수 있다.
 */
import { WakeAlarm } from '@modules/wake-alarm';
import { addMinutes } from 'date-fns';
import {
  cancelScheduledNotificationAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

import type { AlarmLog, AlarmMethod } from '@/store/types';

import { ensureAndroidChannel, requestNotificationPermission, REMINDER_CHANNEL_ID } from '../notifications/permission';

/** 시스템 알람·알림 제목 (AlarmKit 알람 화면에는 제목만 보인다) */
export const ALARM_TITLE = '일어날 시간이에요';
/** 알림 방식: 정각과 그 뒤 몇 분마다 다시 알린다 */
export const NOTIFICATION_REPEATS_MIN = [0, 3, 6];
const notificationId = (i: number) => `wake-alarm-${i}`;

export type AlarmFailure = 'alarmPermissionDenied' | 'notificationPermissionDenied';

export type SetAlarmResult =
  | {
      ok: true;
      method: AlarmMethod;
      /** 원하던 방식이 안 돼서 알림으로 대체했는지 */
      fellBack: boolean;
      externalIds?: string[];
    }
  | { ok: false; reason: AlarmFailure };

interface SetAlarmInput {
  wakeAt: Date;
  /** 알림 문구에 쓴다. 예: "오전 9:00 출발" */
  body: string;
  method: AlarmMethod;
  /** 지난번에 앱이 만든 알람 — 지울 수 있으면 지운다 */
  previous?: AlarmLog;
}

export async function setWakeAlarm({ wakeAt, body, method, previous }: SetAlarmInput): Promise<SetAlarmResult> {
  await cancelPrevious(previous);

  if (method === 'iosAlarmKit' && Platform.OS === 'ios') {
    const result = await tryAlarmKit(wakeAt);
    if (result !== 'unavailable') return result;
    return withNotifications(wakeAt, body, true);
  }

  if (method === 'androidClock' && Platform.OS === 'android') {
    const ok = await tryClockApp(wakeAt);
    if (ok) return { ok: true, method: 'androidClock', fellBack: false };
    return withNotifications(wakeAt, body, true);
  }

  return withNotifications(wakeAt, body, false);
}

async function tryAlarmKit(wakeAt: Date): Promise<SetAlarmResult | 'unavailable'> {
  if (!WakeAlarm?.isAvailable()) return 'unavailable';
  let state = WakeAlarm.getAuthorizationState();
  if (state === 'notDetermined') state = await WakeAlarm.requestAuthorization();
  if (state === 'denied') return { ok: false, reason: 'alarmPermissionDenied' };
  if (state !== 'authorized') return 'unavailable';
  try {
    const id = await WakeAlarm.schedule(wakeAt.getTime(), ALARM_TITLE);
    return { ok: true, method: 'iosAlarmKit', fellBack: false, externalIds: [id] };
  } catch {
    return 'unavailable';
  }
}

async function tryClockApp(wakeAt: Date): Promise<boolean> {
  if (!WakeAlarm?.isAvailable()) return false;
  try {
    await WakeAlarm.setClockAlarm(wakeAt.getHours(), wakeAt.getMinutes(), ALARM_TITLE);
    return true;
  } catch {
    return false;
  }
}

async function withNotifications(wakeAt: Date, body: string, fellBack: boolean): Promise<SetAlarmResult> {
  if ((await requestNotificationPermission()) !== 'granted') {
    return { ok: false, reason: 'notificationPermissionDenied' };
  }
  await ensureAndroidChannel();
  const ids: string[] = [];
  for (const [i, offset] of NOTIFICATION_REPEATS_MIN.entries()) {
    const id = notificationId(i);
    await scheduleNotificationAsync({
      identifier: id,
      content: { title: i === 0 ? ALARM_TITLE : `${ALARM_TITLE} (다시 알림)`, body, sound: true },
      trigger: {
        type: SchedulableTriggerInputTypes.DATE,
        date: addMinutes(wakeAt, offset),
        channelId: REMINDER_CHANNEL_ID,
      },
    });
    ids.push(id);
  }
  return { ok: true, method: 'localNotification', fellBack, externalIds: ids };
}

/** 앱이 만든 알람만 지울 수 있다 (시계 앱 알람은 앱이 지우지 못한다). */
async function cancelPrevious(previous?: AlarmLog): Promise<void> {
  // 알림 방식의 예약은 ID가 고정이라 기록이 없어도 지운다
  await Promise.all(
    NOTIFICATION_REPEATS_MIN.map((_, i) => cancelScheduledNotificationAsync(notificationId(i)).catch(() => {})),
  );
  if (previous?.method === 'iosAlarmKit' && WakeAlarm?.isAvailable()) {
    await Promise.all((previous.externalIds ?? []).map((id) => WakeAlarm!.cancel(id).catch(() => {})));
  }
}

/** 앱이 직접 끌 수 있는 방식인가 (안드로이드 시계 앱 알람은 앱이 지울 수 없다) */
export function canCancelAlarm(method: AlarmMethod): boolean {
  return method !== 'androidClock';
}

/** "알람 끄기" — 앱이 만든 시스템 알람·알림 예약을 지운다. 지울 수 없는 방식이면 false */
export async function cancelWakeAlarm(log: AlarmLog): Promise<boolean> {
  if (!canCancelAlarm(log.method)) return false;
  await cancelPrevious(log);
  return true;
}
