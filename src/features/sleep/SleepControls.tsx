/**
 * 잠들기 화면 전용 칩·버튼. 테마와 상관없이 늘 어두운 sleepColor만 쓴다
 * (공용 Button은 테마 accent 배경이라 밤 화면에 너무 밝다).
 */
import { Pressable } from 'react-native';

import { AppText } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';

export interface SleepChipProps {
  label: string;
  selected: boolean;
  /** 고른 소리가 멈춰 있으면 false — 선택은 그대로지만 테두리를 흐리게 보여 준다 */
  lit?: boolean;
  accessibilityHint?: string;
  onPress: () => void;
}

export function SleepChip({ label, selected, lit = true, accessibilityHint, onPress }: SleepChipProps) {
  const t = useTheme();
  const c = t.sleepColor;
  const on = selected && lit;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: t.size.minTouch,
        paddingHorizontal: t.space.md,
        borderRadius: t.radius.pill,
        borderWidth: t.stroke.selected,
        borderColor: on ? c.accent : selected ? c.muted : 'transparent',
        backgroundColor: c.surface,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? t.opacity.pressed : 1,
      })}
    >
      <AppText variant="label" numberOfLines={1} style={{ color: on ? c.accent : c.text }}>
        {label}
      </AppText>
    </Pressable>
  );
}

export interface SleepButtonProps {
  label: string;
  onPress: () => void;
  /**
   * filled : 바탕이 있는 큰 버튼 (그만하기·한 번 더)
   * text   : 글자만 있는 버튼 (알람 맞추기)
   */
  variant?: 'filled' | 'text';
  /** 강조색 글자 */
  accent?: boolean;
  disabled?: boolean;
  accessibilityHint?: string;
}

export function SleepButton({
  label,
  onPress,
  variant = 'filled',
  accent = false,
  disabled = false,
  accessibilityHint,
}: SleepButtonProps) {
  const t = useTheme();
  const c = t.sleepColor;
  const filled = variant === 'filled';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: filled ? t.size.buttonHeight : t.size.minTouch,
        paddingHorizontal: filled ? t.space.xl : t.space.sm,
        borderRadius: t.radius.button,
        backgroundColor: filled ? c.surface : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? t.opacity.disabled : pressed ? t.opacity.pressed : 1,
      })}
    >
      <AppText variant={filled ? 'body' : 'label'} numberOfLines={1} style={{ color: accent ? c.accent : c.text }}>
        {label}
      </AppText>
    </Pressable>
  );
}
