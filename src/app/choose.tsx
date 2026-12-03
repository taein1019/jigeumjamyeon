import { router, useLocalSearchParams } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, ContentColumn, Icon } from '@/components';
import { CHOICE_TITLE, currentValue, optionsFor, type ChoiceField } from '@/features/settings/options';
import { useAppStore } from '@/store/useAppStore';
import type { AlarmMethod, BedtimeReminderMin, ThemeMode } from '@/store/types';
import { useTheme } from '@/theme/ThemeProvider';

const FIELDS: ChoiceField[] = ['fallAsleep', 'reminder', 'alarmMethod', 'theme'];

/** 설정 값 고르기 시트 — 하나를 누르면 저장하고 닫힌다. */
export default function ChooseSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { field: raw } = useLocalSearchParams<{ field?: string }>();
  const field = FIELDS.includes(raw as ChoiceField) ? (raw as ChoiceField) : 'theme';
  const settings = useAppStore((s) => s.settings);
  const store = useAppStore.getState;
  const selected = currentValue(field, settings);

  const pick = (value: number | string) => {
    if (field === 'fallAsleep') store().setFallAsleep(value as number);
    if (field === 'reminder') store().setBedtimeReminder(value as BedtimeReminderMin);
    if (field === 'alarmMethod') store().setAlarmMethod(value as AlarmMethod);
    if (field === 'theme') store().setThemeMode(value as ThemeMode);
    router.back();
  };

  return (
    <View collapsable={false} style={{ flex: 1, backgroundColor: t.color.surface }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: t.space.xl,
          paddingTop: t.space.xl,
          paddingBottom: Math.max(insets.bottom, t.space.lg),
        }}
      >
        <ContentColumn>
          <AppText variant="title" accessibilityRole="header" style={{ marginBottom: t.space.sm }}>
            {CHOICE_TITLE[field]}
          </AppText>
          <View accessibilityRole="radiogroup" accessibilityLabel={CHOICE_TITLE[field]}>
            {optionsFor(field, Platform.OS).map((o, i, all) => {
              const isSelected = o.value === selected;
              return (
                <Pressable
                  key={String(o.value)}
                  testID={`choice-${o.value}`}
                  accessibilityRole="radio"
                  accessibilityLabel={o.label}
                  accessibilityHint={o.hint}
                  accessibilityState={{ checked: isSelected }}
                  onPress={() => pick(o.value)}
                  style={({ pressed }) => ({
                    minHeight: t.size.rowHeight,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: t.space.md,
                    paddingVertical: t.space.sm,
                    borderBottomWidth: i < all.length - 1 ? t.stroke.hairline : 0,
                    borderBottomColor: t.color.line,
                    opacity: pressed ? t.opacity.pressed : 1,
                  })}
                >
                  <View style={{ flex: 1 }}>
                    <AppText variant="body" tone={isSelected ? 'accent' : 'text'}>
                      {o.label}
                    </AppText>
                    {o.hint ? (
                      <AppText variant="caption" tone="muted">
                        {o.hint}
                      </AppText>
                    ) : null}
                  </View>
                  {isSelected ? <Icon icon={Check} tone="accent" size="small" /> : null}
                </Pressable>
              );
            })}
          </View>
        </ContentColumn>
      </ScrollView>
    </View>
  );
}
