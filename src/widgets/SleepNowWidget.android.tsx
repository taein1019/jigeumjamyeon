/**
 * Android 위젯 레이아웃(Jetpack Compose). 규칙은 SleepNowWidget.tsx와 같다.
 * 위젯 환경에는 크기·날짜가 믿을 만하게 오지 않으므로 모든 문구는 props로 받는다.
 * 앱을 한동안 안 열어 값이 끝난 밤의 것이면(props.staleAt 이후) 안내 문구로 바꾼다.
 * 위젯 런타임에서 Date를 못 쓰면 오류 없이 props 그대로 보여 준다.
 * 배경은 늘 앱 다크 테마 bg. 글자는 밝은 중립색 하나(밀어 넣은 시각 기준 톤 색은 쓰지 않는다).
 */
import { Box, Column, Image, Text } from '@expo/ui/jetpack-compose';
import {
  background,
  cornerRadius,
  fillMaxHeight,
  fillMaxSize,
  openURL,
  padding,
  paddingAll,
  width,
} from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

// 상대 경로: 레이아웃 레지스트리 번들은 별칭(@/)을 빈 모듈로 바꾼다
import { WIDGET_NONE_PROPS } from '../lib/widgetTimeline';
import type { WidgetProps } from './types';

const SleepNowWidget = (props: WidgetProps) => {
  'widget';
  let stale = false;
  try {
    if (props.staleAt) {
      const end = new Date(props.staleAt).getTime();
      stale = !isNaN(end) && new Date().getTime() >= end;
    }
  } catch {
    stale = false;
  }

  // 앱 다크 테마 토큰 값 (src/theme/tokens.ts darkColor): bg #0F1220, text #EEF0F7
  // openURL: 위젯을 누르면 앱 메인 화면이 열린다 (iOS widgetURL과 같은 주소)
  const box = [fillMaxSize(), cornerRadius(16), background('#0F1220'), paddingAll(16), openURL('jigeumjamyeon://')];

  // 안내 문구(오래된 값·none)는 awake 공룡: 밀어 넣은 근무일 밤 그림(sleepy)을 awake 파일로 바꾼다
  const notice = stale || props.kind === 'none';
  const dinoUri = notice ? (props.dinoImage ?? '').replace('-sleepy.png', '-awake.png') : (props.dinoImage ?? '');
  const hasDino = dinoUri !== '';
  // 위젯 런타임(expo-widgets)은 weight·정렬 modifier를 무시한다(padding/size/fillMax*/background/cornerRadius만 반영).
  // 그래서 Row+weight 대신 Box 두 겹: 공룡은 Box의 contentAlignment로 오른쪽 끝에 두고,
  // 글자 Column은 오른쪽에 공룡 자리(76dp)를 padding으로 비워 둔다. 위젯이 작아지면 공룡은 높이에 맞춰 줄어든다.
  const dino = hasDino ? (
    <Box modifiers={[fillMaxSize()]} contentAlignment="centerEnd">
      <Image source={{ uri: dinoUri }} contentScale="fit" contentDescription={null} modifiers={[width(72), fillMaxHeight()]} />
    </Box>
  ) : null;
  const textBox = [fillMaxSize(), padding(0, 0, hasDino ? 76 : 0, 0)];

  if (notice) {
    return (
      <Box modifiers={box}>
        {dino}
        <Column modifiers={textBox}>
          <Text color="#EEF0F7" style={{ fontSize: 16 }}>
            {stale ? '앱을 열어 오늘 밤을 확인해요' : props.bed}
          </Text>
        </Column>
      </Box>
    );
  }
  return (
    <Box modifiers={box}>
      {dino}
      <Column modifiers={textBox}>
        <Text color="#EEF0F7" style={{ fontSize: 22, fontWeight: 'bold' }}>
          {props.bed}
        </Text>
        <Text color="#EEF0F7" style={{ fontSize: 15 }}>
          {props.wake}
        </Text>
      </Column>
    </Box>
  );
};

export default createWidget<WidgetProps>('SleepNow', SleepNowWidget, { ...WIDGET_NONE_PROPS });
