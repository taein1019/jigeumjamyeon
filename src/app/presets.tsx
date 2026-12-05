import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { Alert, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, ContentColumn, useToast } from '@/components';
import { PresetRow } from '@/features/presets/PresetRow';
import { hhmmToDate } from '@/lib/sleepCalc';
import { deleteMoveNote, weekdaySummary, weekdaySummaryA11y } from '@/lib/weekdays';
import { formatClock, formatClockA11y, formatDuration } from '@/lib/timeFormat';
import { presetTotalMin } from '@/store/routineActions';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * 루틴 바꾸기 시트 — 준비 루틴 화면의 제목(루틴 이름 ⌄)에서 연다.
 * 고르기 / 복제 / 삭제 / 새로 만들기. 고르거나 만들면 시트가 닫히고 아래 편집 화면에 바로 보인다.
 */
export default function PresetsSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const presets = useAppStore((s) => s.presets);
  const activeId = useAppStore((s) => s.settings.activePresetId);
  const use24h = useAppStore((s) => s.settings.use24h);
  const weekSchedule = useAppStore((s) => s.settings.weekSchedule);
  const store = useAppStore.getState;
  const showToast = useToast();

  const confirmDelete = (id: string, name: string) => {
    const note = deleteMoveNote(store(), id);
    const message = note ? `${note}\n지운 루틴은 되돌릴 수 없어요.` : '지운 루틴은 되돌릴 수 없어요.';
    Alert.alert(`'${name}' 루틴을 지울까요?`, message, [
      { text: '취소', style: 'cancel' },
      { text: '지우기', style: 'destructive', onPress: () => store().deletePreset(id) },
    ]);
  };

  return (
    // 시트 안에는 내용 뷰가 하나만 있어야 레이아웃이 맞다 (평탄화되지 않게 collapsable=false)
    <View collapsable={false} style={{ flex: 1, backgroundColor: t.color.surface }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: t.space.lg, paddingTop: t.space.xl }}
      >
        <ContentColumn>
          <View style={{ gap: t.space.sm }}>
            <AppText variant="title" accessibilityRole="header" style={{ marginBottom: t.space.sm }}>
              루틴 바꾸기
            </AppText>
            {[...presets]
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((p) => {
                const depart = hhmmToDate(p.defaultDepartTime);
                const total = formatDuration(presetTotalMin(p));
                const days = weekdaySummary(weekSchedule, p.id);
                const daysA11y = weekdaySummaryA11y(weekSchedule, p.id);
                return (
                  <PresetRow
                    key={p.id}
                    testID={`preset-${p.id}`}
                    name={p.name}
                    summary={`${days} · 준비 ${total} · ${formatClock(depart, { use24h })} 출발`}
                    summaryA11y={`${daysA11y}, 준비 ${total}, ${formatClockA11y(depart)} 출발`}
                    active={p.id === activeId}
                    canDelete={presets.length > 1}
                    onSelect={() => {
                      store().selectPreset(p.id);
                      // 요일이 없는 루틴은 편집만 되고 계산에는 안 쓰인다
                      if (!weekSchedule.includes(p.id)) showToast('요일을 정해야 계산에 쓰여요');
                      router.back();
                    }}
                    onDuplicate={() => store().duplicatePreset(p.id)}
                    onDelete={() => confirmDelete(p.id, p.name)}
                  />
                );
              })}
          </View>
        </ContentColumn>
      </ScrollView>

      <View
        collapsable={false}
        style={{
          paddingHorizontal: t.space.lg,
          paddingTop: t.space.md,
          paddingBottom: Math.max(insets.bottom, t.space.lg),
        }}
      >
        <ContentColumn>
          <Button
            variant="secondary"
            icon={Plus}
            label="새 루틴 만들기"
            onPress={() => {
              store().createPreset();
              router.back();
            }}
          />
        </ContentColumn>
      </View>
    </View>
  );
}
