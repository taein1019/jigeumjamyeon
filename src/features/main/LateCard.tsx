import { router } from 'expo-router';
import { ListChecks, TriangleAlert } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText, Button, Card, Icon } from '@/components';
import { useTheme } from '@/theme/ThemeProvider';

/** 일어날 시각이 이미 지났을 때 결과 대신 보여주는 경고 카드 */
export function LateCard({ message }: { message: string }) {
  const t = useTheme();
  return (
    <Card style={{ gap: t.space.lg }}>
      <View accessible accessibilityRole="alert" accessibilityLabel={message} style={{ gap: t.space.sm }}>
        <Icon icon={TriangleAlert} tone="danger" />
        <AppText variant="title" tone="danger">
          {message}
        </AppText>
        <AppText tone="muted">준비 항목을 줄이거나 출발 시간을 바꿔보세요.</AppText>
      </View>
      <Button
        variant="secondary"
        icon={ListChecks}
        label="준비 항목 줄여보기"
        onPress={() => router.push('/routine')}
      />
    </Card>
  );
}
