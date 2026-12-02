import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { Platform } from 'react-native';

import { hhmmToDate, resolveWakeAt, toHHmm } from '@/lib/sleepCalc';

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

export type WakeProblem = 'past' | 'tooFar';

export const WAKE_PROBLEM_TEXT: Record<WakeProblem, string> = {
  past: '이미 지난 시간이에요. 더 늦은 시간을 골라요',
  tooFar: '나가기 전 12시간 안에서 골라요',
};

/**
 * 고른 기상 시:분 → 저장할 값. 자동 계산(출발 − 준비)과 같으면 null(자동으로 되돌림).
 * 지난 시각이거나 출발보다 12시간 넘게 앞서면 problem.
 */
export function wakeTimeToSave(
  now: Date,
  departAt: Date,
  autoWakeAt: Date,
  wakeTime: string,
): { save: string | null } | { problem: WakeProblem } {
  const resolved = resolveWakeAt(now, departAt, wakeTime);
  if ('problem' in resolved) return { problem: resolved.problem };
  return { save: wakeTime === toHHmm(autoWakeAt) ? null : wakeTime };
}

/**
 * 일어날 시간 고르기.
 * iOS: 휠 시트(/depart-time?kind=wake). Android: 시스템 시간 선택 대화상자 → onChange.
 */
export function openWakePicker({
  wakeTime,
  use24h,
  onChange,
}: {
  wakeTime: string;
  use24h: boolean;
  onChange: (wakeTime: string) => void;
}): void {
  if (Platform.OS === 'android') {
    DateTimePickerAndroid.open({
      value: hhmmToDate(wakeTime),
      mode: 'time',
      display: 'spinner',
      is24Hour: use24h,
      minuteInterval: MINUTE_STEP,
      onValueChange: (_event, date) => onChange(toHHmm(date)),
    });
    return;
  }
  router.push({ pathname: '/depart-time', params: { kind: 'wake' } });
}
