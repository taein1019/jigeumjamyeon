import { ScrollView, View } from 'react-native';

import { AppText, Chip } from '@/components';
import type { CycleChipVM } from '@/lib/mainViewModel';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  chips: CycleChipVM[];
  targetSleepMin: number;
  /** 칩을 누르면 목표 수면을 그 주기 길이로 맞춘다 */
  onPick: (sleepMin: number) => void;
}

/** 수면 주기 추천 — "개운하게 일어나려면" 가로 칩 */
export function CycleChips({ chips, targetSleepMin, onPick }: Props) {
  const t = useTheme();
  if (chips.length === 0) return null;
  return (
    <View style={{ gap: t.space.sm }}>
      <AppText variant="label" tone="muted" accessibilityRole="header">
        개운하게 일어나려면
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: t.space.sm }}>
        {chips.map((c) => (
          <Chip
            key={c.key}
            label={c.label}
            accessibilityLabel={c.a11y}
            accessibilityHint="목표 수면 시간을 이 주기에 맞춰요"
            selected={c.sleepMin === targetSleepMin}
            onPress={() => onPick(c.sleepMin)}
          />
        ))}
      </ScrollView>
    </View>
  );
}
