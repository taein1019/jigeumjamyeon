import { Pressable, View } from 'react-native';

import { AppText } from '@/components';
import { WEEKDAY_LABEL, WEEKDAY_ORDER } from '@/lib/weekdays';
import type { Preset, WeekSchedule, Weekday } from '@/store/types';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  schedule: WeekSchedule;
  presetId: string;
  presets: Preset[];
  /** on = 이 루틴으로 켠다(다른 루틴 요일이면 옮겨 온다), off = 비운다 */
  onToggle: (weekday: Weekday, on: boolean) => void;
}

/** 월~일 7칩. 켜짐 = 그 요일이 이 루틴. */
export function WeekdayChips({ schedule, presetId, presets, onToggle }: Props) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: t.space.xs, flexWrap: 'wrap' }}>
      {WEEKDAY_ORDER.map((d) => {
        const owner = schedule[d];
        const checked = owner === presetId;
        const ownerName = owner && !checked ? presets.find((p) => p.id === owner)?.name : undefined;
        return (
          <Pressable
            key={d}
            testID={`weekday-${d}`}
            accessibilityRole="checkbox"
            accessibilityLabel={`${WEEKDAY_LABEL[d]}요일`}
            accessibilityState={{ checked }}
            accessibilityHint={ownerName ? `지금은 '${ownerName}' 루틴이에요. 누르면 이 루틴으로 옮겨요` : undefined}
            onPress={() => onToggle(d, !checked)}
            style={({ pressed }) => ({
              flex: 1,
              minWidth: t.size.minTouch,
              minHeight: t.size.minTouch,
              borderRadius: t.radius.pill,
              borderWidth: t.stroke.selected,
              borderColor: checked ? t.color.accent : 'transparent',
              backgroundColor: t.color.surface2,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? t.opacity.pressed : 1,
            })}
          >
            <AppText variant="label" tone={checked ? 'accent' : 'muted'} numberOfLines={1}>
              {WEEKDAY_LABEL[d]}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
