import { Text, type TextProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';
import type { ColorTokens } from '@/theme/tokens';
import type { TextVariant } from '@/theme/typography';

/** 글자에 쓸 수 있는 색 토큰 */
export type Tone = Extract<keyof ColorTokens, 'text' | 'muted' | 'accent' | 'onAccent' | 'good' | 'warn' | 'danger'>;

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: Tone;
  align?: 'left' | 'center' | 'right';
}

/** 모든 글자는 이 컴포넌트로. 폰트·색은 토큰에서만 가져온다. */
export function AppText({ variant = 'body', tone = 'text', align, style, ...rest }: AppTextProps) {
  const t = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={t.maxFontScale[variant]}
      // 한국어를 글자 중간이 아니라 단어 단위로 줄바꿈 (iOS)
      lineBreakStrategyIOS="hangul-word"
      {...rest}
      style={[t.text[variant], { color: t.color[tone] }, align ? { textAlign: align } : null, style]}
    />
  );
}
