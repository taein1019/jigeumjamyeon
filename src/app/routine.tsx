import { router } from 'expo-router';
import { ChevronLeft, Clock, Pencil, Plus } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';
import Animated, { useAnimatedRef } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Sortable, { type SortableGridRenderItem } from 'react-native-sortables';

import { AppText, Button, Card, Icon, IconButton, Stepper, TextField, ValueRow } from '@/components';
import { openDepartPicker } from '@/features/departPicker/openDepartPicker';
import { PrepItemRow } from '@/features/routine/PrepItemRow';
import { hhmmToDate } from '@/lib/sleepCalc';
import { formatClock, formatClockA11y, formatDuration } from '@/lib/timeFormat';
import { BUFFER_MAX, moveIndex, presetTotalMin } from '@/store/routineActions';
import type { PrepItem } from '@/store/types';
import { useActivePreset, useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

const BUFFER_STEP = 5;

/** 02 준비 루틴 — 지금 선택된 루틴의 항목·여유 시간·기본 출발 시간을 편집한다. */
export default function RoutineScreen() {
  const t = useTheme();
  const preset = useActivePreset();
  const use24h = useAppStore((s) => s.settings.use24h);
  const store = useAppStore.getState;
  const scrollRef = useAnimatedRef<Animated.ScrollView>();
  const [focusId, setFocusId] = useState<string | null>(null);

  const presetId = preset.id;
  const total = presetTotalMin(preset);
  const departDate = hhmmToDate(preset.defaultDepartTime);

  const confirmDelete = useCallback(
    (item: PrepItem) =>
      Alert.alert(`'${item.name}' 항목을 지울까요?`, undefined, [
        { text: '취소', style: 'cancel' },
        { text: '지우기', style: 'destructive', onPress: () => store().removePrepItem(presetId, item.id) },
      ]),
    [presetId, store],
  );

  const items = preset.items;
  const renderItem = useCallback<SortableGridRenderItem<PrepItem>>(
    ({ item, index }) => (
      <PrepItemRow
        item={item}
        index={index}
        count={items.length}
        autoFocus={item.id === focusId}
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
    [items, presetId, focusId, confirmDelete, store],
  );

  const addItem = () => {
    setFocusId(store().addPrepItem(presetId));
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.color.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: t.space.sm }}>
        <IconButton icon={ChevronLeft} label="뒤로" onPress={() => router.back()} />
        <AppText variant="title" accessibilityRole="header">
          준비 루틴
        </AppText>
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ padding: t.space.lg, gap: t.space.lg }}
      >
        <Card style={{ gap: t.space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
            <View style={{ flex: 1 }}>
              <TextField
                testID="preset-name"
                variant="title"
                value={preset.name}
                onCommit={(name) => store().renamePreset(presetId, name)}
                accessibilityLabel={`루틴 이름, ${preset.name}`}
              />
            </View>
            <Icon icon={Pencil} size="small" />
          </View>
          <ValueRow
            testID="preset-depart"
            icon={Clock}
            label="기본 출발 시간"
            hint="이 루틴을 고르면 메인에 자동으로 들어가요"
            value={formatClock(departDate, { use24h })}
            accessibilityLabel={`기본 출발 시간, ${formatClockA11y(departDate)}`}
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
        </Card>

        <View style={{ gap: t.space.sm }}>
          <AppText variant="label" tone="muted" accessibilityRole="header">
            준비 항목 · 핸들을 끌어 순서를 바꿔요
          </AppText>
          <Sortable.Grid
            columns={1}
            data={preset.items}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            rowGap={t.space.sm}
            customHandle
            scrollableRef={scrollRef}
            onDragEnd={({ data }) => store().reorderPrepItems(presetId, data.map((i) => i.id))}
          />
        </View>

        <Card density="compact" style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
          <AppText variant="bodyStrong" style={{ flex: 1 }}>
            혹시 몰라 여유 두기
          </AppText>
          <Stepper
            testID="buffer"
            label="여유 시간"
            value={preset.bufferMin}
            onChange={(v) => store().setBuffer(presetId, v)}
            step={BUFFER_STEP}
            max={BUFFER_MAX}
          />
        </Card>
      </Animated.ScrollView>

      <SafeAreaView edges={['bottom']} style={{ backgroundColor: t.color.bg }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: t.space.md,
            paddingHorizontal: t.space.lg,
            paddingTop: t.space.sm,
            paddingBottom: t.space.md,
          }}
        >
          <View
            accessible
            accessibilityLabel={`준비 총 ${formatDuration(total)}${preset.bufferMin > 0 ? `, 여유 ${formatDuration(preset.bufferMin)} 포함` : ''}`}
            style={{ flex: 1 }}
          >
            <AppText variant="title" testID="total">
              총 {formatDuration(total)}
            </AppText>
            {preset.bufferMin > 0 ? (
              <AppText variant="caption" tone="muted">
                여유 {formatDuration(preset.bufferMin)} 포함
              </AppText>
            ) : null}
          </View>
          <Button variant="secondary" icon={Plus} label="항목 추가" onPress={addItem} />
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}
