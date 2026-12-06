import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { kf } from '@/lib/keyframes';
import { useTheme } from '@/theme/ThemeProvider';

import { ART_H, ART_W, FEET, OVERLAY, RIGS, type Box, type DinoPose, type Point, type Track } from './rig';

export interface DinoProps {
  mood: DinoPose;
  /** 공룡 높이(pt). 가로는 그림 비율을 따른다 */
  height: number;
  testID?: string;
}

/**
 * 메인 화면의 아기 공룡. 부위별 그림(머리·팔·꼬리·눈꺼풀)을 겹쳐 따로 움직인다.
 * "동작 줄이기"에서는 움직이지 않고 첫 모습으로 멈춘다(Z는 보이게).
 * 같은 정보를 히어로 문장이 읽어주므로 VoiceOver에서는 숨긴다 — 버튼 이름은 감싼 쪽이 준다.
 */
export function Dino({ mood, height, testID = 'dino' }: DinoProps) {
  const s = height / ART_H;
  return (
    <View
      testID={testID}
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={{ width: ART_W * s, height }}
    >
      <DinoArt key={mood} mood={mood} s={s} />
    </View>
  );
}

/** 0→1을 주기마다 되풀이하는 진행값. 주기가 없거나 동작 줄이기면 0에 멈춘다 */
function useLoop(ms: number | undefined, reduce: boolean, delay = 0): SharedValue<number> {
  const p = useSharedValue(0);
  useEffect(() => {
    if (reduce || !ms) return;
    p.set(withDelay(delay, withRepeat(withTiming(1, { duration: ms, easing: Easing.linear }), -1)));
    return () => cancelAnimation(p);
  }, [p, ms, reduce, delay]);
  return p;
}

/** 회전 키프레임 → 스타일 (트랙이 없으면 움직이지 않음) */
function useRotate(p: SharedValue<number>, track: Track<'r'> | undefined) {
  return useAnimatedStyle(() =>
    track ? { transform: [{ rotate: `${kf(p.get(), track.t, track.v.r)}deg` }] } : {},
  );
}

const origin = (pt: Point, s: number) => [pt[0] * s, pt[1] * s, 0];

function DinoArt({ mood, s }: { mood: DinoPose; s: number }) {
  const t = useTheme();
  const reduce = useReducedMotion();
  const rig = RIGS[mood];

  const bodyP = useLoop(rig.body.ms, reduce);
  const swayP = useLoop(rig.sway?.ms, reduce);
  const hopP = useLoop(rig.hop?.ms, reduce);
  const headP = useLoop(rig.head.ms, reduce);
  const tailP = useLoop(rig.tail.ms, reduce);
  const armP = useLoop(rig.arm?.ms, reduce);
  const linesP = useLoop(rig.lines?.ms, reduce);
  const lidP = useLoop(rig.lid?.ms, reduce);

  const body = rig.body;
  const sway = rig.sway;
  // 한 View의 transform은 합쳐지지 않으므로 꾸벅(회전)과 숨쉬기(크기)를 한 스타일에서 만든다
  const bodyStyle = useAnimatedStyle(() => {
    const p = bodyP.get();
    const r = sway ? kf(swayP.get(), sway.t, sway.v.r) : 0;
    return {
      transform: [{ rotate: `${r}deg` }, { scaleX: kf(p, body.t, body.v.sx) }, { scaleY: kf(p, body.t, body.v.sy) }],
    };
  });
  const hop = rig.hop;
  const hopStyle = useAnimatedStyle(() => {
    if (!hop) return {};
    const p = hopP.get();
    return {
      transform: [
        { translateY: kf(p, hop.t, hop.v.y) * s },
        { scaleX: kf(p, hop.t, hop.v.sx) },
        { scaleY: kf(p, hop.t, hop.v.sy) },
      ],
    };
  });
  const headStyle = useRotate(headP, rig.head);
  const tailStyle = useRotate(tailP, rig.tail);
  const armStyle = useRotate(armP, rig.arm);
  const lines = rig.lines;
  const linesStyle = useAnimatedStyle(() => {
    if (!lines) return {};
    const p = linesP.get();
    return { opacity: kf(p, lines.t, lines.v.o), transform: [{ scale: kf(p, lines.t, lines.v.s) }] };
  });

  const full = { position: 'absolute', left: 0, top: 0, width: ART_W * s, height: ART_H * s } as const;
  const feet = origin(FEET, s);

  return (
    <Animated.View
      entering={FadeIn.duration(t.motion.dinoFadeMs)}
      exiting={FadeOut.duration(t.motion.dinoFadeMs)}
      style={full}
    >
      <Animated.View testID={`dino-${mood}`} style={[full, { transformOrigin: feet }, hopStyle]}>
        <Animated.View style={[full, { transformOrigin: feet }, bodyStyle]}>
          <Animated.Image source={rig.images.under} style={full} />
          <Animated.Image
            source={rig.images.tail}
            style={[full, { transformOrigin: origin(rig.pivot.tail, s) }, tailStyle]}
          />
          <Animated.Image source={rig.images.base} style={full} />
          <Animated.View style={[full, { transformOrigin: origin(rig.pivot.head, s) }, headStyle]}>
            <Animated.Image source={rig.images.head} style={full} />
            {rig.eyes.map((box) => (
              <Eyelid key={box.join()} box={box} s={s} p={lidP} track={rig.lid} />
            ))}
          </Animated.View>
          {rig.images.arm && rig.pivot.arm ? (
            <Animated.Image
              source={rig.images.arm}
              style={[full, { transformOrigin: origin(rig.pivot.arm, s) }, armStyle]}
            />
          ) : null}
          {rig.images.lines && rig.pivot.lines ? (
            <Animated.Image
              source={rig.images.lines}
              style={[full, { transformOrigin: origin(rig.pivot.lines, s) }, linesStyle]}
            />
          ) : null}
          {rig.images.front ? <Animated.Image source={rig.images.front} style={full} /> : null}
          {mood === 'tired' ? <PhoneGlow s={s} reduce={reduce} /> : null}
        </Animated.View>
      </Animated.View>
      {mood === 'sleepy' || mood === 'asleep' ? OVERLAY.z.map((z, i) => <FloatingZ key={i} index={i} s={s} reduce={reduce} />) : null}
      {mood === 'angry' ? <AngerMark s={s} reduce={reduce} /> : null}
      {mood === 'angry' ? OVERLAY.steam.map((_, i) => <Steam key={i} index={i} s={s} reduce={reduce} />) : null}
    </Animated.View>
  );
}

/** 눈 위를 위에서부터 덮는 눈꺼풀. 다 덮이면 아래 속눈썹 선만 남아 감은 눈이 된다 */
function Eyelid({ box, s, p, track }: { box: Box; s: number; p: SharedValue<number>; track?: Track<'k'> }) {
  const t = useTheme();
  const [x, y, w, h] = box;
  const style = useAnimatedStyle(() => ({
    transform: [{ scaleY: track ? kf(p.get(), track.t, track.v.k) : 0 }],
  }));
  return (
    <View
      style={{ position: 'absolute', left: x * s, top: y * s, width: w * s, height: h * s, borderRadius: '50%', overflow: 'hidden' }}
    >
      <Animated.View
        testID="dino-lid"
        style={[
          {
            width: w * s,
            height: h * s,
            backgroundColor: t.dinoColor.lid,
            borderBottomWidth: 4 * s,
            borderBottomColor: t.dinoColor.lash,
            borderBottomLeftRadius: '50%',
            borderBottomRightRadius: '50%',
            transformOrigin: [(w * s) / 2, 0, 0],
          },
          style,
        ]}
      />
    </View>
  );
}

/** 머리 오른쪽 위로 떠오르며 사라지는 Z. 뒤의 것일수록 크고 높다 */
function FloatingZ({ index, s, reduce }: { index: number; s: number; reduce: boolean }) {
  const t = useTheme();
  const p = useLoop(OVERLAY.zMs, reduce, (index * OVERLAY.zMs) / OVERLAY.z.length);
  const [left, top, size] = OVERLAY.z[index];
  const [dx, dy] = OVERLAY.zRise;
  const style = useAnimatedStyle(() => {
    if (reduce) return { opacity: 1 };
    const v = p.get();
    return {
      opacity: kf(v, [0, 0.2, 0.8, 1], [0, 1, 1, 0]),
      transform: [{ translateX: v * dx * s }, { translateY: v * dy * s }, { scale: kf(v, [0, 1], [0.6, 1.1]) }],
    };
  });
  return (
    <Animated.Text
      testID="dino-z"
      style={[
        {
          position: 'absolute',
          left: left * s,
          top: top * s,
          fontSize: size * s,
          lineHeight: size * s * 1.1,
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
function AngerMark({ s, reduce }: { s: number; reduce: boolean }) {
  const t = useTheme();
  const p = useLoop(OVERLAY.angerMs, reduce);
  const [left, top, size] = OVERLAY.anger;
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: reduce ? 1 : kf(p.get(), [0, 0.5, 1], [0.85, 1.18, 0.85]) }],
  }));
  return (
    <Animated.View
      testID="dino-anger"
      style={[{ position: 'absolute', left: left * s, top: top * s, width: size * s, height: size * s }, style]}
    >
      <Svg width={size * s} height={size * s} viewBox="0 0 40 40">
        {['M16 4 Q16 16 4 16', 'M24 4 Q24 16 36 16', 'M4 24 Q16 24 16 36', 'M36 24 Q24 24 24 36'].map((d) => (
          <Path key={d} d={d} stroke={t.dinoColor.anger} strokeWidth={5} strokeLinecap="round" fill="none" />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** 씩씩댈 때 머리에서 피어오르는 김 */
function Steam({ index, s, reduce }: { index: number; s: number; reduce: boolean }) {
  const t = useTheme();
  const [left, top, dx, delay] = OVERLAY.steam[index];
  const p = useLoop(OVERLAY.steamMs, reduce, delay);
  const size = 40 * s;
  const color = t.name === 'light' ? t.color.muted : t.dinoColor.steam;
  const style = useAnimatedStyle(() => {
    const v = p.get();
    const rise = kf(v, [0, 0.6, 1], [0, 0, 1]);
    return {
      opacity: kf(v, [0, 0.6, 0.7, 1], [0, 0, 0.9, 0]),
      transform: [{ translateX: rise * dx * s }, { translateY: rise * -60 * s }, { scale: kf(v, [0, 0.6, 1], [0.4, 0.4, 1.4]) }],
    };
  });
  return (
    <Animated.View testID="dino-steam" style={[{ position: 'absolute', left: left * s, top: top * s }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={`dino-steam-${index}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.9} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#dino-steam-${index})`} />
      </Svg>
    </Animated.View>
  );
}

/** 폰 화면에서 얼굴로 번지는 불빛 — 깜빡깜빡 밝아졌다 어두워진다 */
function PhoneGlow({ s, reduce }: { s: number; reduce: boolean }) {
  const t = useTheme();
  const g = OVERLAY.glowTrack;
  const p = useLoop(g.ms, reduce);
  const [cx, cy, r] = OVERLAY.glow;
  const style = useAnimatedStyle(() => ({ opacity: kf(p.get(), g.t, g.v) }));
  const size = r * 2 * s;
  return (
    <Animated.View
      testID="dino-glow"
      style={[{ position: 'absolute', left: (cx - r) * s, top: (cy - r) * s, width: size, height: size }, style]}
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
