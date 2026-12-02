import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, BackButton, Button, ContentColumn, HeaderBar, ListRow, Toggle } from '@/components';
import { valueLabel, type ChoiceField } from '@/features/settings/options';
import { formatDuration } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/** 설정 — 라벨 | 값 › 한 줄씩. 값을 누르면 고르기 시트가 열린다. */
export default function SettingsScreen() {
  const t = useTheme();
  const s = useAppStore((st) => st.settings);
  const store = useAppStore.getState;
  const choose = (field: ChoiceField) => router.push({ pathname: '/choose', params: { field } });
  const value = (field: ChoiceField) => valueLabel(field, s, Platform.OS);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.color.bg }}>
      <ContentColumn>
        <HeaderBar
          left={<BackButton onPress={() => router.back()} />}
          title={
            <AppText variant="title" accessibilityRole="header">
              설정
            </AppText>
          }
        />
      </ContentColumn>

      <ScrollView contentContainerStyle={{ padding: t.space.lg }}>
        <ContentColumn>
          <View style={{ gap: t.space.xl }}>
            <Group title="수면">
              <ListRow
                testID="row-target"
                label="목표 수면"
                value={formatDuration(s.targetSleepMin)}
                onPress={() => router.push('/target-sleep')}
                divider
              />
              <ListRow
                testID="row-fallAsleep"
                label="잠들기까지 걸리는 시간"
                value={value('fallAsleep')}
                onPress={() => choose('fallAsleep')}
                divider
              />
              <ListRow
                label="수면 주기에 맞춰 추천"
                control={
                  <Toggle
                    value={s.cycleMode}
                    onValueChange={(v) => store().setCycleMode(v)}
                    accessibilityLabel="수면 주기에 맞춰 추천"
                  />
                }
              />
            </Group>

            <Group title="알림">
              <ListRow
                testID="row-reminder"
                label="잠자리 알림 시간"
                value={value('reminder')}
                onPress={() => choose('reminder')}
                divider
              />
              <ListRow
                testID="row-alarmMethod"
                label="기상 알람 방식"
                value={value('alarmMethod')}
                onPress={() => choose('alarmMethod')}
              />
            </Group>

            <Group title="화면">
              <ListRow
                label="24시간제로 보기"
                divider
                control={
                  <Toggle value={s.use24h} onValueChange={(v) => store().setUse24h(v)} accessibilityLabel="24시간제로 보기" />
                }
              />
              <ListRow testID="row-theme" label="테마" value={value('theme')} onPress={() => choose('theme')} />
            </Group>

            <View style={{ gap: t.space.md }}>
              {__DEV__ ? (
                <Button
                  variant="secondary"
                  label="개발자 도구 (알람 테스트)"
                  onPress={() => router.push('/dev/components')}
                />
              ) : null}
              <Button
                variant="secondary"
                label="처음 안내 다시 보기"
                onPress={() => {
                  store().resetOnboarding();
                  router.replace('/onboarding');
                }}
              />
              <AppText variant="caption" tone="muted" align="center">
                모든 기록은 이 기기에만 저장돼요. 앱을 지우면 함께 지워져요.
              </AppText>
            </View>
          </View>
        </ContentColumn>
      </ScrollView>
    </SafeAreaView>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.sm }}>
      <AppText variant="caption" tone="muted" accessibilityRole="header" style={{ paddingHorizontal: t.space.xs }}>
        {title}
      </AppText>
      <View style={{ backgroundColor: t.color.surface, borderRadius: t.radius.card, paddingHorizontal: t.space.lg }}>
        {children}
      </View>
    </View>
  );
}
