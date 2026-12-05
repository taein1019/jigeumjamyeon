/**
 * 잠들기 모드에서 고를 수 있는 잠 소리 목록 (화면에 보이는 순서).
 * 파일은 90초 이음새 없는 루프 — 출처는 assets/sounds/CREDITS.md
 */
import type { SleepSoundId } from '@/store/types';

export interface SleepSound {
  id: SleepSoundId;
  label: string;
  source: number;
}

export const SLEEP_SOUNDS: readonly SleepSound[] = [
  { id: 'rain', label: '빗소리', source: require('../../../assets/sounds/rain.m4a') },
  { id: 'waves', label: '파도', source: require('../../../assets/sounds/waves.m4a') },
  { id: 'crickets', label: '풀벌레', source: require('../../../assets/sounds/crickets.m4a') },
  { id: 'brown', label: '잔잔한 소음', source: require('../../../assets/sounds/brown.m4a') },
];

export function sleepSoundLabel(id: SleepSoundId): string {
  return SLEEP_SOUNDS.find((s) => s.id === id)?.label ?? id;
}
