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
 * 나가는 시간 휠 피커 시트 (iOS formSheet).
 * 휠을 돌리면 바로 저장되어 뒤의 결과가 함께 바뀐다. "확인"은 닫기만 한다.
 */
export default function DepartTimeSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { fine } = useLocalSearchParams<{ fine?: string }>();
  const [oneMinute, setOneMinute] = useState(fine === '1');

  const departTime = useAppStore((s) => s.lastInput.departTime);
  const setDepartTime = useAppStore((s) => s.setDepartTime);
  const use24h = useAppStore((s) => s.settings.use24h);
  const { departDay } = resolveDepartAt(useNow(), departTime);

  return (
    <View
      style={{
        backgroundColor: t.color.surface,
        paddingHorizontal: t.space.xl,
        paddingTop: t.space.xl,
        paddingBottom: Math.max(insets.bottom, t.space.xl),
        gap: t.space.lg,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <AppText variant="title" accessibilityRole="header">
          나가는 시간
        </AppText>
        <AppText variant="label" tone="muted">
          {departDayLabel(departDay)}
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
        onValueChange={(_event, date) => setDepartTime(toHHmm(date))}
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
