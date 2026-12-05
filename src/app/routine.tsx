import { router } from 'expo-router';
import { ChevronDown, Plus } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Sortable, { type SortableGridRenderItem } from 'react-native-sortables';

import {
  AppText,
  BackButton,
  Button,
  ContentColumn,
  HeaderBar,
  Icon,
  ListRow,
  Stepper,
  TextField,
} from '@/components';
import { openDepartPicker } from '@/features/departPicker/openDepartPicker';
import { PrepItemRow } from '@/features/routine/PrepItemRow';
import { WeekdayChips } from '@/features/routine/WeekdayChips';
import { hhmmToDate } from '@/lib/sleepCalc';
import { formatClock, formatClockA11y, formatDuration } from '@/lib/timeFormat';
import { BUFFER_MAX, moveIndex, presetTotalMin } from '@/store/routineActions';
import type { PrepItem } from '@/store/types';
import { useActivePreset, useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

const BUFFER_STEP = 5;

/**
 * 준비 루틴 — 메인의 "준비 시간" 줄에서 바로 온다.
 * 제목(루틴 이름 ⌄)을 누르면 루틴 바꾸기 시트. "편집"을 누르면 이름 고치기·삭제.
 */
export default function RoutineScreen() {
  const t = useTheme();
  const preset = useActivePreset();
  const use24h = useAppStore((s) => s.settings.use24h);
  const presets = useAppStore((s) => s.presets);
  const weekSchedule = useAppStore((s) => s.settings.weekSchedule);
  const store = useAppStore.getState;
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const [editing, setEditing] = useState(false);
  const [focusId, setFocusId] = useState<string | null>(null);

  const presetId = preset.id;
  const total = presetTotalMin(preset);
  const departDate = hhmmToDate(preset.defaultDepartTime);
  const items = preset.items;

  const confirmDelete = useCallback(
    (item: PrepItem) =>
      Alert.alert(`'${item.name}' 항목을 지울까요?`, undefined, [
        { text: '취소', style: 'cancel' },
        { text: '지우기', style: 'destructive', onPress: () => store().removePrepItem(presetId, item.id) },
      ]),
    [presetId, store],
  );

  const renderItem = useCallback<SortableGridRenderItem<PrepItem>>(
    ({ item, index }) => (
      <PrepItemRow
        item={item}
        index={index}
        count={items.length}
        editing={editing}
        autoFocus={item.id === focusId}
        divider
        onChange={(patch) => store().updatePrepItem(presetId, item.id, patch)}
        onDelete={() => confirmDelete(item)}
        onMove={(to) =>
          store().reorderPrepItems(
            presetId,
            moveIndex(
              items.map((i) => i.id),
              index,
              to,
            ),
          )
        }
      />
    ),
    [items, editing, presetId, focusId, confirmDelete, store],
  );

  const addItem = () => {
    setEditing(true);
    setFocusId(store().addPrepItem(presetId));
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  const card = { backgroundColor: t.color.surface, borderRadius: t.radius.card, overflow: 'hidden' as const };

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: t.color.bg }}>
      <ContentColumn>
        <HeaderBar
          left={<BackButton onPress={() => router.back()} />}
          title={
            <Pressable
              testID="preset-switch"
              accessibilityRole="button"
              accessibilityLabel={`준비 루틴, ${preset.name}`}
              accessibilityHint="눌러서 다른 루틴으로 바꿔요"
              onPress={() => router.push('/presets')}
              style={({ pressed }) => ({
                minHeight: t.size.minTouch,
                flexDirection: 'row',
                alignItems: 'center',
                gap: t.space.xs,
                opacity: pressed ? t.opacity.pressed : 1,
              })}
            >
              <AppText variant="title" numberOfLines={1}>
                {preset.name}
              </AppText>
              <Icon icon={ChevronDown} size="small" />
            </Pressable>
          }
          right={
            <Button
              testID="edit-toggle"
              variant="text"
              label={editing ? '완료' : '편집'}
              onPress={() => {
                setEditing((v) => !v);
                setFocusId(null);
              }}
            />
          }
        />
      </ContentColumn>

      <Animated.ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingVertical: t.space.lg, paddingHorizontal: t.space.md }}
      >
        <ContentColumn>
          <View style={{ gap: t.space.lg }}>
            <View style={[card, { padding: t.space.lg, gap: t.space.xs }]}>
              <AppText variant="title" testID="total">
                준비에 {formatDuration(total)} 걸려요
              </AppText>
              {preset.bufferMin > 0 ? (
                <AppText variant="caption" tone="muted">
                  여유 {formatDuration(preset.bufferMin)} 포함
                </AppText>
              ) : null}
            </View>

            {editing ? (
              <View style={[card, { paddingHorizontal: t.space.lg }]}>
                <ListRow
                  label="루틴 이름"
                  control={
                    <View style={{ flex: 1 }}>
                      <TextField
                        testID="preset-name"
                        value={preset.name}
                        onCommit={(name) => store().renamePreset(presetId, name)}
                        accessibilityLabel={`루틴 이름, ${preset.name}`}
                        variant="body"
                      />
                    </View>
                  }
                />
              </View>
            ) : null}

            <View style={{ gap: t.space.sm }}>
              <AppText variant="caption" tone="muted" style={{ paddingHorizontal: t.space.xs }} accessibilityRole="header">
                준비 항목 · 왼쪽 손잡이를 끌어 순서를 바꿔요
              </AppText>
              <View style={[card, { paddingHorizontal: t.space.sm }]}>
                <Sortable.Grid
                  columns={1}
                  data={items}
                  keyExtractor={(item) => item.id}
                  renderItem={renderItem}
                  customHandle
                  scrollableRef={scrollRef}
                  onDragEnd={({ data }) => store().reorderPrepItems(presetId, data.map((i) => i.id))}
                />
                <Pressable
                  testID="add-item"
                  accessibilityRole="button"
                  accessibilityLabel="준비 항목 추가"
                  onPress={addItem}
                  style={({ pressed }) => ({
                    minHeight: t.size.rowHeight,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: t.space.sm,
                    paddingHorizontal: t.space.md,
                    opacity: pressed ? t.opacity.pressed : 1,
                  })}
                >
                  <Icon icon={Plus} tone="accent" size="small" />
                  <AppText variant="body" tone="accent">
                    준비 항목 추가
                  </AppText>
                </Pressable>
              </View>
            </View>

            <View style={[card, { paddingHorizontal: t.space.lg }]}>
              <ListRow
                label="여유 시간"
                divider
                control={
                  <Stepper
                    testID="buffer"
                    label="여유 시간"
                    value={preset.bufferMin}
                    onChange={(v) => store().setBuffer(presetId, v)}
                    step={BUFFER_STEP}
                    max={BUFFER_MAX}
                    compact
                  />
                }
              />
              <View style={{ paddingVertical: t.space.md, gap: t.space.sm }}>
                <AppText variant="body">요일</AppText>
                <WeekdayChips
                  schedule={weekSchedule}
                  presetId={presetId}
                  presets={presets}
                  onToggle={(d, on) => store().setWeekday(d, on ? presetId : null)}
                />
              </View>
              <ListRow
                testID="preset-depart"
                label="평소 나가는 시간"
                value={formatClock(departDate, { use24h })}
                accessibilityLabel={`평소 나가는 시간, ${formatClockA11y(departDate)}`}
                accessibilityHint="이 루틴의 요일에 이 시간으로 계산해요"
                onPress={() =>
                  openDepartPicker({
                    departTime: preset.defaultDepartTime,
                    use24h,
                    fine: false,
                    presetId,
                    onChange: (v) => store().setPresetDepartTime(presetId, v),
                  })
                }
              />
            </View>
          </View>
        </ContentColumn>
      </Animated.ScrollView>
    </SafeAreaView>
  );
}
