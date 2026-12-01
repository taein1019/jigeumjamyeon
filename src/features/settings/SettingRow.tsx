import type { ReactNode } from 'react';
import { View } from 'react-native';

import { AppText } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  label: string;
  hint?: string;
  /** 오른쪽 조절 (스테퍼·토글) */
  control?: ReactNode;
  /** 아래 줄 전체 폭 조절 (세그먼트) */
  below?: ReactNode;
}

/** 설정 한 줄: 라벨 + 설명 + 조절 */
export function SettingRow({ label, hint, control, below }: Props) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.sm, paddingVertical: t.space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
        <View style={{ flex: 1 }}>
          <AppText variant="bodyStrong">{label}</AppText>
          {hint ? (
            <AppText variant="caption" tone="muted">
              {hint}
            </AppText>
          ) : null}
        </View>
        {control}
      </View>
      {below}
    </View>
  );
}

/** 설정 묶음 제목 */
export function SettingSection({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.sm }}>
      <AppText variant="label" tone="muted" accessibilityRole="header" style={{ paddingHorizontal: t.space.xs }}>
        {title}
      </AppText>
      <View
        style={{
          backgroundColor: t.color.surface,
          borderRadius: t.radius.card,
          paddingHorizontal: t.space.lg,
          paddingVertical: t.space.sm,
        }}
      >
        {children}
      </View>
    </View>
  );
}
