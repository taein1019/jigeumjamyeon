import { differenceInMinutes } from 'date-fns';
import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText, Button, useToast } from '@/components';
import { useNow } from '@/hooks/useNow';
import { morningCard } from '@/lib/sleepLog';
import { formatClock, formatDuration } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

import { useCardStyle } from '../main/MainParts';

/**
 * 아침 확인 카드: 04:00~12:00, 오늘 기록(건너뛰기 포함)이 없을 때만.
 * 후보가 둘 다 있으면 "맞아요 / 고치기 / 건너뛰기", 모자라면 "적기 / 건너뛰기".
 */
export function MorningCard() {
  const t = useTheme();
  const card = useCardStyle();
  const now = useNow();
  const showToast = useToast();
  const logs = useAppStore((s) => s.sleepLogs);
  const opens = useAppStore((s) => s.sleepModeOpens);
  const alarmLogs = useAppStore((s) => s.alarmLogs);
  const use24h = useAppStore((s) => s.settings.use24h);
  const saveSleepLog = useAppStore((s) => s.saveSleepLog);
  const skipSleepLog = useAppStore((s) => s.skipSleepLog);

  const c = morningCard(now, logs, opens, alarmLogs);
  if (!c) return null;

  const skip = <Button testID="morning-skip" variant="text" label="건너뛰기" onPress={() => skipSleepLog(c.dateKey)} />;

  if (c.kind === 'ask') {
    const params: Record<string, string> = { date: c.dateKey, source: 'manual' };
    if (c.sleptAt) params.slept = c.sleptAt.toISOString();
    if (c.wokeAt) params.woke = c.wokeAt.toISOString();
    return (
      <View testID="morning-card" style={[card, { paddingVertical: t.space.md, gap: t.space.sm }]}>
        <AppText variant="title">어젯밤 몇 시에 자고 일어났어요?</AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
          <Button
            testID="morning-edit"
            variant="secondary"
            label="적기"
            style={{ flex: 1 }}
            onPress={() => router.push({ pathname: '/sleep-log-edit', params })}
          />
          {skip}
        </View>
      </View>
    );
  }

  const range = `${formatClock(c.sleptAt, { use24h })} → ${formatClock(c.wokeAt, { use24h })}`;
  const dur = `${formatDuration(differenceInMinutes(c.wokeAt, c.sleptAt))} 잤어요`;
  return (
    <View testID="morning-card" style={[card, { paddingVertical: t.space.md, gap: t.space.sm }]}>
      <View accessible accessibilityLabel={`어젯밤, ${range}, ${dur}`} style={{ gap: t.space.xs }}>
        <AppText variant="label" tone="muted">
          어젯밤
        </AppText>
        <AppText variant="title">{range}</AppText>
        <AppText variant="label" tone="muted">
          {dur}
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
        <Button
          testID="morning-confirm"
          label="맞아요"
          style={{ flex: 1 }}
          onPress={() => {
            saveSleepLog(c.dateKey, c.sleptAt, c.wokeAt, 'confirmed');
            showToast('기록했어요');
          }}
        />
        <Button
          testID="morning-edit"
          variant="secondary"
          label="고치기"
          style={{ flex: 1 }}
          onPress={() =>
            router.push({
              pathname: '/sleep-log-edit',
              params: {
                date: c.dateKey,
                slept: c.sleptAt.toISOString(),
                woke: c.wokeAt.toISOString(),
                source: 'edited',
              },
            })
          }
        />
        {skip}
      </View>
    </View>
  );
}
