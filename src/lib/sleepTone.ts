/** "지금 자면" 숫자 색: 7시간 이상 good / 5~7시간 warn / 5시간 미만 danger */
export type SleepTone = 'good' | 'warn' | 'danger';

export const GOOD_FROM_MIN = 7 * 60;
export const WARN_FROM_MIN = 5 * 60;

export function sleepTone(sleepMin: number): SleepTone {
  if (sleepMin >= GOOD_FROM_MIN) return 'good';
  if (sleepMin >= WARN_FROM_MIN) return 'warn';
  return 'danger';
}
