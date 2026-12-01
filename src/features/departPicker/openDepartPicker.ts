import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { hhmmToDate, toHHmm } from '@/lib/sleepCalc';

export const MINUTE_STEP = 5;

interface OpenOptions {
  departTime: string;
  use24h: boolean;
  /** true면 1분 단위 (TimeCard 길게 누르기) */
  fine: boolean;
  onChange: (departTime: string) => void;
}

/**
 * iOS: 휠 피커가 들어 있는 시트(/depart-time)를 연다. 휠을 돌리는 즉시 결과가 바뀐다.
 * Android: 시스템 시간 선택 대화상자를 바로 연다.
 */
export function openDepartPicker({ departTime, use24h, fine, onChange }: OpenOptions): void {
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
  router.push(fine ? { pathname: '/depart-time', params: { fine: '1' } } : '/depart-time');
}
