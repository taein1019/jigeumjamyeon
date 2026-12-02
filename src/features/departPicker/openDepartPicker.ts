import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { hhmmToDate, toHHmm } from '@/lib/sleepCalc';

export const MINUTE_STEP = 5;

/** 고른 시각이 지금보다 이르면(같은 분 포함) 내일로 계산된다 → 시트에 "오늘이 아니라 내일" 안내 */
export function isTomorrow(departTime: string, now: Date): boolean {
  const [h, m] = departTime.split(':').map(Number);
  return h * 60 + m <= now.getHours() * 60 + now.getMinutes();
}

interface OpenOptions {
  departTime: string;
  use24h: boolean;
  /** true면 1분 단위 (TimeCard 길게 누르기) */
  fine: boolean;
  /** 지정하면 메인 입력 대신 그 루틴의 기본 출발 시간을 바꾼다 */
  presetId?: string;
  onChange: (departTime: string) => void;
}

/**
 * iOS: 휠 피커가 들어 있는 시트(/depart-time)를 연다. 휠을 돌리는 즉시 저장된다.
 * Android: 시스템 시간 선택 대화상자를 바로 연다.
 */
export function openDepartPicker({ departTime, use24h, fine, presetId, onChange }: OpenOptions): void {
  if (Platform.OS === 'android') {
    DateTimePickerAndroid.open({
      value: hhmmToDate(departTime),
      mode: 'time',
      display: 'spinner',
      is24Hour: use24h,
      minuteInterval: fine ? 1 : MINUTE_STEP,
      onValueChange: (_event, date) => onChange(toHHmm(date)),
    });
    return;
  }
  const params: { fine?: string; presetId?: string } = {};
  if (fine) params.fine = '1';
  if (presetId) params.presetId = presetId;
  router.push({ pathname: '/depart-time', params });
}
