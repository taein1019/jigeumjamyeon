import { Alert } from 'react-native';

/**
 * 기상 알람 맞추기 — 8단계에서 플랫폼별로 구현한다.
 * (Android: 시계 앱 인텐트 / iOS: AlarmKit, iOS 26 미만은 로컬 알림)
 */
export async function setWakeAlarm(_wakeAt: Date): Promise<void> {
  Alert.alert('알람 연동은 준비 중이에요', '8단계에서 기기 알람과 연결해요.');
}
