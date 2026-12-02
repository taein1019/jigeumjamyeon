import type { TextStyle } from 'react-native';

/** useFonts에 넘길 폰트 키와 같아야 한다. */
export const fontFamily = {
  regular: 'NotoSansKR_400Regular',
  medium: 'NotoSansKR_500Medium',
  bold: 'NotoSansKR_700Bold',
} as const;

const tabular: TextStyle['fontVariant'] = ['tabular-nums'];

/**
 * 정보 위계는 숫자 크기로 만든다.
 * hero: "지금 자면 9시간 40분" — 화면에서 가장 큰 숫자
 * number: 일어날 시간·자야 할 시간 같은 보조 숫자
 */
export const textStyle = {
  hero: { fontFamily: fontFamily.bold, fontSize: 44, lineHeight: 54, fontVariant: tabular },
  number: { fontFamily: fontFamily.bold, fontSize: 28, lineHeight: 36, fontVariant: tabular },
  timeInput: { fontFamily: fontFamily.bold, fontSize: 36, lineHeight: 46, fontVariant: tabular },
  title: { fontFamily: fontFamily.bold, fontSize: 20, lineHeight: 28 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24 },
  bodyStrong: { fontFamily: fontFamily.medium, fontSize: 16, lineHeight: 24 },
  label: { fontFamily: fontFamily.medium, fontSize: 15, lineHeight: 22 },
  caption: { fontFamily: fontFamily.regular, fontSize: 13, lineHeight: 18 },
  button: { fontFamily: fontFamily.bold, fontSize: 17, lineHeight: 24 },
} satisfies Record<string, TextStyle>;

export type TextVariant = keyof typeof textStyle;

/**
 * 시스템 글자 크기 확대 상한. 큰 숫자는 이미 크므로 덜 키워서
 * 작은 화면(iPhone SE)에서 결과가 잘리지 않게 한다.
 */
export const maxFontScale: Record<TextVariant, number> = {
  hero: 1.2,
  number: 1.3,
  timeInput: 1.2,
  title: 1.5,
  body: 1.8,
  bodyStrong: 1.8,
  label: 1.8,
  caption: 1.8,
  button: 1.5,
};
