import { createId } from '@/lib/id';

import type { AlarmMethod, PersistedState, PrepItem, Preset } from './types';

export const DEFAULT_DEPART_TIME = '09:00';
export const DEFAULT_FALL_ASLEEP_MIN = 15;
export const DEFAULT_TARGET_SLEEP_MIN = 450;
/** 목표 수면 조절 범위 6~9시간, 30분 단위 */
export const TARGET_SLEEP_MIN = 360;
export const TARGET_SLEEP_MAX = 540;
export const TARGET_SLEEP_STEP = 30;
export const ALARM_LOG_LIMIT = 14;

/** 첫 실행 기본 항목: 씻기 30, 밥 20, 옷 10, 화장/머리 15(꺼짐), 이동 준비 5 */
const DEFAULT_ITEMS: Omit<PrepItem, 'id' | 'sortOrder'>[] = [
  { name: '씻기', minutes: 30, enabled: true },
  { name: '밥 먹기', minutes: 20, enabled: true },
  { name: '옷 입기', minutes: 10, enabled: true },
  { name: '화장/머리', minutes: 15, enabled: false },
  { name: '이동 준비', minutes: 5, enabled: true },
];

export function defaultAlarmMethod(platform: string): AlarmMethod {
  if (platform === 'android') return 'androidClock';
  if (platform === 'ios') return 'iosAlarmKit';
  return 'localNotification';
}

export function createDefaultPreset(now: Date, name = '평일 출근'): Preset {
  return {
    id: createId(),
    name,
    defaultDepartTime: DEFAULT_DEPART_TIME,
    bufferMin: 0,
    items: DEFAULT_ITEMS.map((item, i) => ({ ...item, id: createId(), sortOrder: i })),
    sortOrder: 0,
    createdAt: now.toISOString(),
  };
}

export function createDefaultState(now: Date, platform: string): PersistedState {
  const preset = createDefaultPreset(now);
  return {
    schemaVersion: 6,
    presets: [preset],
    settings: {
      activePresetId: preset.id,
      fallAsleepMin: DEFAULT_FALL_ASLEEP_MIN,
      targetSleepMin: DEFAULT_TARGET_SLEEP_MIN,
      cycleMode: false,
      use24h: false,
      bedtimeReminderOn: false,
      bedtimeReminderMin: 10,
      themeMode: 'dark',
      alarmMethod: defaultAlarmMethod(platform),
      onboardingDone: false,
      sleepSound: 'rain',
      sleepTimerMin: 30,
      weekSchedule: Array<string | null>(7).fill(preset.id),
    },
    lastInput: {
      targetSleepMin: DEFAULT_TARGET_SLEEP_MIN,
    },
    alarmLogs: [],
    sleepLogs: [],
    sleepModeOpens: [],
    dinoTaps: 0,
  };
}
