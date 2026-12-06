import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText, type Tone } from './AppText';
import { Icon } from './Icon';

export interface ListRowProps {
  label: string;
  /** 오른쪽 값 ("오전 7:55", "15분") */
  value?: string;
  valueTone?: Tone;
  /** 값 대신 오른쪽에 둘 조절 (스위치·스테퍼) */
  control?: ReactNode;
  /** 있으면 줄 전체가 버튼이 되고 › 가 붙는다 (값이 없어도) */
  onPress?: () => void;
  /** 스크린리더 문장. 기본은 "라벨, 값" */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** 아래 구분선 */
  divider?: boolean;
  compact?: boolean;
  testID?: string;
}

/** 큰 글씨(1.3배 이상)에서는 라벨 위, 값 아래로 쌓는다 */
const STACK_FROM_FONT_SCALE = 1.3;

/**
 * 목록 한 줄: 라벨(줄어듦) | 값(고정) ›
 * 라벨이 길어도 값은 밀리지 않고, 라벨은 단어 단위로 줄바꿈된다.
 */
export function ListRow({
  label,
  value,
  valueTone = 'text',
  control,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  divider,
  compact,
  testID,
}: ListRowProps) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= STACK_FROM_FONT_SCALE && !control;

  const content = (
    <View
      style={{
        flexDirection: stacked ? 'column' : 'row',
        alignItems: stacked ? 'flex-start' : 'center',
        gap: stacked ? t.space.xs : t.space.md,
        flex: 1,
      }}
    >
      <AppText variant="label" tone="muted" style={{ flex: stacked ? undefined : 1, flexShrink: 1 }}>
        {label}
      </AppText>
      {value !== undefined ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.xs, flexShrink: 0 }}>
          <AppText variant="body" tone={valueTone}>
            {value}
          </AppText>
          {onPress ? <Icon icon={ChevronRight} size="small" /> : null}
        </View>
      ) : null}
    </View>
  );

  const rowStyle = {
    minHeight: compact ? t.size.rowHeightCompact : t.size.rowHeight,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: t.space.md,
    paddingVertical: stacked ? t.space.sm : 0,
    borderBottomWidth: divider ? t.stroke.hairline : 0,
    borderBottomColor: t.color.line,
  };

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? (value ? `${label}, ${value}` : label)}
        accessibilityHint={accessibilityHint}
        onPress={onPress}
        style={({ pressed }) => [rowStyle, { opacity: pressed ? t.opacity.pressed : 1 }]}
      >
        {content}
        {/* 값이 없으면 › 는 줄 끝에 (큰 글씨로 쌓여도 오른쪽에 남는다) */}
        {value === undefined ? <Icon icon={ChevronRight} size="small" /> : null}
      </Pressable>
    );
  }

  return (
    <View
      testID={testID}
      accessible={!control}
      accessibilityLabel={control ? undefined : (accessibilityLabel ?? (value ? `${label}, ${value}` : label))}
      style={rowStyle}
    >
      {content}
      {control}
    </View>
  );
}
