import type { LucideIcon } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { tapHaptic } from './haptics';
import { Icon } from './Icon';

export interface IconButtonProps {
  icon: LucideIcon;
  /** 아이콘만 있으므로 반드시 무엇을 하는지 적는다 */
  label: string;
  onPress: () => void;
  /** plain: 헤더용 투명 44 / filled: 주 버튼 옆 56 정사각형 */
  variant?: 'plain' | 'filled';
  accessibilityHint?: string;
  testID?: string;
}

export function IconButton({ icon, label, onPress, variant = 'plain', accessibilityHint, testID }: IconButtonProps) {
  const t = useTheme();
  const filled = variant === 'filled';
  const box = filled ? t.size.buttonHeight : t.size.minTouch;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      onPress={() => {
        if (filled) tapHaptic();
        onPress();
      }}
      style={({ pressed }) => ({
        width: box,
        height: box,
        borderRadius: filled ? t.radius.button : t.radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: filled ? t.color.surface2 : 'transparent',
        opacity: pressed ? t.opacity.pressed : 1,
      })}
    >
      <Icon icon={icon} tone="text" />
    </Pressable>
  );
}
