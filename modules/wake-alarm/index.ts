import { requireOptionalNativeModule } from 'expo';

export type AlarmKitAuthState = 'authorized' | 'denied' | 'notDetermined' | 'unavailable';

/** iOS: AlarmKit (iOS 26+) */
export interface WakeAlarmIOS {
  isAvailable(): boolean;
  getAuthorizationState(): AlarmKitAuthState;
  requestAuthorization(): Promise<AlarmKitAuthState>;
  /** 알람 ID(UUID)를 돌려준다 */
  schedule(timestampMs: number, title: string): Promise<string>;
  cancel(id: string): Promise<void>;
}

/** Android: 시계 앱 인텐트 */
export interface WakeAlarmAndroid {
  isAvailable(): boolean;
  setClockAlarm(hour: number, minute: number, message: string): Promise<void>;
}

/**
 * 네이티브 모듈. Expo Go처럼 모듈이 빌드에 없으면 null — 호출하는 쪽에서 알림 방식으로 대체한다.
 */
export const WakeAlarm = requireOptionalNativeModule<WakeAlarmIOS & WakeAlarmAndroid>('WakeAlarm');
