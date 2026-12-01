import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { selectionHaptic } from './haptics';

export interface SegmentOption<V> {
  value: V;
  label: string;
  /** 스크린리더용. 기본은 label */
  a11y?: string;
}

export interface SegmentedProps<V> {
  options: SegmentOption<V>[];
  value: V;
  onChange: (value: V) => void;
  /** 무엇을 고르는지. 예: "테마" */
  accessibilityLabel: string;
  testID?: string;
}

/** 여러 값 중 하나를 고르는 칸 나눔 버튼 (라디오 그룹) */
export function Segmented<V extends string | number | null>({
  options,
  value,
  onChange,
  accessibilityLabel,
  testID,
}: SegmentedProps<V>) {
  const t = useTheme();
  return (
    <View
      testID={testID}
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: 'row',
        backgroundColor: t.color.surface2,
        borderRadius: t.radius.input,
        padding: t.space.xs,
        gap: t.space.xs,
      }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.a11y ?? o.label}
            accessibilityState={{ checked: selected }}
            onPress={() => {
              if (selected) return;
              selectionHaptic();
              onChange(o.value);
            }}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: t.size.minTouch,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: t.radius.input,
              backgroundColor: selected ? t.color.accent : 'transparent',
              opacity: pressed && !selected ? t.opacity.pressed : 1,
            })}
          >
            <AppText variant="label" tone={selected ? 'onAccent' : 'text'} numberOfLines={1} adjustsFontSizeToFit>
              {o.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
