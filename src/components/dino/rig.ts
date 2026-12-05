/**
 * 아기 공룡 부위별 그림과 움직임 표.
 * 그림은 모두 416×490 같은 크기의 투명 PNG를 겹친 것이고, 좌표·회전 중심도 이 크기 기준이다.
 *  under: 관절 근처 원본 — 부위가 움직일 때 틈이 비지 않게 맨 아래에 깐다
 *  tail → base → head(+눈꺼풀) → arm / lines / front 순서로 겹친다
 * 움직임은 반복 주기(ms)와 CSS @keyframes 같은 시점(t, 0~1)·값 표로 적는다.
 */
import type { ImageSourcePropType } from 'react-native';

import type { DinoMood } from '@/lib/dinoMood';

export const ART_W = 416;
export const ART_H = 490;
/** 몸 전체가 숨 쉬거나 뛸 때 기준점 (발 가운데) */
export const FEET: Point = [208, 445];

export type Point = readonly [number, number];
/** [왼쪽, 위, 너비, 높이] */
export type Box = readonly [number, number, number, number];

/** 하나의 반복: 주기 ms, 시점들, 채널별 값들 (시점 수와 같은 길이) */
export interface Track<K extends string> {
  ms: number;
  t: readonly number[];
  v: Readonly<Record<K, readonly number[]>>;
}

export interface Rig {
  images: {
    under: ImageSourcePropType;
    tail: ImageSourcePropType;
    base: ImageSourcePropType;
    head: ImageSourcePropType;
    arm?: ImageSourcePropType;
    lines?: ImageSourcePropType;
    front?: ImageSourcePropType;
  };
  pivot: { head: Point; tail: Point; arm?: Point; lines?: Point };
  /** 눈꺼풀을 덮을 눈 자리 (감은 눈 상태면 없음) */
  eyes: readonly Box[];
  /** 몸 전체 숨쉬기·부풀기 (크기 x/y) */
  body: Track<'sx' | 'sy'>;
  /** 몸 전체 꾸벅 (발 기준 회전, 도) — 머리를 따로 돌리면 이음새가 보이는 자세에 쓴다 */
  sway?: Track<'r'>;
  /** 폴짝 뛰기 (위아래 px, 크기 x/y) */
  hop?: Track<'y' | 'sx' | 'sy'>;
  /** 머리 회전(도) */
  head: Track<'r'>;
  /** 꼬리 회전(도) */
  tail: Track<'r'>;
  /** 흔드는 팔 회전(도) */
  arm?: Track<'r'>;
  /** 손 옆 반짝이 */
  lines?: Track<'o' | 's'>;
  /** 눈꺼풀 내려온 정도 (0 뜸 ~ 1 감음) */
  lid?: Track<'k'>;
}

const BLINK = { t: [0, 0.9, 0.94, 1], v: { k: [0, 0, 1, 0] } } as const;
const swing = (ms: number, from: number, to: number): Track<'r'> => ({
  ms,
  t: [0, 0.5, 1],
  v: { r: [from, to, from] },
});
const breathe = (ms: number, sx: number, sy: number): Track<'sx' | 'sy'> => ({
  ms,
  t: [0, 0.5, 1],
  v: { sx: [1, sx, 1], sy: [1, sy, 1] },
});

/** 메인 화면의 상태 + 잠들기 화면 전용 자세 */
export type DinoPose = DinoMood | 'breathing' | 'asleep';

export const RIGS: Record<DinoPose, Rig> = {
  // 팔 흔들어 인사, 고개 갸웃, 꼬리 살랑, 눈 깜빡, 가끔 폴짝
  awake: {
    images: {
      under: require('../../../assets/dino/awake/under.png'),
      tail: require('../../../assets/dino/awake/tail.png'),
      base: require('../../../assets/dino/awake/base.png'),
      head: require('../../../assets/dino/awake/head.png'),
      arm: require('../../../assets/dino/awake/arm.png'),
      lines: require('../../../assets/dino/awake/lines.png'),
    },
    pivot: { head: [235, 292], tail: [168, 378], arm: [322, 292], lines: [380, 215] },
    eyes: [
      [155, 150, 62, 68],
      [261, 130, 54, 60],
    ],
    body: breathe(3000, 0.99, 1.025),
    hop: {
      ms: 5000,
      t: [0, 0.78, 0.83, 0.88, 0.93, 0.97, 1],
      v: {
        y: [0, 0, 0, -22, 0, 0, 0],
        sx: [1, 1, 1.05, 0.96, 1.06, 1, 1],
        sy: [1, 1, 0.93, 1.05, 0.92, 1, 1],
      },
    },
    head: swing(3000, -3, 3),
    tail: swing(1400, -6, 8),
    arm: { ms: 1600, t: [0, 0.15, 0.3, 0.45, 0.6, 1], v: { r: [0, -24, 6, -24, 0, 0] } },
    lines: {
      ms: 1600,
      t: [0, 0.15, 0.3, 0.45, 1],
      v: { o: [0.6, 1, 0.7, 1, 0.6], s: [0.9, 1.15, 0.95, 1.15, 0.9] },
    },
    lid: { ms: 3600, ...BLINK },
  },
  // 깊은 숨, 고개가 스르르 떨어졌다 퍼뜩, 꼬리 느리게 (Z는 덧그림)
  sleepy: {
    images: {
      under: require('../../../assets/dino/sleepy/under.png'),
      tail: require('../../../assets/dino/sleepy/tail.png'),
      base: require('../../../assets/dino/sleepy/base.png'),
      head: require('../../../assets/dino/sleepy/head.png'),
    },
    pivot: { head: [250, 296], tail: [168, 378] },
    eyes: [],
    body: breathe(4800, 0.985, 1.035),
    head: { ms: 4800, t: [0, 0.45, 0.58, 0.68, 0.8, 1], v: { r: [0, 6, 7, -1.5, 0.5, 0] } },
    tail: swing(4800, -3, 4),
  },
  // 잠들기 화면: 호흡 안내에 맞춘 숨. 4초 부풀고 6초 줄어든다(10초 주기). 머리·꼬리는 거의 가만히, Z 없음
  breathing: {
    images: {
      under: require('../../../assets/dino/sleepy/under.png'),
      tail: require('../../../assets/dino/sleepy/tail.png'),
      base: require('../../../assets/dino/sleepy/base.png'),
      head: require('../../../assets/dino/sleepy/head.png'),
    },
    pivot: { head: [250, 296], tail: [168, 378] },
    eyes: [],
    body: { ms: 10000, t: [0, 0.4, 1], v: { sx: [0.97, 1.03, 0.97], sy: [0.96, 1.05, 0.96] } },
    head: swing(10000, -1, 1),
    tail: swing(10000, -1, 1),
  },
  // 잠들기 화면: 숨쉬기가 끝난 뒤. sleepy의 느린 숨에 머리는 가만히, Z는 덧그림
  asleep: {
    images: {
      under: require('../../../assets/dino/sleepy/under.png'),
      tail: require('../../../assets/dino/sleepy/tail.png'),
      base: require('../../../assets/dino/sleepy/base.png'),
      head: require('../../../assets/dino/sleepy/head.png'),
    },
    pivot: { head: [250, 296], tail: [168, 378] },
    eyes: [],
    body: breathe(4800, 0.985, 1.035),
    head: { ms: 4800, t: [0, 1], v: { r: [0, 0] } },
    tail: swing(4800, -3, 4),
  },
  // 엎드린 채 꾸벅 → 번쩍. 눈꺼풀이 같이 내려왔다 떠진다 (폰 불빛은 덧그림)
  // 엎드린 자세는 머리와 등이 한 덩어리라 머리만 돌리면 이음새가 보여서, 몸 전체를 살짝 기울인다
  tired: {
    images: {
      under: require('../../../assets/dino/tired/under.png'),
      tail: require('../../../assets/dino/tired/tail.png'),
      base: require('../../../assets/dino/tired/base.png'),
      head: require('../../../assets/dino/tired/head.png'),
      front: require('../../../assets/dino/tired/front.png'),
    },
    pivot: { head: [240, 362], tail: [92, 312] },
    eyes: [
      [188, 266, 66, 46],
      [298, 262, 58, 42],
    ],
    body: breathe(3600, 0.99, 1.025),
    sway: { ms: 2800, t: [0, 0.66, 0.71, 0.78, 0.86, 1], v: { r: [0, 4, -1.5, 0.5, 0, 0] } },
    head: { ms: 2800, t: [0, 1], v: { r: [0, 0] } },
    tail: { ms: 3200, t: [0, 0.7, 0.8, 0.9, 1], v: { r: [0, 0, -10, 3, 0] } },
    lid: { ms: 2800, t: [0, 0.64, 0.7, 0.86, 1], v: { k: [0.15, 0.75, 0.02, 0.12, 0.15] } },
  },
  // 도리도리 + 씩씩 부풀기, 꼬리 탁탁 (화난 표시·김은 덧그림)
  angry: {
    images: {
      under: require('../../../assets/dino/angry/under.png'),
      tail: require('../../../assets/dino/angry/tail.png'),
      base: require('../../../assets/dino/angry/base.png'),
      head: require('../../../assets/dino/angry/head.png'),
    },
    pivot: { head: [240, 296], tail: [168, 378] },
    eyes: [
      [186, 166, 44, 42],
      [278, 145, 42, 44],
    ],
    body: {
      ms: 2400,
      t: [0, 0.58, 0.68, 0.78, 0.88, 1],
      v: { sx: [1, 1, 1.05, 0.98, 1, 1], sy: [1, 1, 0.95, 1.03, 1, 1] },
    },
    head: {
      ms: 2400,
      t: [0, 0.04, 0.08, 0.12, 0.16, 0.2, 0.26, 0.32, 1],
      v: { r: [0, -3.5, 3.5, -3.5, 3.5, -2, 1, 0, 0] },
    },
    tail: swing(700, -9, 9),
    lid: { ms: 3000, ...BLINK },
  },
};

/** 덧그림 위치 (그림 좌표) */
export const OVERLAY = {
  /** 누울 시간: 떠오르는 Z 3개 [왼쪽, 위, 글자 크기] */
  z: [
    [300, 80, 44],
    [332, 48, 58],
    [366, 12, 72],
  ],
  zRise: [22, -40] as Point,
  zMs: 3000,
  /** 폰 불빛 [가운데 x, y, 반지름] */
  glow: [285, 335, 95] as const,
  glowTrack: { ms: 1800, t: [0, 0.2, 0.23, 0.5, 0.75, 0.78, 1], v: [0.45, 0.7, 0.35, 0.6, 0.4, 0.75, 0.45] },
  /** 화난 표시 [왼쪽, 위, 크기] */
  anger: [322, 30, 70] as const,
  angerMs: 1200,
  /** 머리에서 나는 김 [왼쪽, 위, 옆으로 퍼지는 px, 늦게 시작 ms] */
  steam: [
    [118, 96, -24, 0],
    [300, 84, 20, 150],
  ],
  steamMs: 2400,
} as const;
