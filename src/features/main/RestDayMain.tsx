import { parse } from 'date-fns';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, ContentColumn, useToast } from '@/components';
import { canCancelAlarm, cancelWakeAlarm } from '@/features/alarm/wakeAlarm';
import { MorningCard } from '@/features/sleepLog/MorningCard';
import { WeekRow } from '@/features/sleepLog/WeekRow';
import { restAlarmLog } from '@/lib/alarmState';
import { dayPlan, type NightPlan } from '@/lib/night';
import { formatClock } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

import { DinoButton } from './DinoButton';
import { MainHeader, NoteRow, ReminderCard, useCompact } from './MainParts';

interface Props {
  night: Extract<NightPlan, { kind: 'rest' }>;
  /** 쉬는 날이 오늘(정오 전 새벽)인가 */
  today: boolean;
  now: Date;
  openSleep: () => void;
}

/**
 * 쉬는 날: 계산 없이 공룡(평온)과 "푹 자요" 한 문장, 잠자리 알림 스위치, 나가는 날로 바꾸기. 공룡을 누르면 잠들기 모드.
 * 쉬는 날로 바꾸기 전에 맞춰 둔 알람이 아침에 남아 있으면 알려 준다.
 */
export function RestDayMain({ night, today, now, openSleep }: Props) {
  const t = useTheme();
  const { compact, gap } = useCompact();
  const showToast = useToast();
  const presets = useAppStore((s) => s.presets);
  const logs = useAppStore((s) => s.alarmLogs);
  const use24h = useAppStore((s) => s.settings.use24h);
  const weekSchedule = useAppStore((s) => s.settings.weekSchedule);
  const setNightWork = useAppStore((s) => s.setNightWork);
  const clearNightOverride = useAppStore((s) => s.clearNightOverride);
  const cancelAlarmLog = useAppStore((s) => s.cancelAlarmLog);

  const title = today ? '오늘은 쉬는 날이에요' : '내일은 쉬는 날이에요';
  const sub = '알람 없이 푹 자요';
  const workLabel = today ? '오늘은 나가요' : '내일은 나가요';

  const leftover = restAlarmLog(logs, now, night.date);
  const leftoverTime = leftover ? formatClock(new Date(leftover.wakeAt), { use24h }) : '';
  const canCancel = leftover ? canCancelAlarm(leftover.method) : false;

  // 예외를 빼면 나가는 날일 때만 "원래대로"가 뜻이 있다 (요일표를 바꿔 이미 쉬는 날이면 그냥 나가는 날로 바꾸기)
  const scheduledWork =
    night.source === 'override' &&
    dayPlan(parse(night.date, 'yyyy-MM-dd', now), { presets, weekSchedule }).kind === 'work';

  const goWork = () => {
    if (presets.length === 1) setNightWork(presets[0].id);
    else router.push('/night-routine');
  };

  // useWakeAlarm.cancel과 같은 순서: 실제로 끈 뒤에 기록을 지운다
  const cancelLeftover = async () => {
    if (!leftover || !(await cancelWakeAlarm(leftover))) return;
    cancelAlarmLog(leftover.id);
    showToast('알람을 껐어요');
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.color.bg }}>
      <MainHeader />

      <ScrollView contentContainerStyle={{ paddingHorizontal: t.space.lg, paddingBottom: t.space.lg }}>
        <ContentColumn>
          <View testID="rest-day" style={{ gap }}>
            <MorningCard />

            <DinoButton mood="awake" height={compact ? t.size.dinoCompact : t.size.dino} onPress={openSleep} />

            {/* 하나로 묶어 한 문장으로 읽힌다 */}
            <View
              accessible
              accessibilityLabel={`${title}. ${sub}`}
              style={{ paddingVertical: compact ? t.space.xs : t.space.lg, gap: t.space.xs }}
            >
              <AppText variant="title" align="center">
                {title}
              </AppText>
              <AppText variant="label" tone="muted" align="center">
                {sub}
              </AppText>
            </View>

            {leftover ? (
              <NoteRow
                testID="rest-alarm"
                tone="warn"
                text={
                  canCancel
                    ? `맞춰 둔 ${leftoverTime} 알람이 있어요`
                    : `시계 앱에 ${leftoverTime} 알람이 남아 있어요. 쉬는 날이면 시계 앱에서 꺼 주세요.`
                }
                action={canCancel ? <Button variant="text" label="알람 끄기" onPress={cancelLeftover} /> : undefined}
              />
            ) : null}

            <WeekRow compact={compact} />
            <ReminderCard compact={compact} />
          </View>
        </ContentColumn>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={{ backgroundColor: t.color.bg }}>
        <ContentColumn>
          <View style={{ paddingHorizontal: t.space.lg, paddingTop: t.space.sm, paddingBottom: t.space.lg, gap: t.space.xs }}>
            {scheduledWork ? (
              <Button testID="night-undo" variant="secondary" label="원래대로 나가요" onPress={clearNightOverride} />
            ) : (
              <Button testID="night-work" variant="secondary" label={workLabel} onPress={goWork} />
            )}
          </View>
        </ContentColumn>
      </SafeAreaView>
    </SafeAreaView>
  );
}
