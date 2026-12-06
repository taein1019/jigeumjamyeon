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
  /** 이 루틴 요일의 나가는 시간 (그 밤 예외로 덮지 않았을 때) */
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

/** 요일. Date.getDay()와 같다 (0=일 … 6=토) */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** 길이 7, 인덱스 = Date.getDay(). 값 = 루틴 id 또는 null(쉬는 날) */
export type WeekSchedule = (string | null)[];
/** 그 날짜 하루만 요일표를 덮어쓰는 예외 (date = 로컬 'yyyy-MM-dd') */
export type NightOverride =
  | { date: string; kind: 'work'; presetId: string; departTime?: HHmm; wakeTime?: HHmm }
  | { date: string; kind: 'rest' };

export interface Settings {
  /** 루틴 화면에서 지금 편집 중인 루틴. 계산에는 쓰지 않는다 (계산은 weekSchedule + nightOverride) */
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
  weekSchedule: WeekSchedule;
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
  targetSleepMin: number;
  /** 그 밤 하나만 바꾼 나가는 시간·기상 시각·쉬는 날 (하나만 둔다) */
  nightOverride?: NightOverride;
}

export interface PersistedState {
  schemaVersion: 6;
  presets: Preset[];
  settings: Settings;
  lastInput: LastInput;
  alarmLogs: AlarmLog[];
  /** 깬 날짜별 수면 기록, 날짜 내림차순 */
  sleepLogs: SleepLogEntry[];
  /** 잠들기 모드를 연 시각(ISO), 최근 것이 앞, 최근 5개만 */
  sleepModeOpens: string[];
  /** 메인 화면 공룡을 누른 횟수 (말풍선 안내를 숨길 때까지만 센다) */
  dinoTaps: number;
}

export type SleepLogSource = 'confirmed' | 'edited' | 'manual';
/** 깬 날짜(로컬 yyyy-MM-dd)별 수면 기록. 건너뛰기는 그날 아침 카드를 다시 띄우지 않기 위한 표시 */
export type SleepLogEntry =
  | { date: string; sleptAt: string; wokeAt: string; source: SleepLogSource }
  | { date: string; skipped: true };
