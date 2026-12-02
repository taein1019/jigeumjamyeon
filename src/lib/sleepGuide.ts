/**
 * 목표 수면 권장 안내 — 순수 함수.
 * - 성인 권장 수면 7~9시간 (미국수면재단·미국수면의학회)
 * - 잠은 약 90분 주기로 돌아서, 주기가 끝날 때 깨면 덜 피곤하다
 */
import { TARGET_SLEEP_MAX, TARGET_SLEEP_MIN, TARGET_SLEEP_STEP } from '@/store/defaults';

import { CYCLE_MIN } from './sleepCalc';

export const RECOMMENDED_SLEEP = { min: 7 * 60, max: 9 * 60 } as const;
/** 권장 범위 안이면서 주기에 맞는 가운데 값 */
export const BEST_SLEEP_MIN = 450;

export interface TargetSleepOption {
  minutes: number;
  recommended: boolean;
  /** 90분 주기에 딱 맞으면 주기 수, 아니면 null */
  cycles: number | null;
  best: boolean;
  /** "권장 · 깨기 편해요" 같은 짧은 표시. 없으면 빈 문자열 */
  tag: string;
}

export function targetSleepOptions(): TargetSleepOption[] {
  const options: TargetSleepOption[] = [];
  for (let minutes = TARGET_SLEEP_MIN; minutes <= TARGET_SLEEP_MAX; minutes += TARGET_SLEEP_STEP) {
    const recommended = minutes >= RECOMMENDED_SLEEP.min && minutes <= RECOMMENDED_SLEEP.max;
    const cycles = minutes % CYCLE_MIN === 0 ? minutes / CYCLE_MIN : null;
    const best = minutes === BEST_SLEEP_MIN;
    const parts = [best ? '추천' : recommended ? '권장' : null, cycles ? '깨기 편해요' : null].filter(Boolean);
    options.push({ minutes, recommended, cycles, best, tag: parts.join(' · ') });
  }
  return options;
}
