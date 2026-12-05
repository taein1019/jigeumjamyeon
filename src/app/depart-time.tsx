import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button } from '@/components';
import {
  isTomorrow,
  MINUTE_STEP,
  WAKE_PROBLEM_TEXT,
  wakeTimeToSave,
} from '@/features/departPicker/openDepartPicker';
import { useSetNightDepart } from '@/features/departPicker/useSetNightDepart';
import { useSleepResult } from '@/hooks/useSleepResult';
import { toDateKey } from '@/lib/night';
import { hhmmToDate, toHHmm } from '@/lib/sleepCalc';
import { formatClock } from '@/lib/timeFormat';
import { useActivePreset, useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/**
 * 시간 고르기 시트 (iOS formSheet).
 * - 기본: 그 밤(다음 아침)의 나가는 시간 / presetId가 있으면 그 루틴의 평소 나가는 시간
 * - kind=wake: 그 밤의 일어날 시간을 직접 정한다 (준비 시간에 맞춘 자동 값과 같으면 자동으로 되돌림).
 *   쉬는 날이라 계산 결과가 없으면 바로 닫는다.
 * 휠을 돌려도 바로 바뀌지 않고, "이 시간으로 정하기"를 눌러야 저장된다. 아래로 내려 닫으면 취소.
 */
export default function DepartTimeSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { now, night, result } = useSleepResult();
  const { fine, presetId, kind } = useLocalSearchParams<{ fine?: string; presetId?: string; kind?: string }>();
  const wakeMode = kind === 'wake';
  const [oneMinute, setOneMinute] = useState(fine === '1');

  const preset = useAppStore((s) => (presetId ? s.presets.find((p) => p.id === presetId) : undefined));
  const activePreset = useActivePreset();
  const setNightDepart = useSetNightDepart();
  const setPresetDepartTime = useAppStore((s) => s.setPresetDepartTime);
  const setNightWake = useAppStore((s) => s.setNightWake);
  const use24h = useAppStore((s) => s.settings.use24h);
  const clock = (d: Date) => formatClock(d, { use24h });

  const [draft, setDraft] = useState(() => {
    if (wakeMode && result) return toHHmm(result.wakeAt);
    if (preset) return preset.defaultDepartTime;
    return night.kind === 'work' ? night.departTime : activePreset.defaultDepartTime;
  });
  const draftDate = hhmmToDate(draft);
  const wakeCheck = wakeMode && result ? wakeTimeToSave(now, result.departAt, result.autoWakeAt, draft) : null;
  const problem = wakeCheck && 'problem' in wakeCheck ? wakeCheck.problem : null;

  // 쉬는 날에는 일어날 시간이 없다
  const noWake = wakeMode && !result;
  useEffect(() => {
    if (noWake) router.back();
  }, [noWake]);

  const confirm = () => {
    if (wakeMode) {
      if (!wakeCheck || 'problem' in wakeCheck) return;
      setNightWake(wakeCheck.save);
    } else if (preset) setPresetDepartTime(preset.id, draft);
    else setNightDepart(draft);
    router.back();
  };

  if (noWake) return null;

  const title = wakeMode ? '몇 시에 일어날까요?' : preset
      ? '평소 몇 시에 나가요?'
      : night.date === toDateKey(now)
        ? '오늘 몇 시에 나가요?'
        : '내일 몇 시에 나가요?';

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
        {title}
      </AppText>
      {wakeMode && result ? (
        problem ? (
          <AppText variant="caption" tone="warn" testID="wake-problem" accessibilityLiveRegion="polite">
            {WAKE_PROBLEM_TEXT[problem]}
          </AppText>
        ) : (
          <AppText variant="caption" tone="muted" testID="wake-auto-hint">
            {clock(result.departAt)}에 나가려면 준비 시간에 맞춰 {clock(result.autoWakeAt)}에 일어나면 돼요
          </AppText>
        )
      ) : !preset && isTomorrow(draft, now) ? (
        <AppText variant="caption" tone="muted" testID="tomorrow-hint">
          오늘이 아니라 내일 {clock(draftDate)}이에요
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
      <Button testID="confirm-depart" label="이 시간으로 정하기" disabled={problem !== null} onPress={confirm} />
    </View>
  );
}
