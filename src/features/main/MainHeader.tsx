import { router } from 'expo-router';
import { ChevronDown, Settings } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText, Chip, IconButton } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';

/** 로고 텍스트 + 현재 루틴 칩 + 설정 */
export function MainHeader({ presetName }: { presetName: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm }}>
      <AppText variant="label" tone="muted" accessibilityRole="header" style={{ flex: 1 }}>
        지금 자면
      </AppText>
      <Chip
        label={presetName}
        trailingIcon={ChevronDown}
        accessibilityLabel={`준비 루틴, ${presetName}`}
        accessibilityHint="눌러서 다른 루틴으로 바꿔요"
        onPress={() => router.push('/presets')}
      />
      <IconButton icon={Settings} label="설정" onPress={() => router.push('/settings')} />
    </View>
  );
}
