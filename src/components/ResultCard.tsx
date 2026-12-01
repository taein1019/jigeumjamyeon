import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText, type Tone } from './AppText';
import { Card } from './Card';
import { RollingText } from './RollingText';

export interface ResultCardProps {
  /** "지금 자면", "일어날 시간", "7시간 30분 자려면" */
  label: string;
  /** "9시간 40분", "오전 7:55" — 바뀌면 롤링 애니메이션 */
  value: string;
  /** hero: 화면의 주인공 숫자 / number: 보조 숫자 */
  size?: 'hero' | 'number';
  tone?: Tone;
  /** 숫자 아래 설명. "잘 수 있어요", "준비 1시간 5분" */
  caption?: string;
  captionTone?: Tone;
  /** 숫자 옆 짧은 설명. "까지 누워야 해요" */
  suffix?: string;
  /** 라벨 줄 오른쪽 (예: 목표 수면 −/+) */
  accessory?: ReactNode;
  /** 카드 전체를 한 번에 읽는 문장. 예: "지금 자면 9시간 40분 잘 수 있어요" */
  accessibilityLabel: string;
  density?: 'regular' | 'compact';
  testID?: string;
}

export function ResultCard({
  label,
  value,
  size = 'number',
  tone = 'text',
  caption,
  captionTone = 'muted',
  suffix,
  accessory,
  accessibilityLabel,
  density = 'regular',
  testID,
}: ResultCardProps) {
  const t = useTheme();
  // 카드 내용은 한 문장으로 읽힌다. 조절 버튼(accessory)이 있으면 버튼에 따로 초점이 가도록
  // 카드 전체 대신 라벨 영역이 그 문장을 맡는다.
  const wholeCard = !accessory;
  return (
    <Card
      density={density}
      testID={testID}
      accessible={wholeCard}
      accessibilityLabel={wholeCard ? accessibilityLabel : undefined}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.space.sm }}>
        <View
          accessible={!wholeCard}
          accessibilityLabel={wholeCard ? undefined : accessibilityLabel}
          style={{ flexShrink: 1 }}
        >
          <AppText variant="label" tone="muted">
            {label}
          </AppText>
        </View>
        {accessory}
      </View>
      <View
        accessible={false}
        importantForAccessibility="no-hide-descendants"
        style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: t.space.xs }}
      >
        <RollingText value={value} variant={size} tone={tone} testID={testID && `${testID}-value`} />
        {suffix ? (
          <AppText variant="body" tone="muted">
            {suffix}
          </AppText>
        ) : null}
      </View>
      {caption ? (
        <View accessible={false} importantForAccessibility="no-hide-descendants">
          <AppText variant="body" tone={captionTone} style={{ marginTop: t.space.xs }}>
            {caption}
          </AppText>
        </View>
      ) : null}
    </Card>
  );
}
