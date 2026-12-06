/**
 * expo-widgets를 감싸는 유일한 창구. 라이브러리는 이 폴더 밖에서 쓰지 않는다.
 * 웹·Jest에서는 네이티브 모듈이 없으므로 아무것도 불러오지 않고, 어떤 오류도 앱으로 던지지 않는다.
 */
import { Platform } from 'react-native';

import type { WidgetProps } from './types';

export type { WidgetProps } from './types';

type WidgetHandle = {
  updateTimeline?: (entries: { date: Date; props: WidgetProps }[]) => void;
  updateSnapshot: (props: WidgetProps) => void;
};

let warned = false;
function warnOnce(error: unknown) {
  if (warned) return;
  warned = true;
  console.warn('[widgets] 위젯 갱신에 실패했어요', error);
}

/** 위젯 값을 만들다 난 오류도 같은 한 번짜리 경고로 보낸다(앱으로 던지지 않는다). */
export function reportWidgetError(error: unknown): void {
  warnOnce(error);
}

/** 위젯이 읽는 공유 폴더 URI. 없거나 웹·Jest면 ''. */
export function getWidgetsDirectory(): string {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return '';
  if (process.env.JEST_WORKER_ID !== undefined) return '';
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const dir = (require('expo-widgets') as { widgetsDirectory?: string | null }).widgetsDirectory;
    return dir || '';
  } catch (e) {
    warnOnce(e);
    return '';
  }
}

let handle: WidgetHandle | null | undefined;
/** 플랫폼별 레이아웃 파일(.tsx / .android.tsx)을 처음 쓸 때 한 번만 불러온다. */
function getWidget(): WidgetHandle | null {
  if (handle !== undefined) return handle;
  handle = null;
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return handle;
  // Jest에서는 네이티브 모듈을 부르지 않는다
  if (process.env.JEST_WORKER_ID !== undefined) return handle;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    handle = (require('./SleepNowWidget') as { default: WidgetHandle }).default;
  } catch (e) {
    warnOnce(e);
  }
  return handle;
}

/** 앱이 뜰 때 한 번 불러 위젯 레이아웃을 네이티브에 등록한다(createWidget이 실행돼야 위젯이 그려진다). */
export function initWidgets(): void {
  getWidget();
}

/** iOS만: 시각별 내용을 예약한다. */
export function pushTimeline(entries: { date: Date; props: WidgetProps }[]): void {
  if (Platform.OS !== 'ios') return;
  try {
    getWidget()?.updateTimeline?.(entries);
  } catch (e) {
    warnOnce(e);
  }
}

/** Android만: 지금 보일 내용 하나를 정한다. */
export function pushSnapshot(props: WidgetProps): void {
  if (Platform.OS !== 'android') return;
  try {
    getWidget()?.updateSnapshot(props);
  } catch (e) {
    warnOnce(e);
  }
}
