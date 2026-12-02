/** 로컬 저장 데이터 모델 (서버 전송 없음). 시각은 'HH:mm', 일시는 ISO 문자열. */

export type HHmm = string;

export interface PrepItem {
  id: string;
  name: string;
  minutes: number;
  enabled: boolean;
  sortOrder: number;
}

export interface Preset {
  id: string;
  name: string;
  /** 프리셋을 고르면 메인 출발 시간이 이 값으로 바뀐다 */
  defaultDepartTime: HHmm;
  bufferMin: number;
  items: PrepItem[];
  sortOrder: number;
  createdAt: string;
}

export type AlarmMethod = 'androidClock' | 'iosAlarmKit' | 'localNotification';
export type ThemeMode = 'dark' | 'light' | 'system';
export type BedtimeReminderMin = 0 | 10 | 30 | null;

export interface Settings {
  activePresetId: string;
  fallAsleepMin: number;
  /** 기본 목표 수면. 메인에서 −/+ 한 값은 lastInput에 따로 저장 */
  targetSleepMin: number;
  cycleMode: boolean;
  use24h: boolean;
  bedtimeReminderMin: BedtimeReminderMin;
  themeMode: ThemeMode;
  alarmMethod: AlarmMethod;
  onboardingDone: boolean;
}

export interface AlarmLog {
  id: string;
  wakeAt: string;
  method: AlarmMethod;
  createdAt: string;
  /** 앱이 나중에 지울 수 있는 알람의 ID (AlarmKit UUID, 알림 ID들). 시계 앱 알람은 없음 */
  externalIds?: string[];
}

export interface LastInput {
  departTime: HHmm;
  targetSleepMin: number;
}

export interface PersistedState {
  schemaVersion: 1;
  presets: Preset[];
  settings: Settings;
  lastInput: LastInput;
  alarmLogs: AlarmLog[];
}
