import { widgetPropsAt } from '@/lib/widgetTimeline';
import { useAppStore } from '@/store/useAppStore';

import { initWidgets, pushSnapshot, pushTimeline, reportWidgetError } from '..';

describe('widgets 래퍼', () => {
  it('Jest에서는 라이브러리를 부르지 않고 오류도 던지지 않는다', () => {
    const { presets, settings, lastInput, sleepLogs } = useAppStore.getState();
    const props = widgetPropsAt(new Date(), { presets, settings, lastInput, sleepLogs });
    expect(() => {
      initWidgets();
      pushTimeline([{ date: new Date(), props }]);
      pushSnapshot(props);
    }).not.toThrow();
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    expect(require('expo-widgets').createWidget).not.toHaveBeenCalled();
  });

  it('reportWidgetError는 던지지 않고 한 번만 경고한다', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    expect(() => {
      reportWidgetError(new Error('a'));
      reportWidgetError(new Error('b'));
    }).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});
