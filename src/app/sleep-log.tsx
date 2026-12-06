import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, ContentColumn } from '@/components';
import { useNow } from '@/hooks/useNow';
import {
  addWeeks,
  goalText,
  SLEEP_LOG_KEEP_DAYS,
  weekStartKey,
  weekSummary,
  weekTitle,
  type WeekDay,
} from '@/lib/sleepLog';
import { getSleepTone, toneColor } from '@/lib/sleepTone';
import { formatDuration } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

const WEEKDAY_SHORT = ['일', '월', '화', '수', '목', '금', '토'];
const WEEKDAY_FULL = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
/** 이번 주에서 이 주 수만큼 앞(8주 전)까지만 볼 수 있다 */
const MAX_WEEKS_BACK = Math.floor(SLEEP_LOG_KEEP_DAYS / 7);
/** 막대 기준 길이: 목표보다 이만큼 더 긴 자리를 남긴다 */
const BAR_HEADROOM_MIN = 120;

/**
 * 주간 기록 시트 — 월~일 막대, 평균과 목표 비교, 지난주/다음 주 이동.
 * 줄을 누르면 그날을 고치는 시트가 열린다(미래는 제외).
 */
export default function SleepLogSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const logs = useAppStore((s) => s.sleepLogs);
  const target = useAppStore((s) => s.settings.targetSleepMin);

  const thisWeek = weekStartKey(now);
  const oldest = addWeeks(thisWeek, -MAX_WEEKS_BACK);
  const [weekStart, setWeekStart] = useState(thisWeek);
  const summary = weekSummary(logs, weekStart, target, now);
  const scale = Math.max(target + BAR_HEADROOM_MIN, ...summary.days.map((d) => d.minutes ?? 0));

  const openDay = (day: WeekDay) => {
    const entry = logs.find((l) => l.date === day.dateKey);
    if (entry && !('skipped' in entry)) {
      router.push({
        pathname: '/sleep-log-edit',
        params: { date: day.dateKey, slept: entry.sleptAt, woke: entry.wokeAt, source: 'edited' },
      });
    } else {
      router.push({ pathname: '/sleep-log-edit', params: { date: day.dateKey, source: 'manual' } });
    }
  };

  return (
    // 시트 안에는 내용 뷰가 하나만 있어야 레이아웃이 맞다 (평탄화되지 않게 collapsable=false)
    <View collapsable={false} style={{ flex: 1, backgroundColor: t.color.surface }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: t.space.lg,
          paddingTop: t.space.xl,
          paddingBottom: Math.max(insets.bottom, t.space.lg),
        }}
      >
        <ContentColumn>
          <View style={{ gap: t.space.xs, marginBottom: t.space.md }}>
            <AppText variant="title" accessibilityRole="header">
              {weekTitle(weekStart, now)}
            </AppText>
            <AppText variant="label" tone="muted">
              {goalText(summary)}
            </AppText>
          </View>

          {summary.days.map((day, i) => {
            const min = day.minutes;
            const color = min === null ? null : t.color[toneColor(getSleepTone(min, target, false))];
            const name = WEEKDAY_FULL[day.weekday];
            return (
              <Pressable
                key={day.dateKey}
                testID={`week-day-${i}`}
                accessibilityRole="button"
                accessibilityLabel={min === null ? `${name}, 기록 없음` : `${name}, ${formatDuration(min)} 잤어요`}
                accessibilityState={{ disabled: day.future }}
                disabled={day.future}
                onPress={() => openDay(day)}
                style={({ pressed }) => ({
                  minHeight: t.size.minTouch,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: t.space.md,
                  opacity: day.future ? 0.4 : pressed ? t.opacity.pressed : 1,
                })}
              >
                <AppText variant="label" tone="muted" style={{ width: t.size.icon }}>
                  {WEEKDAY_SHORT[day.weekday]}
                </AppText>
                <View style={{ flex: 1, height: t.space.md, justifyContent: 'center' }}>
                  {color && min !== null ? (
                    <View
                      style={{
                        width: `${Math.min(100, (min / scale) * 100)}%`,
                        height: t.space.md,
                        borderRadius: t.space.sm,
                        backgroundColor: color,
                      }}
                    />
                  ) : null}
                  <View
                    pointerEvents="none"
                    style={{
                      position: 'absolute',
                      top: -t.space.xs,
                      bottom: -t.space.xs,
                      left: `${(target / scale) * 100}%`,
                      borderLeftWidth: t.stroke.hairline,
                      borderStyle: 'dashed',
                      borderColor: t.color.muted,
                    }}
                  />
                </View>
                <AppText variant="label" tone={min === null ? 'muted' : 'text'} style={{ minWidth: t.size.stepperValue, textAlign: 'right' }}>
                  {min === null ? '기록 없음' : formatDuration(min)}
                </AppText>
              </Pressable>
            );
          })}

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: t.space.md }}>
            <Button
              testID="week-prev"
              variant="text"
              label="‹ 지난주"
              disabled={weekStart <= oldest}
              onPress={() => setWeekStart(addWeeks(weekStart, -1))}
            />
            <Button
              testID="week-next"
              variant="text"
              label="다음 주 ›"
              disabled={weekStart >= thisWeek}
              onPress={() => setWeekStart(addWeeks(weekStart, 1))}
            />
          </View>
        </ContentColumn>
      </ScrollView>
    </View>
  );
}
