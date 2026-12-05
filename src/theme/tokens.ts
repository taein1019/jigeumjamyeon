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
  /** 주 버튼(accent 배경) 위 글자 */
  onAccent: string;
  good: string;
  warn: string;
  danger: string;
  /** 상태 알약·안내 카드 배경 */
  goodSoft: string;
  warnSoft: string;
  dangerSoft: string;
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
  goodSoft: 'rgba(127,209,174,0.14)',
  warnSoft: 'rgba(242,166,90,0.14)',
  dangerSoft: 'rgba(239,111,108,0.16)',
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
  goodSoft: 'rgba(28,110,79,0.10)',
  warnSoft: 'rgba(151,82,10,0.10)',
  dangerSoft: 'rgba(179,50,47,0.10)',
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
  /** 목록 한 줄 높이 (SE에서 넘치면 48까지 줄인다) */
  rowHeight: 52,
  rowHeightCompact: 48,
  /** 큰 화면에서 콘텐츠가 늘어지지 않게 */
  contentMaxWidth: 480,
  icon: 24,
  iconSmall: 20,
  iconStroke: 1.8,
  /** 스테퍼 가운데 값 영역 ("1시간 30분"이 줄바꿈 없이 들어가는 폭) */
  stepperValue: 88,
  /** 짧은 값("15분")용 좁은 값 영역 */
  stepperValueCompact: 44,
  /** 시스템 스위치(31pt)를 감싸 터치 영역을 44 이상으로 */
  toggleTouchWidth: 56,
  /** 온보딩 진행 점 */
  dot: 8,
  /** 온보딩 대표 아이콘 */
  iconHero: 40,
  /** 메인 화면 아기 공룡 높이 (작은 화면은 줄인다) */
  dino: 180,
  dinoCompact: 110,
} as const;

export const stroke = {
  hairline: 1,
  selected: 1.5,
} as const;

export const opacity = {
  pressed: 0.8,
  disabled: 0.4,
  /** 잠들기 화면에서 숨쉬기가 끝나 "잘 자요"가 나온 뒤 위쪽 내용을 더 어둡게 (아래 버튼 줄은 제외) */
  sleepDim: 0.45,
  /** 잠들기 화면의 공룡 — 늘 낮은 밝기. 잘 자요 뒤엔 sleepDim과 곱해져도(0.27) 희미하게 보인다 */
  sleepDino: 0.6,
} as const;

/** 동작 줄이기 설정이 켜지면 슬라이드·롤링은 생략한다. */
export const motion = {
  rollMs: 220,
  rollOffset: 10,
  toastMs: 2500,
  /** 아기 공룡 상태가 바뀔 때 겹쳐 바뀌는 시간 (부위별 움직임 표는 components/dino/rig.ts) */
  dinoFadeMs: 300,
} as const;

/** 아기 공룡 덧그림 색 — 그림 자체의 색이라 밝은·어두운 화면에서 같다 */
export const dinoColor = {
  z: '#C9C3F0',
  anger: '#E24B4A',
  glow: '#F5C46B',
  /** 눈꺼풀(피부색)과 감은 눈 선 */
  lid: '#97D4A9',
  lash: '#24302A',
  /** 화날 때 머리에서 나는 김 (어두운 화면) */
  steam: '#EEF0F7',
} as const;

/**
 * 잠들기 화면 색 — 밤에 누워서 보는 화면이라 테마와 상관없이 늘 거의 검정 바탕에 어두운 회색 글자.
 * 글자·강조색은 bg·surface 위에서 4.5:1을 넘긴다(tokens.test.ts).
 */
export const sleepColor = {
  bg: '#05060B',
  /** 칩·버튼 바탕 */
  surface: '#10131F',
  text: '#8E93AA',
  muted: '#7A7F96',
  /** 선택된 칩·한 번 더 — 낮춘 달빛 노랑 */
  accent: '#A88A5A',
} as const;
