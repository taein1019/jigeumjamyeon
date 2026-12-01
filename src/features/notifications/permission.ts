import {
  AndroidImportance,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  type NotificationPermissionsStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';

export type NotifPermission = 'granted' | 'denied' | 'undetermined';

/** 안드로이드 알림 채널. 안드로이드 13+는 채널이 있어야 권한 요청 창이 뜬다. */
export const REMINDER_CHANNEL_ID = 'reminders';

export function toPermission(status: NotificationPermissionsStatus): NotifPermission {
  if (status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL) return 'granted';
  return status.status === 'denied' ? 'denied' : 'undetermined';
}

export async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: '취침·기상 알림',
    importance: AndroidImportance.HIGH,
  });
}

export async function getNotificationPermission(): Promise<NotifPermission> {
  return toPermission(await getPermissionsAsync());
}

/** 이미 허용됐으면 묻지 않는다. 다시 물을 수 없는 상태면 'denied'. */
export async function requestNotificationPermission(): Promise<NotifPermission> {
  await ensureAndroidChannel();
  const current = await getPermissionsAsync();
  if (toPermission(current) === 'granted') return 'granted';
  if (!current.canAskAgain) return 'denied';
  const next = await requestPermissionsAsync({
    ios: { allowAlert: true, allowSound: true, allowBadge: false },
  });
  return toPermission(next);
}
