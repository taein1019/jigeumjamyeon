import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { tapHaptic } from './haptics';
import { Icon } from './Icon';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** primary: 하단 고정 주 버튼 / secondary: 보조 버튼 */
  variant?: 'primary' | 'secondary';
  icon?: LucideIcon;
  disabled?: boolean;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  accessibilityHint,
  style,
  testID,
}: ButtonProps) {
  const t = useTheme();
  const primary = variant === 'primary';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        if (primary) tapHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: t.size.buttonHeight,
          borderRadius: t.radius.button,
          paddingHorizontal: t.space.xl,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: primary ? t.color.accent : 'transparent',
          borderWidth: primary ? 0 : t.stroke.hairline,
          borderColor: t.color.line,
          opacity: disabled ? t.opacity.disabled : pressed ? t.opacity.pressed : 1,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
        {icon ? <Icon icon={icon} tone={primary ? 'onAccent' : 'text'} size="small" /> : null}
        <AppText variant="button" tone={primary ? 'onAccent' : 'text'}>
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}
