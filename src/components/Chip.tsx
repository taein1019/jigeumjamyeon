import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { selectionHaptic } from './haptics';
import { Icon } from './Icon';

export interface ChipProps {
  label: string;
  onPress?: () => void;
  selected?: boolean;
  leadingIcon?: LucideIcon;
  /** 예: 루틴 칩의 ChevronDown (텍스트 기호 ▾ 대신 아이콘) */
  trailingIcon?: LucideIcon;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export function Chip({
  label,
  onPress,
  selected = false,
  leadingIcon,
  trailingIcon,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: ChipProps) {
  const t = useTheme();
  const tone = selected ? 'accent' : 'text';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected }}
      disabled={!onPress}
      onPress={() => {
        selectionHaptic();
        onPress?.();
      }}
      style={({ pressed }) => ({
        minHeight: t.size.minTouch,
        paddingHorizontal: t.space.lg,
        borderRadius: t.radius.pill,
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: t.space.xs,
        backgroundColor: t.color.surface2,
        borderWidth: t.stroke.selected,
        borderColor: selected ? t.color.accent : 'transparent',
        opacity: pressed ? t.opacity.pressed : 1,
      })}
    >
      {leadingIcon ? <Icon icon={leadingIcon} tone={tone} size="small" /> : null}
      <AppText variant="label" tone={tone}>
        {label}
      </AppText>
      {trailingIcon ? <Icon icon={trailingIcon} tone={selected ? 'accent' : 'muted'} size="small" /> : null}
    </Pressable>
  );
}
