import { FALL_ASLEEP_MAX, FALL_ASLEEP_STEP } from '@/store/settingsActions';
import type { AlarmMethod, BedtimeReminderMin, Settings, ThemeMode } from '@/store/types';

export interface ChoiceOption<V> {
  value: V;
  label: string;
  hint?: string;
}

export type ChoiceField = 'fallAsleep' | 'reminder' | 'alarmMethod' | 'theme';

export const THEME_OPTIONS: ChoiceOption<ThemeMode>[] = [
  { value: 'dark', label: '다크' },
  { value: 'light', label: '라이트' },
  { value: 'system', label: '시스템 따라가기' },
];

export const REMINDER_OPTIONS: ChoiceOption<BedtimeReminderMin>[] = [
  { value: 0, label: '정각' },
  { value: 10, label: '10분 전' },
  { value: 30, label: '30분 전' },
];

export const FALL_ASLEEP_OPTIONS: ChoiceOption<number>[] = Array.from(
  { length: FALL_ASLEEP_MAX / FALL_ASLEEP_STEP + 1 },
  (_, i) => ({ value: i * FALL_ASLEEP_STEP, label: `${i * FALL_ASLEEP_STEP}분` }),
);

/** 플랫폼마다 고를 수 있는 기상 알람 방식 */
export function alarmOptions(platform: string): ChoiceOption<AlarmMethod>[] {
  const notification: ChoiceOption<AlarmMethod> = {
    value: 'localNotification',
    label: '알림',
    hint: '무음·집중 모드에서는 소리가 나지 않을 수 있어요',
  };
  if (platform === 'android') {
    return [
      { value: 'androidClock', label: '시계 앱', hint: '기본 시계 앱에 알람을 만들어요. 가장 확실해요' },
      notification,
    ];
  }
  return [
    { value: 'iosAlarmKit', label: '시스템 알람', hint: '무음 모드에서도 울려요 (iOS 26 이상)' },
    notification,
  ];
}

export const CHOICE_TITLE: Record<ChoiceField, string> = {
  fallAsleep: '잠들기까지 걸리는 시간',
  reminder: '잠자리 알림 시간',
  alarmMethod: '기상 알람 방식',
  theme: '테마',
};

export function optionsFor(field: ChoiceField, platform: string): ChoiceOption<any>[] {
  switch (field) {
    case 'fallAsleep':
      return FALL_ASLEEP_OPTIONS;
    case 'reminder':
      return REMINDER_OPTIONS;
    case 'alarmMethod':
      return alarmOptions(platform);
    case 'theme':
      return THEME_OPTIONS;
  }
}

export function currentValue(field: ChoiceField, s: Settings): number | string {
  switch (field) {
    case 'fallAsleep':
      return s.fallAsleepMin;
    case 'reminder':
      return s.bedtimeReminderMin;
    case 'alarmMethod':
      return s.alarmMethod;
    case 'theme':
      return s.themeMode;
  }
}

/** 설정 화면 오른쪽에 보이는 값 */
export function valueLabel(field: ChoiceField, s: Settings, platform: string): string {
  const v = currentValue(field, s);
  return optionsFor(field, platform).find((o) => o.value === v)?.label ?? String(v);
}
