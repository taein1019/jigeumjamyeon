import { Clock } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { Icon } from './Icon';

export interface TimeCardProps {
  /** "내일 몇 시에 나가요?" */
  question: string;
  /** "오전 9:00" */
  time: string;
  /** "내일 출발" / "오늘 출발" */
  sub: string;
  onPress: () => void;
  /** 길게 누르면 1분 단위 피커 */
  onLongPress?: () => void;
  /** 예: "나가는 시간, 내일 오전 9시" */
  accessibilityLabel: string;
  density?: 'regular' | 'compact';
  testID?: string;
}

/** 나가는 시간 입력 카드. 누르면 타임피커를 연다. */
export function TimeCard({
  question,
  time,
  sub,
  onPress,
  onLongPress,
  accessibilityLabel,
  density = 'regular',
  testID,
}: TimeCardProps) {
  const t = useTheme();
  const compact = density === 'compact';
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="눌러서 나가는 시간을 바꿔요"
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({
        backgroundColor: t.color.surface,
        borderRadius: t.radius.card,
        padding: compact ? t.space.lg : t.space.xl,
        opacity: pressed ? t.opacity.pressed : 1,
      })}
    >
      <AppText variant="label" tone="muted">
        {question}
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: t.space.xs }}>
        <AppText variant={compact ? 'number' : 'timeInput'}>{time}</AppText>
        <Icon icon={Clock} tone="muted" />
      </View>
      <AppText variant="caption" tone="muted" style={{ marginTop: t.space.xs }}>
        {sub}
      </AppText>
    </Pressable>
  );
}
