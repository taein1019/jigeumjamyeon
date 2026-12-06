import { WIDGET_DINO_MOODS, widgetDinoFileName, widgetDinoUri } from '../widgetDino';

describe('widgetDino', () => {
  it('표정 네 가지', () => {
    expect([...WIDGET_DINO_MOODS]).toEqual(['awake', 'sleepy', 'tired', 'angry']);
  });

  it('파일 이름', () => {
    expect(widgetDinoFileName('tired')).toBe('widget-dino-v1-tired.png');
  });

  it('폴더 끝 슬래시 유무와 상관없이 같은 URI', () => {
    const want = 'file:///a/ExpoWidgets/widget-dino-v1-sleepy.png';
    expect(widgetDinoUri('file:///a/ExpoWidgets/', 'sleepy')).toBe(want);
    expect(widgetDinoUri('file:///a/ExpoWidgets', 'sleepy')).toBe(want);
  });

  it('폴더가 없으면 빈 문자열', () => {
    expect(widgetDinoUri('', 'sleepy')).toBe('');
  });
});
