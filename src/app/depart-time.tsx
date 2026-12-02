import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button } from '@/components';
import { isTomorrow, MINUTE_STEP } from '@/features/departPicker/openDepartPicker';
import { useNow } from '@/hooks/useNow';
import { hhmmToDate, toHHmm } from '@/lib/sleepCalc';
import { formatClock } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * 출발 시간 시트 (iOS formSheet).
 * - 기본: 메인의 나가는 시간 / presetId가 있으면 그 루틴의 평소 나가는 시간
 * 휠을 돌려도 바로 바뀌지 않고, "이 시간으로 정하기"를 눌러야 저장된다. 아래로 내려 닫으면 취소.
 */
export default function DepartTimeSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const { fine, presetId } = useLocalSearchParams<{ fine?: string; presetId?: string }>();
  const [oneMinute, setOneMinute] = useState(fine === '1');

  const preset = useAppStore((s) => (presetId ? s.presets.find((p) => p.id === presetId) : undefined));
  const mainDepart = useAppStore((s) => s.lastInput.departTime);
  const setDepartTime = useAppStore((s) => s.setDepartTime);
  const setPresetDepartTime = useAppStore((s) => s.setPresetDepartTime);
  const use24h = useAppStore((s) => s.settings.use24h);

  const [draft, setDraft] = useState(preset ? preset.defaultDepartTime : mainDepart);
  const draftDate = hhmmToDate(draft);

  const confirm = () => {
    if (preset) setPresetDepartTime(preset.id, draft);
    else setDepartTime(draft);
    router.back();
  };

  return (
    <View
      // 시트 안에는 내용 뷰가 하나만 있어야 레이아웃이 맞다 (평탄화되지 않게 collapsable=false)
      collapsable={false}
      style={{
        backgroundColor: t.color.surface,
        paddingHorizontal: t.space.xl,
        paddingTop: t.space.xl,
        paddingBottom: Math.max(insets.bottom, t.space.lg),
        gap: t.space.sm,
      }}
    >
      <AppText variant="title" accessibilityRole="header">
        {preset ? '평소 몇 시에 나가요?' : '내일 몇 시에 나가요?'}
      </AppText>
      {!preset && isTomorrow(draft, now) ? (
        <AppText variant="caption" tone="muted" testID="tomorrow-hint">
          오늘이 아니라 내일 {formatClock(draftDate, { use24h })}이에요
        </AppText>
      ) : null}

      <DateTimePicker
        testID="depart-picker"
        value={draftDate}
        mode="time"
        display="spinner"
        minuteInterval={oneMinute ? 1 : MINUTE_STEP}
        locale={use24h ? 'en-GB' : 'ko-KR'}
        themeVariant={t.name}
        textColor={t.color.text}
        onValueChange={(_event, date) => setDraft(toHHmm(date))}
      />

      <Button
        variant="text"
        label={oneMinute ? '5분 단위로 고르기' : '1분 단위로 고르기'}
        onPress={() => setOneMinute((v) => !v)}
        style={{ alignSelf: 'center' }}
      />
      <Button testID="confirm-depart" label="이 시간으로 정하기" onPress={confirm} />
    </View>
  );
}
