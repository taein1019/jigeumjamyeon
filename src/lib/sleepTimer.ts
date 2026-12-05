/**
 * 잠들기 모드의 수면 소리 타이머 — 끝 시각과 지금 시각으로 소리 크기(페이드 아웃)와 종료 여부를 정한다. 순수 함수.
 *  끝 시각 = 시작 + 타이머. 알람이 맞춰져 있으면 알람 1분 전보다 늦지 않게 당긴다
 *  (알림 방식 알람이 잠 소리에 묻히지 않게).
 *  끝나기 60초 전까지 1, 그 뒤 0까지 선형으로 줄고, 끝 이후는 0.
 */
export const SLEEP_FADE_MS = 60000;
/** 알람이 맞춰져 있으면 그보다 이만큼 먼저 소리를 다 끈다 */
export const SLEEP_ALARM_GAP_MS = 60000;

const MS_PER_MIN = 60000;

/** 소리가 다 꺼지는 시각(ms). alarmAt은 맞춰 둔 알람의 기상 시각(ms), 없으면 null */
export function sleepEndAt(startedAtMs: number, timerMin: number, alarmAtMs: number | null = null): number {
  const byTimer = startedAtMs + timerMin * MS_PER_MIN;
  return alarmAtMs === null ? byTimer : Math.min(byTimer, alarmAtMs - SLEEP_ALARM_GAP_MS);
}

export function sleepVolumeAt(nowMs: number, endAtMs: number): number {
  const remaining = endAtMs - nowMs;
  if (remaining <= 0) return 0;
  if (remaining >= SLEEP_FADE_MS) return 1;
  return remaining / SLEEP_FADE_MS;
}

export function isSleepOverAt(nowMs: number, endAtMs: number): boolean {
  return nowMs >= endAtMs;
}
