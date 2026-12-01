import type { LucideIcon } from 'lucide-react-native';

import { useTheme } from '@/theme/ThemeProvider';

import type { Tone } from './AppText';

export interface IconProps {
  icon: LucideIcon;
  tone?: Tone;
  size?: 'regular' | 'small' | 'hero';
}

const SIZE_KEY = { regular: 'icon', small: 'iconSmall', hero: 'iconHero' } as const;

/** lucide 선 아이콘 (1.8px). 장식용이므로 스크린리더에서는 숨긴다. */
export function Icon({ icon: Glyph, tone = 'muted', size = 'regular' }: IconProps) {
  const t = useTheme();
  return (
    <Glyph
      size={t.size[SIZE_KEY[size]]}
      strokeWidth={t.size.iconStroke}
      color={t.color[tone]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    />
  );
}
