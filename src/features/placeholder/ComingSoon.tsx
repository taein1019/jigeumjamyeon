import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, IconButton } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';

/** 아직 만들지 않은 화면의 자리 표시 (단계별로 교체) */
export function ComingSoon({ title, step }: { title: string; step: number }) {
  const t = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.color.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: t.space.sm }}>
        <IconButton icon={ChevronLeft} label="뒤로" onPress={() => router.back()} />
        <AppText variant="title" accessibilityRole="header">
          {title}
        </AppText>
      </View>
      <View style={{ padding: t.space.xl }}>
        <AppText tone="muted">{step}단계에서 만들어요.</AppText>
      </View>
    </SafeAreaView>
  );
}
