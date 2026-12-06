import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { addDays, differenceInMinutes } from 'date-fns';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, useToast } from '@/components';
import { toDateKey } from '@/lib/night';
import { checkEntry } from '@/lib/sleepLog';
import { formatClock, formatDuration } from '@/lib/timeFormat';
import type { SleepLogSource } from '@/store/types';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/** 기록은 정확한 시각이 중요하다: 미리 채운 23:42 같은 값이 휠·대화상자에서 그대로 보이게 1분 간격 */
const LOG_MINUTE_STEP = 1;

const PROBLEM_TEXT = {
  order: '깬 시각이 잠든 시각보다 늦어야 해요',
  range: '1시간에서 16시간 사이로 정해 주세요',
};

function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** 고른 시:분에 날짜를 붙인다. 잠든 시각은 12:00 이후면 전날, 아니면 당일. 깬 시각은 당일 */
function attach(day: Date, picked: Date, slept: boolean): Date {
  const base = slept && picked.getHours() >= 12 ? addDays(day, -1) : day;
  return new Date(base.getFullYear(), base.getMonth(), base.getDate(), picked.getHours(), picked.getMinutes());
}

function parseIso(v: string | undefined): Date | null {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * 하루 고치기 시트 (formSheet): 그날 아침까지 잔 시간을 고르거나 적는다.
 * 값이 없으면 전날 23:00 → 그날 07:00에서 시작한다.
 * iOS는 줄을 눌러 고른 쪽의 휠을 시트 안에서 돌리고, Android는 시스템 시간 대화상자를 연다.
 */
export default function SleepLogEditSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const showToast = useToast();
  const params = useLocalSearchParams<{ date?: string; slept?: string; woke?: string; source?: string }>();
  const date = params.date ?? toDateKey(new Date());
  const source: SleepLogSource = params.source === 'manual' ? 'manual' : 'edited';
  const day = keyToDate(date);

  const use24h = useAppStore((s) => s.settings.use24h);
  const hasEntry = useAppStore((s) => s.sleepLogs.some((l) => l.date === date && !('skipped' in l)));
  const saveSleepLog = useAppStore((s) => s.saveSleepLog);
  const deleteSleepLog = useAppStore((s) => s.deleteSleepLog);

  const [slept, setSlept] = useState(
    () => parseIso(params.slept) ?? new Date(day.getFullYear(), day.getMonth(), day.getDate() - 1, 23, 0),
  );
  const [woke, setWoke] = useState(
    () => parseIso(params.woke) ?? new Date(day.getFullYear(), day.getMonth(), day.getDate(), 7, 0),
  );
  const [active, setActive] = useState<'slept' | 'woke'>('slept');

  const problem = checkEntry(date, slept, woke);
  const clock = (d: Date) => formatClock(d, { use24h });

  const pick = (which: 'slept' | 'woke', picked: Date) => {
    if (which === 'slept') setSlept(attach(day, picked, true));
    else setWoke(attach(day, picked, false));
  };

  const press = (which: 'slept' | 'woke') => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: which === 'slept' ? slept : woke,
        mode: 'time',
        display: 'spinner',
        is24Hour: use24h,
        minuteInterval: LOG_MINUTE_STEP,
        onValueChange: (_event, picked) => pick(which, picked),
      });
      return;
    }
    setActive(which);
  };

  const save = () => {
    if (problem) return;
    saveSleepLog(date, slept, woke, source);
    router.back();
    showToast('기록했어요');
  };

  const remove = () => {
    deleteSleepLog(date);
    router.back();
  };

  const row = (which: 'slept' | 'woke', label: string, value: Date, testID: string) => {
    const selected = Platform.OS !== 'android' && active === which;
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${clock(value)}`}
        accessibilityState={{ selected }}
        onPress={() => press(which)}
        style={({ pressed }) => ({
          minHeight: t.size.buttonHeight,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: t.space.md,
          borderRadius: t.radius.input,
          backgroundColor: selected ? t.color.surface2 : 'transparent',
          opacity: pressed ? t.opacity.pressed : 1,
        })}
      >
        <AppText variant="label" tone="muted">
          {label}
        </AppText>
        <AppText variant="title">{clock(value)}</AppText>
      </Pressable>
    );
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
        {`${day.getMonth() + 1}월 ${day.getDate()}일 아침까지 잔 시간`}
      </AppText>

      {row('slept', '잠든 시각', slept, 'log-edit-slept')}
      {row('woke', '깬 시각', woke, 'log-edit-woke')}

      {problem ? (
        <AppText variant="caption" tone="warn" testID="log-edit-problem" accessibilityLiveRegion="polite">
          {PROBLEM_TEXT[problem]}
        </AppText>
      ) : (
        <AppText variant="caption" tone="muted" testID="log-edit-summary">
          {`${formatDuration(differenceInMinutes(woke, slept))} 잤어요`}
        </AppText>
      )}

      {Platform.OS !== 'android' ? (
        <DateTimePicker
          testID="log-edit-picker"
          value={active === 'slept' ? slept : woke}
          mode="time"
          display="spinner"
          minuteInterval={LOG_MINUTE_STEP}
          locale={use24h ? 'en-GB' : 'ko-KR'}
          themeVariant={t.name}
          textColor={t.color.text}
          onValueChange={(_event, picked) => pick(active, picked)}
        />
      ) : null}

      <Button testID="log-edit-save" label="저장하기" disabled={problem !== null} onPress={save} />
      {hasEntry ? (
        <Button testID="log-edit-delete" variant="text" label="기록 지우기" destructive onPress={remove} />
      ) : null}
    </View>
  );
}
