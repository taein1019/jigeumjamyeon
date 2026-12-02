/**
 * 메인 화면의 상태 신호 — 큰 숫자 색, 상태 알약 문구·아이콘·배경은 모두 이 결과 하나로 정한다.
 *  late   : 준비 시간 > 출발까지 남은 시간 (이미 늦음)
 *  good   : 지금 자면 잘 수 있는 시간 >= 목표 수면
 *  warn   : 5시간 <= 수면 < 목표 수면
 *  danger : 수면 < 5시간
 */
export type SleepTone = 'good' | 'warn' | 'danger' | 'late';

export const DANGER_BELOW_MIN = 5 * 60;

export function getSleepTone(sleepMin: number, targetMin: number, late: boolean): SleepTone {
  if (late) return 'late';
  if (sleepMin >= targetMin) return 'good';
  if (sleepMin >= DANGER_BELOW_MIN) return 'warn';
  return 'danger';
}

/** 상태 → 색 토큰 이름 (late는 위험색) */
export function toneColor(tone: SleepTone): 'good' | 'warn' | 'danger' {
  return tone === 'late' ? 'danger' : tone;
}
