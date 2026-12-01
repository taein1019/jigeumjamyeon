import { Alert, Linking } from 'react-native';

import { requestNotificationPermission } from '../notifications/permission';

/**
 * 알림 권한을 확인하고, 없으면 요청한다.
 * 거절된 상태면 기기 설정으로 안내한다. 허용되면 true.
 */
export async function ensureReminderPermission(): Promise<boolean> {
  const permission = await requestNotificationPermission();
  if (permission === 'granted') return true;
  Alert.alert('알림이 꺼져 있어요', '기기 설정에서 「지금 자면」의 알림을 켜 주세요.', [
    { text: '닫기', style: 'cancel' },
    { text: '설정 열기', onPress: () => Linking.openSettings() },
  ]);
  return false;
}
