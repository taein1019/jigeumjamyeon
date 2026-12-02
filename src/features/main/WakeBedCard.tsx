import { View } from 'react-native';

import { AppText, Card, RollingText, Stepper } from '@/components';
import type { ResultVM } from '@/lib/mainViewModel';
import { formatDurationShort } from '@/lib/timeFormat';
import { TARGET_SLEEP_MAX, TARGET_SLEEP_MIN, TARGET_SLEEP_STEP } from '@/store/defaults';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  wake: ResultVM['wake'];
  bed: ResultVM['bed'];
  targetSleepMin: number;
  onChangeTarget: (minutes: number) => void;
  density: 'regular' | 'compact';
}

/**
 * 일어날 시간 · 목표 수면 기준 자야 할 시각을 한 카드에 나란히.
 * 작은 화면(iPhone SE)에서도 결과 3개와 주 버튼이 스크롤 없이 보이도록 두 칸으로 배치한다.
 */
export function WakeBedCard({ wake, bed, targetSleepMin, onChangeTarget, density }: Props) {
  const t = useTheme();
  return (
    <Card density={density}>
      <View style={{ flexDirection: 'row', gap: t.space.lg }}>
        <Column label="일어날 시간" value={wake.value} caption={wake.caption} a11y={wake.a11y} testID="wake" />
        <View style={{ width: t.stroke.hairline, backgroundColor: t.color.line }} />
        <Column label={bed.label} value={bed.value} caption={bed.suffix} a11y={bed.a11y} testID="bed" />
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: t.space.sm,
          marginTop: t.space.md,
          paddingTop: t.space.md,
          borderTopWidth: t.stroke.hairline,
          borderTopColor: t.color.line,
        }}
      >
        {/* 남은/지난 시간은 위 칸의 읽기 문장에 이미 들어 있어 스크린리더에서는 숨긴다 */}
        <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ flexShrink: 1 }}>
          <AppText variant="label" tone={bed.captionTone}>
            {bed.caption}
          </AppText>
        </View>
        <Stepper
          testID="target"
          label="목표 수면 시간"
          value={targetSleepMin}
          onChange={onChangeTarget}
          step={TARGET_SLEEP_STEP}
          min={TARGET_SLEEP_MIN}
          max={TARGET_SLEEP_MAX}
          format={formatDurationShort}
          compact
        />
      </View>
    </Card>
  );
}

function Column({
  label,
  value,
  caption,
  a11y,
  testID,
}: {
  label: string;
  value: string;
  caption: string;
  a11y: string;
  testID: string;
}) {
  return (
    <View accessible accessibilityLabel={a11y} testID={testID} style={{ flex: 1 }}>
      <AppText variant="label" tone="muted" numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </AppText>
      <RollingText value={value} variant="number" fit testID={`${testID}-value`} />
      <AppText variant="caption" tone="muted" numberOfLines={1}>
        {caption}
      </AppText>
    </View>
  );
}
