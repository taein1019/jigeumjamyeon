import { router } from 'expo-router';
import { ListChecks, Plus } from 'lucide-react-native';
import { Alert, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button } from '@/components';
import { navigateAfterSheet } from '@/features/navigation/afterSheet';
import { PresetRow } from '@/features/presets/PresetRow';
import { hhmmToDate } from '@/lib/sleepCalc';
import { formatClock, formatClockA11y, formatDuration } from '@/lib/timeFormat';
import { presetTotalMin } from '@/store/routineActions';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/** 시트를 닫은 뒤 준비 루틴 편집 화면으로 */
function goToRoutine() {
  navigateAfterSheet('/routine');
}

/** 03 루틴 프리셋 시트 — 고르기 / 복제 / 삭제 / 새로 만들기 */
export default function PresetsSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const presets = useAppStore((s) => s.presets);
  const activeId = useAppStore((s) => s.settings.activePresetId);
  const use24h = useAppStore((s) => s.settings.use24h);
  const store = useAppStore.getState;

  const confirmDelete = (id: string, name: string) =>
    Alert.alert(`'${name}' 루틴을 지울까요?`, '지운 루틴은 되돌릴 수 없어요.', [
      { text: '취소', style: 'cancel' },
      { text: '지우기', style: 'destructive', onPress: () => store().deletePreset(id) },
    ]);

  return (
    // 시트 안에는 내용 뷰가 하나만 있어야 레이아웃이 맞다 (평탄화되지 않게 collapsable=false)
    <View collapsable={false} style={{ flex: 1, backgroundColor: t.color.surface }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: t.space.lg, paddingTop: t.space.xl, gap: t.space.sm }}
      >
        <AppText variant="title" accessibilityRole="header" style={{ marginBottom: t.space.sm }}>
          루틴 바꾸기
        </AppText>
        {[...presets]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((p) => {
            const depart = hhmmToDate(p.defaultDepartTime);
            const total = formatDuration(presetTotalMin(p));
            return (
              <PresetRow
                key={p.id}
                testID={`preset-${p.id}`}
                name={p.name}
                summary={`준비 ${total} · ${formatClock(depart, { use24h })} 출발`}
                summaryA11y={`준비 ${total}, ${formatClockA11y(depart)} 출발`}
                active={p.id === activeId}
                canDelete={presets.length > 1}
                onSelect={() => {
                  store().selectPreset(p.id);
                  router.back();
                }}
                onDuplicate={() => store().duplicatePreset(p.id)}
                onDelete={() => confirmDelete(p.id, p.name)}
              />
            );
          })}
      </ScrollView>

      <View
        collapsable={false}
        style={{
          paddingHorizontal: t.space.lg,
          paddingTop: t.space.md,
          paddingBottom: Math.max(insets.bottom, t.space.lg),
          gap: t.space.sm,
        }}
      >
        <Button icon={ListChecks} label="지금 루틴 편집하기" onPress={goToRoutine} />
        <Button
          variant="secondary"
          icon={Plus}
          label="새 루틴 만들기"
          onPress={() => {
            store().createPreset();
            goToRoutine();
          }}
        />
      </View>
    </View>
  );
}
