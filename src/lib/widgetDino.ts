/** 위젯 공룡 그림 파일 이름과 경로. 그림을 바꾸면 v1을 올려 예전 복사본과 섞이지 않게 한다 */
import type { DinoMood } from './dinoMood';

export const WIDGET_DINO_MOODS: readonly DinoMood[] = ['awake', 'sleepy', 'tired', 'angry'];

export function widgetDinoFileName(mood: DinoMood): string {
  return `widget-dino-v1-${mood}.png`;
}

/** dir(끝 슬래시 유무 상관없음)과 파일 이름을 슬래시 하나로 잇는다. dir가 비면 '' */
export function widgetDinoUri(dir: string, mood: DinoMood): string {
  if (!dir) return '';
  return `${dir.replace(/\/+$/, '')}/${widgetDinoFileName(mood)}`;
}
