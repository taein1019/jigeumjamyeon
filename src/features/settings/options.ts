import type { SegmentOption } from '@/components';
import type { AlarmMethod, BedtimeReminderMin, ThemeMode } from '@/store/types';

export const THEME_OPTIONS: SegmentOption<ThemeMode>[] = [
  { value: 'dark', label: '다크' },
  { value: 'light', label: '라이트' },
  { value: 'system', label: '시스템' },
];

export const REMINDER_OPTIONS: SegmentOption<BedtimeReminderMin>[] = [
  { value: null, label: '끄기', a11y: '취침 알림 끄기' },
  { value: 0, label: '정각', a11y: '자야 할 시간 정각에' },
  { value: 10, label: '10분 전' },
  { value: 30, label: '30분 전' },
];

interface AlarmOption extends SegmentOption<AlarmMethod> {
  hint: string;
}

/** 플랫폼마다 고를 수 있는 기상 알람 방식 */
export function alarmOptions(platform: string): AlarmOption[] {
  const notification: AlarmOption = {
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
