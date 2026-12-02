import { router } from 'expo-router';
import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Icon } from '@/components';
import { stepValue } from '@/components/Stepper';
import { formatDuration } from '@/lib/timeFormat';
import { TARGET_SLEEP_MAX, TARGET_SLEEP_MIN, TARGET_SLEEP_STEP } from '@/store/defaults';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/** 목표 수면 시트 — 6~9시간, 30분 단위. "이 시간으로 정하기"를 눌러야 저장된다. */
export default function TargetSleepSheet() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const current = useAppStore((s) => s.settings.targetSleepMin);
  const setTarget = useAppStore((s) => s.setDefaultTargetSleep);
  const [draft, setDraft] = useState(current);

  const move = (dir: 1 | -1) => setDraft((v) => stepValue(v, dir, TARGET_SLEEP_STEP, TARGET_SLEEP_MIN, TARGET_SLEEP_MAX));
  const text = formatDuration(draft);

  return (
    <View
      collapsable={false}
      style={{
        backgroundColor: t.color.surface,
        paddingHorizontal: t.space.xl,
        paddingTop: t.space.xl,
        paddingBottom: Math.max(insets.bottom, t.space.lg),
        gap: t.space.lg,
      }}
    >
      <View style={{ gap: t.space.xs }}>
        <AppText variant="title" accessibilityRole="header">
          목표 수면
        </AppText>
        <AppText variant="caption" tone="muted">
          6시간부터 9시간까지 30분 단위로 고를 수 있어요
        </AppText>
      </View>

      <View
        testID="target-adjust"
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="목표 수면"
        accessibilityValue={{ text }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => move(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
        style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}
      >
        <BigStep icon={Minus} enabled={draft > TARGET_SLEEP_MIN} onPress={() => move(-1)} testID="target-dec" />
        <AppText variant="title" align="center" style={{ flex: 1 }}>
          {text}
        </AppText>
        <BigStep icon={Plus} enabled={draft < TARGET_SLEEP_MAX} onPress={() => move(1)} testID="target-inc" />
      </View>

      <Button
        testID="confirm-target"
        label="이 시간으로 정하기"
        onPress={() => {
          setTarget(draft);
          router.back();
        }}
      />
    </View>
  );
}

function BigStep({
  icon,
  enabled,
  onPress,
  testID,
}: {
  icon: LucideIcon;
  enabled: boolean;
  onPress: () => void;
  testID: string;
}) {
  const t = useTheme();
  return (
    <Pressable
      testID={testID}
      disabled={!enabled}
      onPress={onPress}
      style={({ pressed }) => ({
        width: t.size.buttonHeight,
        height: t.size.buttonHeight,
        borderRadius: t.radius.pill,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: t.color.surface2,
        opacity: !enabled ? t.opacity.disabled : pressed ? t.opacity.pressed : 1,
      })}
    >
      <Icon icon={icon} tone="text" />
    </Pressable>
  );
}
