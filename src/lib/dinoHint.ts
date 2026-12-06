/**
 * 메인 화면 공룡 말풍선 — 공룡을 DINO_HINT_TAPS번 누른 뒤로는 숨긴다. 순수 함수.
 */
import type { DinoMood } from './dinoMood';

export const DINO_HINT_TAPS = 3;

export function dinoBubbleText(mood: DinoMood): string {
  if (mood === 'tired') return '졸려요… 저를 눌러 주세요';
  if (mood === 'angry') return '얼른 저를 눌러 주세요!';
  return '잘 때 저를 눌러 주세요!';
}

export function showDinoBubble(taps: number): boolean {
  return taps < DINO_HINT_TAPS;
}
