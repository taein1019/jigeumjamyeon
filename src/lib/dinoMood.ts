/**
 * 메인 화면 아기 공룡의 상태 — 누울 시각까지 남은 시간과 수면 상태(tone)로 정한다. 순수 함수.
 *  awake  : 누울 시각까지 30분 넘게 남음 (손 흔들기)
 *  sleepy : 30분 이하로 남았거나 막 됨 (하품 + Z)
 *  tired  : 누울 시각이 지났고 60분 미만 (엎드려 폰 보기)
 *  angry  : 60분 이상 지났거나, 잠이 5시간 미만(danger)이거나, 이미 늦음(late)
 */
import type { SleepTone } from './sleepTone';

export type DinoMood = 'awake' | 'sleepy' | 'tired' | 'angry';

export const SLEEPY_BEFORE_MIN = 30;
export const ANGRY_AFTER_MIN = 60;

export function dinoMood(untilBedMin: number, tone: SleepTone): DinoMood {
  if (tone === 'late' || tone === 'danger') return 'angry';
  if (untilBedMin <= -ANGRY_AFTER_MIN) return 'angry';
  if (untilBedMin < 0) return 'tired';
  if (untilBedMin <= SLEEPY_BEFORE_MIN) return 'sleepy';
  return 'awake';
}
