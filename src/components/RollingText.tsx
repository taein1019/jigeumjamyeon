import { useEffect, useRef } from 'react';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import type { TextVariant } from '@/theme/typography';

import type { Tone } from './AppText';

export interface RollingTextProps {
  value: string;
  variant?: TextVariant;
  tone?: Tone;
  /** 좁은 칸에서 한 줄에 맞도록 글자를 줄인다 */
  fit?: boolean;
  testID?: string;
}

/**
 * 값이 바뀔 때 아래에서 살짝 올라오며 나타나는 숫자.
 * 첫 표시와 "동작 줄이기" 설정에서는 애니메이션하지 않는다.
 * 읽기는 감싸는 카드의 accessibilityLabel이 담당하므로 여기서는 숨긴다.
 */
export function RollingText({ value, variant = 'hero', tone = 'text', fit = false, testID }: RollingTextProps) {
  const t = useTheme();
  const reduceMotion = useReducedMotion();
  const offset = useSharedValue(0);
  const fade = useSharedValue(1);
  const mounted = useRef(false);

  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (reduceMotion) return;
    const config = { duration: t.motion.rollMs, easing: Easing.out(Easing.cubic) };
    offset.set(t.motion.rollOffset);
    fade.set(0);
    offset.set(withTiming(0, config));
    fade.set(withTiming(1, config));
  }, [value, reduceMotion, offset, fade, t.motion.rollMs, t.motion.rollOffset]);

  const animated = useAnimatedStyle(() => ({
    opacity: fade.get(),
    transform: [{ translateY: offset.get() }],
  }));

  return (
    <Animated.Text
      testID={testID}
      accessible={false}
      importantForAccessibility="no"
      maxFontSizeMultiplier={t.maxFontScale[variant]}
      numberOfLines={fit ? 1 : undefined}
      adjustsFontSizeToFit={fit}
      style={[t.text[variant], { color: t.color[tone] }, animated]}
    >
      {value}
    </Animated.Text>
  );
}
