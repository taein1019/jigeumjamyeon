import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { AppText, ContentColumn, ListRow } from '@/components';
import { hhmmToDate } from '@/lib/sleepCalc';
import { formatClock, formatClockA11y } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * "어떤 루틴으로 나가요?" 시트 — 쉬는 날 밤에 루틴이 여럿일 때 메인의 "내일은 나가요"에서 연다.
 * 고르면 그 밤만 그 루틴으로 나가는 날이 되고 시트가 닫힌다. 복제·삭제는 루틴 바꾸기 시트에서.
 */
export default function NightRoutineSheet() {
  const t = useTheme();
  const presets = useAppStore((s) => s.presets);
  const use24h = useAppStore((s) => s.settings.use24h);
  const setNightWork = useAppStore((s) => s.setNightWork);

  return (
    // 시트 안에는 내용 뷰가 하나만 있어야 레이아웃이 맞다 (평탄화되지 않게 collapsable=false)
    <View collapsable={false} style={{ flex: 1, backgroundColor: t.color.surface }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: t.space.lg,
          paddingTop: t.space.xl,
          paddingBottom: t.space.lg,
        }}
      >
        <ContentColumn>
          <View style={{ gap: t.space.sm }}>
            <AppText variant="title" accessibilityRole="header" style={{ marginBottom: t.space.sm }}>
              어떤 루틴으로 나가요?
            </AppText>
            {[...presets]
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((p) => {
                const depart = hhmmToDate(p.defaultDepartTime);
                return (
                  <View
                    key={p.id}
                    style={{
                      backgroundColor: t.color.surface2,
                      borderRadius: t.radius.card,
                      paddingHorizontal: t.space.lg,
                    }}
                  >
                    <ListRow
                      testID={`night-preset-${p.id}`}
                      label={p.name}
                      value={`${formatClock(depart, { use24h })} 출발`}
                      accessibilityLabel={`${p.name}, ${formatClockA11y(depart)} 출발`}
                      accessibilityHint="눌러서 이 루틴으로 나가요"
                      onPress={() => {
                        setNightWork(p.id);
                        router.back();
                      }}
                    />
                  </View>
                );
              })}
          </View>
        </ContentColumn>
      </ScrollView>
    </View>
  );
}
