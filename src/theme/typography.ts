import type { TextStyle } from 'react-native';

/** useFonts에 넘길 폰트 키와 같아야 한다. */
export const fontFamily = {
  regular: 'NotoSansKR_400Regular',
  medium: 'NotoSansKR_500Medium',
  bold: 'NotoSansKR_700Bold',
} as const;

/** 모든 숫자는 고정폭 — 시각이 바뀌어도 글자가 흔들리지 않게 */
const tabular: TextStyle['fontVariant'] = ['tabular-nums'];

/**
 * 글자 스케일 5단계. 큰 숫자는 hero 하나만 쓴다.
 * hero    48/56 Bold    — "지금 자면 9시간 40분" 숫자 1개
 * title   20/28 Bold    — 화면 제목·요약
 * body    17/24 Medium  — 목록 값, 버튼
 * label   15/22 Regular — 목록 라벨
 * caption 13/18 Regular — 보조 설명
 */
export const textStyle = {
  hero: { fontFamily: fontFamily.bold, fontSize: 48, lineHeight: 56, fontVariant: tabular },
  title: { fontFamily: fontFamily.bold, fontSize: 20, lineHeight: 28, fontVariant: tabular },
  body: { fontFamily: fontFamily.medium, fontSize: 17, lineHeight: 24, fontVariant: tabular },
  label: { fontFamily: fontFamily.regular, fontSize: 15, lineHeight: 22, fontVariant: tabular },
  caption: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18, fontVariant: tabular },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof textStyle;

/** 시스템 글자 크기 확대 상한 (Dynamic Type). hero는 덜 키워 작은 화면에서 잘리지 않게. */
export const maxFontScale: Record<TextVariant, number> = {
  hero: 1.3,
  title: 1.6,
  body: 1.6,
  label: 1.6,
  caption: 1.6,
};
