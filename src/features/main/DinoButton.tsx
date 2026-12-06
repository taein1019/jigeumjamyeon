import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { AppText, Dino } from '@/components';
import { ART_H, ART_W } from '@/components/dino/rig';
import { dinoBubbleText, showDinoBubble } from '@/lib/dinoHint';
import type { DinoMood } from '@/lib/dinoMood';
import { useAppStore, useStoreHydrated } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';
import { fontFamily } from '@/theme/typography';

/** 누르는 동안 줄어드는 비율 */
const PRESSED_SCALE = 0.94;
const PRESS_MS = 90;
/** 말풍선 너비(절대 위치라 정해 주지 않으면 글자 한 자 폭으로 줄어든다)와, 공룡 왼쪽 가장자리에서 오른쪽으로 걸치는 폭 (375pt 화면에서도 내용 열 안에 들어간다) */
const BUBBLE_WIDTH = 116;
const BUBBLE_OVERLAP = 28;
const TAIL = 7;

interface Props {
  mood: DinoMood;
  /** 공룡 높이(pt) */
  height: number;
  onPress: () => void;
}

/**
 * 공룡이 곧 잠들기 모드 버튼. 공룡 그림은 화면 읽기에서 숨겨져 있어 버튼 이름은 여기서 준다.
 * 처음 몇 번은 말풍선이 누르는 법을 알려 준다 (저장소를 다 불러오기 전에는 그리지 않아 깜빡이지 않는다).
 */
export function DinoButton({ mood, height, onPress }: Props) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const hydrated = useStoreHydrated();
  const dinoTaps = useAppStore((s) => s.dinoTaps);
  const recordDinoTap = useAppStore((s) => s.recordDinoTap);
  const scale = useSharedValue(1);
  const pressStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  const width = (ART_W * height) / ART_H;
  const bubble = hydrated && showDinoBubble(dinoTaps);
  const press = (to: number) => {
    if (!reduce) scale.set(withTiming(to, { duration: PRESS_MS }));
  };

  return (
    <Pressable
      testID="sleep"
      accessibilityRole="button"
      accessibilityLabel="잠들기 모드 열기"
      accessibilityHint="공룡과 숨쉬고 잠 소리를 틀어요"
      onPressIn={() => press(PRESSED_SCALE)}
      onPressOut={() => press(1)}
      onPress={() => {
        recordDinoTap();
        onPress();
      }}
      style={{ alignSelf: 'center', width, height }}
    >
      <Animated.View style={pressStyle}>
        <Dino mood={mood} height={height} />
      </Animated.View>

      {bubble ? (
        <View
          testID="dino-bubble"
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{
            position: 'absolute',
            top: 0,
            right: width - BUBBLE_OVERLAP,
            width: BUBBLE_WIDTH,
            backgroundColor: t.color.text,
            borderRadius: t.radius.input,
            paddingHorizontal: t.space.md,
            paddingVertical: t.space.sm,
          }}
        >
          <AppText variant="caption" style={{ color: t.color.bg, fontFamily: fontFamily.bold, fontSize: 12.5, lineHeight: 17 }}>
            {dinoBubbleText(mood)}
          </AppText>
          {/* 꼬리 — 공룡(오른쪽)을 가리킨다 */}
          <View
            style={{
              position: 'absolute',
              right: -TAIL + 1,
              top: t.space.md,
              width: 0,
              height: 0,
              borderTopWidth: TAIL,
              borderBottomWidth: TAIL,
              borderLeftWidth: TAIL,
              borderTopColor: 'transparent',
              borderBottomColor: 'transparent',
              borderLeftColor: t.color.text,
            }}
          />
        </View>
      ) : null}
    </Pressable>
  );
}
