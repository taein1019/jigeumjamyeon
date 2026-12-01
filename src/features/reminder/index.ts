import { Alert } from 'react-native';

/** 취침 알림 받기 — 7단계에서 expo-notifications로 구현한다. */
export async function enableBedtimeReminder(_bedAt: Date): Promise<void> {
  Alert.alert('취침 알림은 준비 중이에요', '7단계에서 연결해요.');
}
