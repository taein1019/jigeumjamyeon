/**
 * 디자인 토큰. 컴포넌트에서는 hex·숫자를 직접 쓰지 말고 이 파일의 값만 참조한다.
 * 다크가 기본(밤에 침대에서 보는 앱). 라이트는 같은 키로 정의한다.
 */

export interface ColorTokens {
  bg: string;
  surface: string;
  surface2: string;
  line: string;
  text: string;
  muted: string;
  accent: string;
  onAccent: string;
  good: string;
  warn: string;
  danger: string;
}

export const darkColor: ColorTokens = {
  bg: '#0F1220',
  surface: '#181C2E',
  surface2: '#22273D',
  line: '#2C3250',
  text: '#EEF0F7',
  muted: '#9AA1BC',
  accent: '#F5C46B', // 달빛 노랑 — 주요 숫자·주 버튼
  onAccent: '#1A1406',
  good: '#7FD1AE',
  warn: '#F2A65A',
  danger: '#EF6F6C',
};

export const lightColor: ColorTokens = {
  bg: '#F4F3EF',
  surface: '#FFFFFF',
  surface2: '#ECEAE3',
  line: '#DCD9CF',
  text: '#171A2B',
  muted: '#5A6078',
  accent: '#8A5A00', // 라이트에선 글자로 읽히도록 짙은 호박색
  onAccent: '#FFFFFF',
  good: '#1C6E4F',
  warn: '#97520A',
  danger: '#B3322F',
};

export type ThemeName = 'dark' | 'light';

export const colors: Record<ThemeName, ColorTokens> = {
  dark: darkColor,
  light: lightColor,
};

/** 간격 4/8/12/16/24/32 */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  input: 12,
  button: 16,
  card: 20,
  pill: 999,
} as const;

export const size = {
  buttonHeight: 56,
  minTouch: 44,
  icon: 24,
  iconSmall: 20,
  iconStroke: 1.8,
  /** 스테퍼 가운데 값 영역 ("1시간 30분"이 줄바꿈 없이 들어가는 폭) */
  stepperValue: 88,
  /** 짧은 값("15분", "7h30m")용 좁은 값 영역 */
  stepperValueCompact: 60,
  /** 시스템 스위치(31pt)를 감싸 터치 영역을 44 이상으로 */
  toggleTouchWidth: 60,
  /** 온보딩 진행 점 */
  dot: 8,
  /** 온보딩 대표 아이콘 */
  iconHero: 40,
} as const;

export const stroke = {
  hairline: 1,
  selected: 1.5,
} as const;

export const opacity = {
  pressed: 0.8,
  disabled: 0.4,
} as const;

/** 동작 줄이기 설정이 켜지면 애니메이션은 모두 생략한다. */
export const motion = {
  rollMs: 220,
  rollOffset: 10,
  toastMs: 2600,
} as const;
