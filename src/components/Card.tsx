import { View, type ViewProps } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

export interface CardProps extends ViewProps {
  /** compact: 작은 화면에서 결과 카드를 촘촘하게 */
  density?: 'regular' | 'compact';
}

export function Card({ density = 'regular', style, ...rest }: CardProps) {
  const t = useTheme();
  return (
    <View
      {...rest}
      style={[
        {
          backgroundColor: t.color.surface,
          borderRadius: t.radius.card,
          padding: density === 'compact' ? t.space.lg : t.space.xl,
        },
        style,
      ]}
    />
  );
}
