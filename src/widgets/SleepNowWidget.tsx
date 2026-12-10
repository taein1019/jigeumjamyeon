/**
 * iOS 위젯 레이아웃. 'widget' 지시어가 붙은 함수는 별도 런타임에서 돌기 때문에
 * 훅·외부 상수·함수 안 import를 쓸 수 없다(색도 함수 안 리터럴). 값은 props의 문자열만 그린다.
 * (Android는 SleepNowWidget.android.tsx — Compose 컴포넌트를 쓴다.)
 *
 * 홈 화면(systemSmall)은 라이트 모드에서도 늘 어두운 배경(앱 다크 테마 bg)에 그린다.
 * 잠금 화면(accessory)은 시스템이 색을 입히므로 투명 배경만 둔다(iOS 17 containerBackground 요구).
 */
import { HStack, Image, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  accessibilityHidden,
  aspectRatio,
  containerBackground,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  minimumScaleFactor,
  offset,
  padding,
  resizable,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

// 상대 경로: 레이아웃 레지스트리 번들은 별칭(@/)을 빈 모듈로 바꾼다
import { WIDGET_NONE_PROPS } from '../lib/widgetTimeline';
import type { WidgetProps } from './types';

const SleepNowWidget = (props: WidgetProps, environment: WidgetEnvironment) => {
  'widget';
  // 앱 다크 테마 토큰 값 (src/theme/tokens.ts darkColor): bg, text, muted, good, warn, danger
  const toneColors = { good: '#7FD1AE', warn: '#F2A65A', danger: '#EF6F6C', rest: '#9AA1BC', none: '#9AA1BC' };
  const color = toneColors[props.tone] ?? '#9AA1BC';
  const message = props.kind === 'none';
  // 위젯을 누르면 앱 메인 화면이 열리도록 주소를 직접 단다 (보기 계층마다 맨 바깥 한 곳에만)
  const open = widgetURL('jigeumjamyeon://');

  if (environment.widgetFamily === 'accessoryInline') {
    return <Text modifiers={[containerBackground('clear', 'widget'), open]}>{props.inline}</Text>;
  }
  if (environment.widgetFamily === 'accessoryRectangular') {
    if (message) {
      return (
        <VStack alignment="leading" modifiers={[containerBackground('clear', 'widget'), open]}>
          <Text modifiers={[font({ size: 14 }), lineLimit(2), minimumScaleFactor(0.7)]}>{props.rect1}</Text>
        </VStack>
      );
    }
    return (
      <VStack alignment="leading" modifiers={[containerBackground('clear', 'widget'), open]}>
        <Text modifiers={[font({ weight: 'bold', size: 15 }), lineLimit(1), minimumScaleFactor(0.7)]}>{props.rect1}</Text>
        <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.7)]}>{props.rect2}</Text>
      </VStack>
    );
  }
  const bg = containerBackground('#0F1220', 'widget');
  const dinoImage = props.dinoImage ?? '';
  const hasDino = dinoImage !== '';
  // 그림 파일 경로가 없으면(복사 전) 그림 요소를 아예 그리지 않는다
  const dino = (height: number, extra: ReturnType<typeof offset>[]) => (
    <Image uiImage={dinoImage} modifiers={[resizable(), aspectRatio({ contentMode: 'fit' }), frame({ height }), accessibilityHidden(true), ...extra]} />
  );

  if (environment.widgetFamily === 'systemMedium') {
    return (
      <HStack alignment="center" spacing={8} modifiers={[bg, open]}>
        <VStack alignment="leading" spacing={4}>
          {message ? (
            <Text modifiers={[font({ weight: 'semibold', size: 16 }), foregroundStyle('#EEF0F7'), lineLimit(4), minimumScaleFactor(0.7)]}>
              {props.big}
            </Text>
          ) : (
            <VStack alignment="leading" spacing={4}>
              <Text modifiers={[font({ size: 13 }), foregroundStyle('#9AA1BC')]}>{props.title}</Text>
              <Text modifiers={[font({ weight: 'bold', size: 32 }), foregroundStyle(color), lineLimit(2), minimumScaleFactor(0.6)]}>
                {props.big}
              </Text>
              <Text modifiers={[font({ size: 14 }), foregroundStyle('#EEF0F7'), lineLimit(1), minimumScaleFactor(0.7)]}>{props.sub}</Text>
            </VStack>
          )}
        </VStack>
        <Spacer />
        {hasDino ? dino(120, []) : null}
      </HStack>
    );
  }

  const texts = message ? (
    <Text modifiers={[font({ weight: 'semibold', size: 16 }), foregroundStyle('#EEF0F7'), lineLimit(4), minimumScaleFactor(0.7)]}>
      {props.big}
    </Text>
  ) : (
    <VStack alignment="leading" spacing={4}>
      <Text modifiers={[font({ size: 13 }), foregroundStyle('#9AA1BC')]}>{props.title}</Text>
      <Text modifiers={[font({ weight: 'bold', size: 26 }), foregroundStyle(color), lineLimit(2), minimumScaleFactor(0.6)]}>
        {props.big}
      </Text>
      <Text modifiers={[font({ size: 14 }), foregroundStyle('#EEF0F7'), lineLimit(1), minimumScaleFactor(0.7)]}>{props.sub}</Text>
    </VStack>
  );
  if (message || !hasDino) {
    return (
      <VStack alignment="leading" spacing={4} modifiers={[bg, open]}>
        {texts}
      </VStack>
    );
  }
  // 작은 위젯: 위쪽 줄에 title(왼쪽)과 공룡(오른쪽), 그 아래 big·sub는 전체 너비. 공룡은 위·오른쪽 여백으로 살짝 나가고
  // 위쪽 마이너스 padding으로 자리는 title 줄 높이에 가깝게만 차지해, 숫자가 공룡 때문에 줄어들지 않는다
  return (
    <VStack alignment="leading" spacing={4} modifiers={[bg, open]}>
      <HStack alignment="top" spacing={4}>
        <Text modifiers={[font({ size: 13 }), foregroundStyle('#9AA1BC'), lineLimit(1), minimumScaleFactor(0.7)]}>{props.title}</Text>
        <Spacer />
        {dino(40, [padding({ top: -12 }), offset({ x: 6 })])}
      </HStack>
      <Text modifiers={[font({ weight: 'bold', size: 26 }), foregroundStyle(color), lineLimit(2), minimumScaleFactor(0.6)]}>
        {props.big}
      </Text>
      <Text modifiers={[font({ size: 14 }), foregroundStyle('#EEF0F7'), lineLimit(1), minimumScaleFactor(0.7)]}>{props.sub}</Text>
    </VStack>
  );
};

export default createWidget<WidgetProps>('SleepNow', SleepNowWidget, { ...WIDGET_NONE_PROPS });
