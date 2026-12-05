/**
 * 잠들기 모드의 숨쉬기 안내 — 경과 시간으로 지금 들이쉬는지 내쉬는지와 남은 숨 횟수를 정한다. 순수 함수.
 *  들이쉬기 4초 + 내쉬기 6초를 6번 되풀이해 60초 동안 이어진다.
 */
export const BREATH_IN_MS = 4000;
export const BREATH_OUT_MS = 6000;
export const BREATH_COUNT = 6;
export const BREATH_TOTAL_MS = (BREATH_IN_MS + BREATH_OUT_MS) * BREATH_COUNT;

export type BreathStep =
  | {
      phase: 'in' | 'out';
      /** 이 단계 안에서 0~1 */
      progress: number;
      /** 지금 숨을 포함한 남은 횟수 */
      breathsLeft: number;
    }
  | { phase: 'done' };

export function breathStep(elapsedMs: number): BreathStep {
  const t = Math.max(0, elapsedMs);
  if (t >= BREATH_TOTAL_MS) return { phase: 'done' };
  const cycle = BREATH_IN_MS + BREATH_OUT_MS;
  const index = Math.floor(t / cycle);
  const within = t - index * cycle;
  const breathsLeft = BREATH_COUNT - index;
  if (within < BREATH_IN_MS) {
    return { phase: 'in', progress: within / BREATH_IN_MS, breathsLeft };
  }
  return { phase: 'out', progress: (within - BREATH_IN_MS) / BREATH_OUT_MS, breathsLeft };
}
