import { Redirect, router } from 'expo-router';
import { Check, Moon, Sun } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  BackButton,
  Button,
  ContentColumn,
  HeaderBar,
  IconButton,
  ListRow,
  StatusPill,
  Stepper,
  Toggle,
} from '@/components';
import { setWakeAlarm } from '@/features/alarm/wakeAlarm';
import { formatClock } from '@/lib/timeFormat';
import type { AlarmMethod } from '@/store/types';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import type { ThemeName } from '@/theme/tokens';
import type { TextVariant } from '@/theme/typography';

/**
 * 개발용 화면 (/dev/components) — 1분 뒤 알람 테스트와 공용 부품 모음.
 * 릴리스 빌드에서는 메인으로 돌려보낸다. 위에서 다크/라이트를 바꿔 본다.
 */
export default function DevComponentsScreen() {
  const [themeName, setThemeName] = useState<ThemeName>('dark');
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <ThemeProvider mode={themeName}>
      <Playground themeName={themeName} onToggleTheme={() => setThemeName(themeName === 'dark' ? 'light' : 'dark')} />
    </ThemeProvider>
  );
}

const TEST_ALARM_DELAY_MS = 60_000;
const TEXT_VARIANTS: TextVariant[] = ['hero', 'title', 'body', 'label', 'caption'];

/** 지금부터 1분 뒤로 기상 알람을 맞추고 결과를 그대로 보여준다 (실기기 확인용). */
async function runTestAlarm(method: AlarmMethod) {
  const wakeAt = new Date(Date.now() + TEST_ALARM_DELAY_MS);
  try {
    const res = await setWakeAlarm({ wakeAt, body: '테스트 알람이에요', method });
    const detail = res.ok
      ? `방식: ${res.method}${res.fellBack ? ' (알림으로 대체됨)' : ''}\nID: ${(res.externalIds ?? []).join(', ') || '-'}`
      : `실패: ${res.reason}`;
    Alert.alert(`${formatClock(wakeAt)} 테스트 알람`, detail);
  } catch (e) {
    Alert.alert('테스트 알람 오류', String(e));
  }
}

function Playground({ themeName, onToggleTheme }: { themeName: ThemeName; onToggleTheme: () => void }) {
  const t = useTheme();
  const [minutes, setMinutes] = useState(30);
  const [on, setOn] = useState(true);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.color.bg }}>
      <ContentColumn>
        <HeaderBar
          left={<BackButton onPress={() => router.back()} />}
          title={<AppText variant="title">개발자 도구</AppText>}
          right={
            <IconButton
              icon={themeName === 'dark' ? Sun : Moon}
              label={themeName === 'dark' ? '라이트로 보기' : '다크로 보기'}
              onPress={onToggleTheme}
            />
          }
        />
      </ContentColumn>

      <ScrollView contentContainerStyle={{ padding: t.space.lg }}>
        <ContentColumn>
          <View style={{ gap: t.space.xxl }}>
            <Section title="알람 테스트 · 1분 뒤에 울려요">
              <Button label="1분 뒤 시스템 알람 (AlarmKit)" onPress={() => runTestAlarm('iosAlarmKit')} />
              <Button variant="secondary" label="1분 뒤 알림 방식" onPress={() => runTestAlarm('localNotification')} />
              <AppText variant="caption" tone="muted">
                누른 뒤 무음 스위치를 켜고 화면을 잠가서 기다려 보세요. 실제 알람 기록에는 남지 않아요.
              </AppText>
            </Section>

            <Section title="상태 알약">
              <StatusPill tone="good" text="충분히 잘 수 있어요" />
              <StatusPill tone="warn" text="목표보다 30분 짧아요. 지금 누우면 좋아요" />
              <StatusPill tone="danger" text="잠이 많이 부족해요. 바로 누워요" />
              <StatusPill tone="late" text="준비 시간이 출발까지 남은 시간보다 길어요" />
            </Section>

            <Section title="버튼">
              <Button label="오전 7:55에 깨워주세요" onPress={() => {}} />
              <Button variant="secondary" icon={Check} label="알람 켜짐 · 오전 7:55" onPress={() => {}} />
              <Button variant="text" label="알람 끄기" onPress={() => {}} />
              <Button variant="text" destructive label="삭제" onPress={() => {}} />
            </Section>

            <Section title="목록 줄">
              <View style={{ backgroundColor: t.color.surface, borderRadius: t.radius.card, paddingHorizontal: t.space.lg }}>
                <ListRow label="일어날 시간" value="오전 7:55" divider />
                <ListRow label="7시간 30분 자려면" value="30분 지났어요" valueTone="warn" onPress={() => {}} divider />
                <ListRow
                  label="씻기"
                  divider
                  control={<Stepper label="씻기 시간" value={minutes} onChange={setMinutes} compact />}
                />
                <ListRow
                  label="자기 10분 전에 알려주기"
                  control={<Toggle value={on} onValueChange={setOn} accessibilityLabel="자기 10분 전에 알려주기" />}
                />
              </View>
            </Section>

            <Section title="글자 스타일">
              {TEXT_VARIANTS.map((v) => (
                <AppText key={v} variant={v}>
                  {v} 9시간 40분
                </AppText>
              ))}
            </Section>
          </View>
        </ContentColumn>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.md }}>
      <AppText variant="caption" tone="muted" accessibilityRole="header">
        {title}
      </AppText>
      {children}
    </View>
  );
}
