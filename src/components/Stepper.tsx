import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { formatDuration } from '@/lib/timeFormat';
import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { selectionHaptic } from './haptics';
import { Icon } from './Icon';

export interface StepperProps {
  value: number;
  onChange: (next: number) => void;
  /** 무엇을 조절하는지. 스크린리더가 "씻기, 30분, 조절 가능"처럼 읽는다 */
  label: string;
  step?: number;
  min?: number;
  max?: number;
  /** 기본은 "1시간 5분" 형식 */
  format?: (value: number) => string;
  /** 값이 짧을 때("15분", "30분") 가운데 칸을 좁혀 라벨 자리를 넓힌다 */
  compact?: boolean;
  testID?: string;
}

/** 범위를 벗어나지 않게 step만큼 움직인다. */
export function stepValue(value: number, direction: 1 | -1, step: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value + direction * step));
}

export function Stepper({
  value,
  onChange,
  label,
  step = 5,
  min = 0,
  max = 600,
  format = formatDuration,
  compact = false,
  testID,
}: StepperProps) {
  const t = useTheme();
  const canDec = value > min;
  const canInc = value < max;

  const move = (direction: 1 | -1) => {
    const next = stepValue(value, direction, step, min, max);
    if (next === value) return;
    selectionHaptic();
    onChange(next);
  };

  const text = format(value);

  return (
    <View
      testID={testID}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'increment') move(1);
        if (e.nativeEvent.actionName === 'decrement') move(-1);
      }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: compact ? t.space.xs : t.space.sm }}
    >
      <StepButton icon={Minus} enabled={canDec} onPress={() => move(-1)} testID={testID && `${testID}-dec`} />
      <AppText variant="label" align="center" style={{ minWidth: compact ? t.size.stepperValueCompact : t.size.stepperValue }}>
        {text}
      </AppText>
      <StepButton icon={Plus} enabled={canInc} onPress={() => move(1)} testID={testID && `${testID}-inc`} />
    </View>
  );
}

function StepButton({
  icon,
  enabled,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  enabled: boolean;
  onPress: () => void;
  testID?: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      testID={testID}
      disabled={!enabled}
      accessibilityState={{ disabled: !enabled }}
      onPress={onPress}
      style={({ pressed }) => ({
        width: t.size.minTouch,
        height: t.size.minTouch,
        borderRadius: t.radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: t.color.surface2,
        opacity: !enabled ? t.opacity.disabled : pressed ? t.opacity.pressed : 1,
      })}
    >
      <Icon icon={icon} tone="text" size="small" />
    </Pressable>
  );
}
