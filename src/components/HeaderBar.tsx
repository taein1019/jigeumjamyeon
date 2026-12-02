import type { ReactNode } from 'react';
import { ChevronLeft } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { Icon } from './Icon';

/** "‹ 뒤로" — 아이콘만 있는 버튼 대신 글자 라벨을 붙인다 */
export function BackButton({ onPress, label = '뒤로' }: { onPress: () => void; label?: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={t.space.xs}
      style={({ pressed }) => ({
        minHeight: t.size.minTouch,
        minWidth: t.size.minTouch,
        flexDirection: 'row',
        alignItems: 'center',
        opacity: pressed ? t.opacity.pressed : 1,
      })}
    >
      <Icon icon={ChevronLeft} tone="accent" size="small" />
      <AppText variant="label" tone="accent">
        {label}
      </AppText>
    </Pressable>
  );
}

/** 화면 위쪽 줄: 왼쪽(뒤로) · 가운데 제목 · 오른쪽 */
export function HeaderBar({ left, title, right }: { left?: ReactNode; title?: ReactNode; right?: ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={{
        minHeight: t.size.minTouch,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: t.space.sm,
        gap: t.space.sm,
      }}
    >
      <View style={{ flex: 1, alignItems: 'flex-start' }}>{left}</View>
      <View style={{ flexShrink: 1, alignItems: 'center' }}>{title}</View>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

/** 큰 화면에서 콘텐츠가 늘어지지 않게 최대 폭 480으로 가운데 정렬 */
export function ContentColumn({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <View style={{ width: '100%', maxWidth: t.size.contentMaxWidth, alignSelf: 'center' }}>{children}</View>;
}
