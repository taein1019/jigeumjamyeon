/**
 * 위젯이 읽을 수 있는 폴더로 공룡 그림 네 장을 복사한다.
 * 네 장이 모두 폴더에 있을 때만 폴더 URI를 돌려주고, 아니면 ''(위젯은 그림 없이 그린다).
 * Android 위젯은 없는 파일 경로를 받으면 그리기에 실패하므로 복사가 끝나기 전엔 경로를 내보내지 않는다.
 */
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

import type { DinoMood } from '@/lib/dinoMood';
import { WIDGET_DINO_MOODS, widgetDinoUri } from '@/lib/widgetDino';

import { getWidgetsDirectory, reportWidgetError } from '.';

const SOURCES: Record<DinoMood, number> = {
  awake: require('../../assets/widget/widget-dino-v1-awake.png'),
  sleepy: require('../../assets/widget/widget-dino-v1-sleepy.png'),
  tired: require('../../assets/widget/widget-dino-v1-tired.png'),
  angry: require('../../assets/widget/widget-dino-v1-angry.png'),
};

/** 절대 던지지 않는다. 오류는 reportWidgetError로 한 번만 알린다. */
export async function ensureWidgetDinoImages(): Promise<string> {
  try {
    const dir = getWidgetsDirectory();
    if (!dir) return '';
    for (const mood of WIDGET_DINO_MOODS) {
      const dest = new File(widgetDinoUri(dir, mood));
      if (dest.exists) continue;
      const asset = Asset.fromModule(SOURCES[mood]);
      await asset.downloadAsync();
      if (!asset.localUri) throw new Error(`위젯 그림을 불러오지 못했어요: ${mood}`);
      await new File(asset.localUri).copy(dest);
    }
    return dir;
  } catch (e) {
    reportWidgetError(e);
    return '';
  }
}
