import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Chip } from '@/components';
import { MINUTE_STEP } from '@/features/departPicker/openDepartPicker';
import { useNow } from '@/hooks/useNow';
import { hhmmToDate, resolveDepartAt, toHHmm } from '@/lib/sleepCalc';
import { departDayLabel } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * 출발 시간 휠 피커 시트 (iOS formSheet).
 * - 기본: 메인의 "내일 몇 시에 나가요?" — 휠을 돌리면 바로 저장되어 뒤의 결과가 함께 바뀐다.
 * - presetId가 있으면: 그 루틴의 기본 출발 시간.
 * "확인"은 닫기만 한다.
 */
export default function DepartTimeSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { fine, presetId } = useLocalSearchParams<{ fine?: string; presetId?: string }>();
  const [oneMinute, setOneMinute] = useState(fine === '1');

  const preset = useAppStore((s) => (presetId ? s.presets.find((p) => p.id === presetId) : undefined));
  const mainDepart = useAppStore((s) => s.lastInput.departTime);
  const setDepartTime = useAppStore((s) => s.setDepartTime);
  const setPresetDepartTime = useAppStore((s) => s.setPresetDepartTime);
  const use24h = useAppStore((s) => s.settings.use24h);
  const now = useNow();

  const departTime = preset ? preset.defaultDepartTime : mainDepart;
  const save = (value: string) => (preset ? setPresetDepartTime(preset.id, value) : setDepartTime(value));
  const subLabel = preset ? '이 루틴을 고르면 자동으로 들어가요' : departDayLabel(resolveDepartAt(now, departTime).departDay);

  return (
    // 시트 안에는 내용 뷰가 하나만 있어야 레이아웃이 맞다 (평탄화되지 않게 collapsable=false)
    <View
      collapsable={false}
      style={{
        backgroundColor: t.color.surface,
        paddingHorizontal: t.space.xl,
        paddingTop: t.space.xl,
        paddingBottom: Math.max(insets.bottom, t.space.xl),
        gap: t.space.lg,
      }}
    >
      <View style={{ gap: t.space.xs }}>
        <AppText variant="title" accessibilityRole="header">
          {preset ? `${preset.name} 기본 출발 시간` : '나가는 시간'}
        </AppText>
        <AppText variant="label" tone="muted">
          {subLabel}
        </AppText>
      </View>

      <DateTimePicker
        value={hhmmToDate(departTime)}
        mode="time"
        display="spinner"
        minuteInterval={oneMinute ? 1 : MINUTE_STEP}
        locale={use24h ? 'en-GB' : 'ko-KR'}
        themeVariant={t.name}
        textColor={t.color.text}
        onValueChange={(_event, date) => save(toHHmm(date))}
      />

      <Chip
        label="1분 단위로 고르기"
        selected={oneMinute}
        onPress={() => setOneMinute((v) => !v)}
        accessibilityHint={oneMinute ? '5분 단위로 돌아가요' : '1분 단위로 고를 수 있어요'}
      />

      <Button label="확인" onPress={() => router.back()} />
    </View>
  );
}
