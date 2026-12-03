import { useEffect } from 'react';
import { StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import type { DinoMood } from '@/lib/dinoMood';
import { useTheme, type Theme } from '@/theme/ThemeProvider';

const ART: Record<DinoMood, ImageSourcePropType> = {
  awake: require('../../assets/dino/awake.png'),
  sleepy: require('../../assets/dino/sleepy.png'),
  tired: require('../../assets/dino/tired.png'),
  angry: require('../../assets/dino/angry.png'),
};

/** 그림 4장 공통 크기 416×490 — 덧그림 위치는 이 크기에 대한 비율로 둔다 */
const ART_RATIO = 416 / 490;
const Z_COUNT = 3;

export interface DinoProps {
  mood: DinoMood;
  /** 공룡 높이(pt). 가로는 그림 비율을 따른다 */
  height: number;
  testID?: string;
}

/**
 * 메인 화면의 아기 공룡. 상태(mood)마다 그림과 반복 움직임이 다르다.
 * "동작 줄이기"에서는 움직이지 않고, 덧그림(Z·화난 표시·폰 불빛)은 멈춘 모습으로 보인다.
 * 같은 정보를 히어로 문장이 읽어주므로 VoiceOver에서는 숨긴다.
 */
export function Dino({ mood, height, testID = 'dino' }: DinoProps) {
  const width = height * ART_RATIO;
  return (
    <View
      testID={testID}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ width, height }}
    >
      <DinoArt key={mood} mood={mood} width={width} height={height} />
    </View>
  );
}

/** 상태별 몸 움직임: 0↔1(또는 −1↔1) 사이를 오가는 값 하나 */
function bodyLoop(mood: DinoMood, m: Theme['motion']) {
  const smooth = Easing.inOut(Easing.sin);
  switch (mood) {
    case 'awake':
      return withRepeat(withTiming(1, { duration: m.dinoBreatheMs / 2, easing: smooth }), -1, true);
    case 'sleepy':
      return withRepeat(withTiming(1, { duration: m.dinoSleepBreatheMs / 2, easing: smooth }), -1, true);
    case 'tired':
      // 천천히 고개가 떨어졌다가 퍼뜩 돌아온다
      return withRepeat(
        withSequence(
          withTiming(1, { duration: m.dinoNodMs * 0.7, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: m.dinoNodMs * 0.3, easing: Easing.out(Easing.back(2)) }),
        ),
        -1,
      );
    case 'angry': {
      const shake = (to: number) => withTiming(to, { duration: m.dinoShakeMs });
      // 부들부들 떨다가 잠깐 쉰다
      return withRepeat(
        withSequence(shake(1), shake(-1), shake(1), shake(-1), shake(1), shake(-1), shake(0), withDelay(m.dinoShakeMs * 10, shake(0))),
        -1,
      );
    }
  }
}

function DinoArt({ mood, width, height }: { mood: DinoMood; width: number; height: number }) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const p = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    p.set(bodyLoop(mood, t.motion));
    return () => cancelAnimation(p);
  }, [mood, reduce, p, t.motion]);

  const body = useAnimatedStyle(() => {
    const v = p.get();
    if (mood === 'tired') return { transform: [{ rotate: `${v * 3}deg` }] };
    if (mood === 'angry') return { transform: [{ translateX: v * 2 }] };
    return { transform: [{ scale: 1 + v * 0.03 }] };
  });

  return (
    <Animated.View
      entering={FadeIn.duration(t.motion.dinoFadeMs)}
      exiting={FadeOut.duration(t.motion.dinoFadeMs)}
      style={StyleSheet.absoluteFill}
    >
      <Animated.Image
        testID={`dino-${mood}`}
        source={ART[mood]}
        resizeMode="contain"
        style={[{ width, height, transformOrigin: 'bottom' }, body]}
      />
      {mood === 'sleepy'
        ? Array.from({ length: Z_COUNT }, (_, i) => (
            <FloatingZ key={i} index={i} width={width} height={height} reduce={reduce} />
          ))
        : null}
      {mood === 'angry' ? <AngerMark width={width} height={height} reduce={reduce} /> : null}
      {mood === 'tired' ? <PhoneGlow width={width} height={height} reduce={reduce} /> : null}
    </Animated.View>
  );
}

interface OverlayProps {
  width: number;
  height: number;
  reduce: boolean;
}

/** 머리 오른쪽 위로 떠오르며 사라지는 Z. 뒤의 것일수록 크고 높다 */
function FloatingZ({ index, width, height, reduce }: OverlayProps & { index: number }) {
  const t = useTheme();
  const p = useSharedValue(0);

  useEffect(() => {
    if (reduce) return;
    const cycle = t.motion.dinoZStaggerMs * Z_COUNT;
    p.set(
      withDelay(
        index * t.motion.dinoZStaggerMs,
        withRepeat(withTiming(1, { duration: cycle, easing: Easing.out(Easing.quad) }), -1),
      ),
    );
    return () => cancelAnimation(p);
  }, [index, reduce, p, t.motion.dinoZStaggerMs]);

  const style = useAnimatedStyle(() => {
    if (reduce) return { opacity: 1 };
    const v = p.get();
    return {
      opacity: interpolate(v, [0, 0.2, 0.75, 1], [0, 1, 1, 0]),
      transform: [{ translateY: -v * height * 0.1 }, { translateX: v * width * 0.04 }],
    };
  });

  const size = height * (0.09 + index * 0.035);
  return (
    <Animated.Text
      testID="dino-z"
      style={[
        {
          position: 'absolute',
          left: width * (0.74 + index * 0.07),
          top: height * (0.2 - index * 0.08),
          fontSize: size,
          lineHeight: size * 1.1,
          fontWeight: '800',
          color: t.dinoColor.z,
        },
        style,
      ]}
    >
      Z
    </Animated.Text>
  );
}

/** 머리 오른쪽 위에서 커졌다 작아지는 화난 표시 */
function AngerMark({ width, height, reduce }: OverlayProps) {
  const t = useTheme();
  const p = useSharedValue(0.5);

  useEffect(() => {
    if (reduce) return;
    p.set(withRepeat(withTiming(1, { duration: t.motion.dinoBreatheMs / 4, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(p);
  }, [reduce, p, t.motion.dinoBreatheMs]);

  const style = useAnimatedStyle(() => ({ transform: [{ scale: reduce ? 1 : 0.85 + p.get() * 0.3 }] }));

  const size = width * 0.18;
  return (
    <Animated.View
      testID="dino-anger"
      style={[{ position: 'absolute', width: size, height: size, left: width * 0.86 - size / 2, top: height * 0.13 - size / 2 }, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 40 40">
        {['M16 4 Q16 16 4 16', 'M24 4 Q24 16 36 16', 'M4 24 Q16 24 16 36', 'M36 24 Q24 24 24 36'].map((d) => (
          <Path key={d} d={d} stroke={t.dinoColor.anger} strokeWidth={5} strokeLinecap="round" fill="none" />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** 폰 화면에서 얼굴로 번지는 불빛 — 은은하게 밝아졌다 어두워진다 */
function PhoneGlow({ width, height, reduce }: OverlayProps) {
  const t = useTheme();
  const p = useSharedValue(0.5);

  useEffect(() => {
    if (reduce) return;
    p.set(withRepeat(withTiming(1, { duration: t.motion.dinoNodMs / 2, easing: Easing.inOut(Easing.sin) }), -1, true));
    return () => cancelAnimation(p);
  }, [reduce, p, t.motion.dinoNodMs]);

  const style = useAnimatedStyle(() => ({ opacity: 0.25 + p.get() * 0.3 }));

  const size = width * 0.5;
  return (
    <Animated.View
      testID="dino-glow"
      style={[{ position: 'absolute', width: size, height: size, left: width * 0.7 - size / 2, top: height * 0.67 - size / 2 }, style]}
    >
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id="dino-glow" cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={t.dinoColor.glow} stopOpacity={0.9} />
            <Stop offset="1" stopColor={t.dinoColor.glow} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#dino-glow)" />
      </Svg>
    </Animated.View>
  );
}
