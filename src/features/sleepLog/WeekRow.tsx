import { router } from 'expo-router';
import { View } from 'react-native';

import { ListRow } from '@/components';
import { useNow } from '@/hooks/useNow';
import { weekStartKey, weekSummary } from '@/lib/sleepLog';
import { formatDuration } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';

import { useCardStyle } from '../main/MainParts';

/** 메인 화면의 이번 주 수면 기록 줄 — 누르면 주간 시트 */
export function WeekRow({ compact = false }: { compact?: boolean }) {
  const card = useCardStyle();
  const now = useNow();
  const logs = useAppStore((s) => s.sleepLogs);
  const target = useAppStore((s) => s.settings.targetSleepMin);
  const { avgMin } = weekSummary(logs, weekStartKey(now), target, now);

  return (
    <View style={card}>
      <ListRow
        testID="week-row"
        compact={compact}
        label={avgMin === null ? '이번 주 수면 기록' : '이번 주 평균'}
        value={avgMin === null ? undefined : formatDuration(avgMin)}
        onPress={() => router.push('/sleep-log')}
      />
    </View>
  );
}
