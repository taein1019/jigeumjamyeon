import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { Icon } from './Icon';

export interface ValueRowProps {
  label: string;
  value: string;
  onPress: () => void;
  /** 값 아래 작은 설명 */
  hint?: string;
  icon?: LucideIcon;
  /** 스크린리더 문장. 기본은 "라벨, 값" */
  accessibilityLabel?: string;
  testID?: string;
}

/** "기본 출발 시간  오전 9:00 >" 처럼 눌러서 값을 바꾸는 한 줄 */
export function ValueRow({ label, value, onPress, hint, icon, accessibilityLabel, testID }: ValueRowProps) {
  const t = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? `${label}, ${value}`}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: t.size.minTouch,
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.md,
        opacity: pressed ? t.opacity.pressed : 1,
      })}
    >
      {icon ? <Icon icon={icon} /> : null}
      <View style={{ flex: 1 }}>
        <AppText variant="bodyStrong">{label}</AppText>
        {hint ? (
          <AppText variant="caption" tone="muted">
            {hint}
          </AppText>
        ) : null}
      </View>
      <AppText variant="bodyStrong" tone="accent">
        {value}
      </AppText>
      <Icon icon={ChevronRight} size="small" />
    </Pressable>
  );
}
