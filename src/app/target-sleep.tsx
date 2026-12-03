import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, ContentColumn, Icon } from '@/components';
import { targetSleepOptions } from '@/lib/sleepGuide';
import { formatDuration } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

const OPTIONS = targetSleepOptions();

/**
 * 목표 수면 시트 — 6~9시간 목록에 권장(7~9시간)·잠 주기(90분) 표시를 붙인다.
 * 하나를 누르면 저장하고 닫힌다.
 */
export default function TargetSleepSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const current = useAppStore((s) => s.settings.targetSleepMin);
  const setTarget = useAppStore((s) => s.setDefaultTargetSleep);

  const pick = (minutes: number) => {
    setTarget(minutes);
    router.back();
  };

  return (
    <View
      // 시트 높이를 내용에 맞춘다 (평탄화되지 않게 collapsable=false)
      collapsable={false}
      style={{
        backgroundColor: t.color.surface,
        paddingHorizontal: t.space.xl,
        paddingTop: t.space.xl,
        paddingBottom: Math.max(insets.bottom, t.space.lg),
      }}
    >
      <ContentColumn>
        <View style={{ gap: t.space.xs, marginBottom: t.space.sm }}>
          <AppText variant="title" accessibilityRole="header">
            얼마나 잘까요?
          </AppText>
          <AppText variant="caption" tone="muted" testID="sleep-guide">
            어른은 하루 7~9시간 자는 게 좋아요. 잠은 90분 주기로 돌아서, 주기가 끝날 때 일어나면 덜 피곤해요.
          </AppText>
        </View>

        <View accessibilityRole="radiogroup" accessibilityLabel="목표 수면">
          {OPTIONS.map((o, i) => {
            const selected = o.minutes === current;
            const label = formatDuration(o.minutes);
            return (
              <Pressable
                key={o.minutes}
                testID={`target-${o.minutes}`}
                accessibilityRole="radio"
                accessibilityLabel={o.tag ? `${label}, ${o.tag}` : label}
                accessibilityState={{ checked: selected }}
                onPress={() => pick(o.minutes)}
                style={({ pressed }) => ({
                  minHeight: t.size.rowHeight,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: t.space.md,
                  borderBottomWidth: i < OPTIONS.length - 1 ? t.stroke.hairline : 0,
                  borderBottomColor: t.color.line,
                  opacity: pressed ? t.opacity.pressed : 1,
                })}
              >
                <AppText variant="body" tone={selected ? 'accent' : 'text'} style={{ flex: 1 }}>
                  {label}
                </AppText>
                {o.tag ? (
                  <AppText variant="caption" tone={o.best ? 'good' : 'muted'}>
                    {o.tag}
                  </AppText>
                ) : null}
                <View style={{ width: t.size.iconSmall }}>
                  {selected ? <Icon icon={Check} tone="accent" size="small" /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ContentColumn>
    </View>
  );
}
