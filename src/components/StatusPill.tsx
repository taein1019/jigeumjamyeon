import { Clock, Moon, TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import type { SleepTone } from '@/lib/sleepTone';
import { toneColor } from '@/lib/sleepTone';
import { useTheme } from '@/theme/ThemeProvider';

import { AppText } from './AppText';
import { Icon } from './Icon';

const ICON: Record<SleepTone, LucideIcon> = {
  good: Moon,
  warn: Clock,
  danger: TriangleAlert,
  late: TriangleAlert,
};

const SOFT = { good: 'goodSoft', warn: 'warnSoft', danger: 'dangerSoft' } as const;

/** 상태 알약 — 아이콘 + 문구 + 연한 배경. 색만으로 상태를 전달하지 않도록 문구가 항상 함께 있다. */
export function StatusPill({ tone, text, testID }: { tone: SleepTone; text: string; testID?: string }) {
  const t = useTheme();
  const c = toneColor(tone);
  return (
    <View
      testID={testID}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: t.space.xs,
        paddingHorizontal: t.space.md,
        paddingVertical: t.space.xs,
        borderRadius: t.radius.pill,
        backgroundColor: t.color[SOFT[c]],
      }}
    >
      <Icon icon={ICON[tone]} tone={c} size="small" />
      <AppText variant="caption" tone={c} style={{ flexShrink: 1 }}>
        {text}
      </AppText>
    </View>
  );
}
