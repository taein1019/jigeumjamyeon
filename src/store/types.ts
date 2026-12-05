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
/** 잠자리 알림 시간: 자야 할 시각 정각 / 10분 전 / 30분 전 */
export type BedtimeReminderMin = 0 | 10 | 30;

/** 잠들기 모드 소리: 빗소리 / 파도 / 귀뚜라미 / 브라운 노이즈, 또는 끔 */
export type SleepSoundId = 'rain' | 'waves' | 'crickets' | 'brown';
export type SleepSoundChoice = SleepSoundId | 'off';
/** 잠들기 모드 타이머(분) */
export type SleepTimerMin = 15 | 30 | 60;

export interface Settings {
  activePresetId: string;
  fallAsleepMin: number;
  /** 목표 수면 (메인·설정이 같은 값을 쓴다. lastInput.targetSleepMin과 함께 바뀜) */
  targetSleepMin: number;
  cycleMode: boolean;
  use24h: boolean;
  /** 메인의 "자기 10분 전에 알려주기" 스위치 */
  bedtimeReminderOn: boolean;
  bedtimeReminderMin: BedtimeReminderMin;
  themeMode: ThemeMode;
  alarmMethod: AlarmMethod;
  onboardingDone: boolean;
  sleepSound: SleepSoundChoice;
  sleepTimerMin: SleepTimerMin;
}

export interface AlarmLog {
  id: string;
  wakeAt: string;
  method: AlarmMethod;
  createdAt: string;
  /** 앱이 나중에 지울 수 있는 알람의 ID (AlarmKit UUID, 알림 ID들). 시계 앱 알람은 없음 */
  externalIds?: string[];
  /** 사용자가 "알람 끄기"로 취소한 시각 */
  cancelledAt?: string;
}

export interface LastInput {
  departTime: HHmm;
  /** 직접 정한 기상 시각. 없으면 출발 − 준비로 계산 */
  wakeTime?: HHmm;
  targetSleepMin: number;
}

export interface PersistedState {
  schemaVersion: 3;
  presets: Preset[];
  settings: Settings;
  lastInput: LastInput;
  alarmLogs: AlarmLog[];
}
