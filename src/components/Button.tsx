import type { LucideIcon } from 'lucide-react-native';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { tapHaptic } from './haptics';
import { Icon } from './Icon';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /**
   * primary   : 화면의 주 버튼 (accent 배경) — 화면당 하나
   * secondary : 보조 버튼 (surface2 배경)
   * text      : 글자만 있는 버튼 (링크 모양, 터치 영역 44)
   */
  variant?: 'primary' | 'secondary' | 'text';
  icon?: LucideIcon;
  /** 삭제처럼 되돌릴 수 없는 동작 (위험색) */
  destructive?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** 문구는 항상 한 줄 — 넘치면 85%까지만 줄인다 */
const MIN_FONT_SCALE = 0.85;

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  destructive = false,
  disabled = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}: ButtonProps) {
  const t = useTheme();
  const primary = variant === 'primary';
  const text = variant === 'text';
  const tone = destructive ? 'danger' : primary ? 'onAccent' : text ? 'accent' : 'text';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => {
        if (primary) tapHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        {
          minHeight: text ? t.size.minTouch : t.size.buttonHeight,
          borderRadius: t.radius.button,
          paddingHorizontal: text ? t.space.sm : t.space.xl,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: primary ? t.color.accent : text ? 'transparent' : t.color.surface2,
          opacity: disabled ? t.opacity.disabled : pressed ? t.opacity.pressed : 1,
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm, maxWidth: '100%' }}>
        {icon ? <Icon icon={icon} tone={tone} size="small" /> : null}
        <AppText
          variant={text ? 'label' : 'body'}
          tone={tone}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={MIN_FONT_SCALE}
          style={{ flexShrink: 1 }}
        >
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}
