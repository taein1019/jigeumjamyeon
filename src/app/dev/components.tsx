import { Redirect, router } from 'expo-router';
import { AlarmClock, BellRing, ChevronDown, ChevronLeft, Moon, Settings, Sun } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, Chip, IconButton, ResultCard, Stepper, TimeCard, Toggle } from '@/components';
import { setWakeAlarm } from '@/features/alarm/wakeAlarm';
import type { AlarmMethod } from '@/store/types';
import { formatClock, formatClockA11y, formatDuration, formatDurationShort } from '@/lib/timeFormat';
import { sleepTone } from '@/lib/sleepTone';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import type { ThemeName } from '@/theme/tokens';
import type { TextVariant } from '@/theme/typography';

/**
 * 개발용 컴포넌트 확인 화면 (/dev/components).
 * 릴리스 빌드에서는 메인으로 돌려보낸다.
 * 상단에서 다크/라이트를 바꿔 두 테마를 모두 확인한다.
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

const TEXT_VARIANTS: TextVariant[] = ['hero', 'number', 'timeInput', 'title', 'bodyStrong', 'body', 'label', 'caption', 'button'];

function Playground({ themeName, onToggleTheme }: { themeName: ThemeName; onToggleTheme: () => void }) {
  const t = useTheme();
  const [sleepMin, setSleepMin] = useState(580);
  const [targetMin, setTargetMin] = useState(450);
  const [washMin, setWashMin] = useState(30);
  const [washOn, setWashOn] = useState(true);
  const [cycleOn, setCycleOn] = useState(false);
  const [preset, setPreset] = useState('평일 출근');
  const [departHour, setDepartHour] = useState(9);

  const wake = new Date(2026, 11, 2, 7, 55);
  const depart = new Date(2026, 11, 2, departHour, 0);
  const bed = new Date(2026, 11, 2, 0, 10);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.color.bg }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: t.space.lg,
          paddingVertical: t.space.sm,
        }}
      >
        <IconButton icon={ChevronLeft} label="뒤로" onPress={() => router.back()} />
        <AppText variant="title">컴포넌트</AppText>
        <IconButton
          icon={themeName === 'dark' ? Sun : Moon}
          label={themeName === 'dark' ? '라이트로 보기' : '다크로 보기'}
          onPress={onToggleTheme}
        />
      </View>

      <ScrollView contentContainerStyle={{ padding: t.space.lg, gap: t.space.xxl }}>
        <Section title="알람 테스트 (개발용) · 1분 뒤에 울려요">
          <Button
            label="1분 뒤 시스템 알람 (AlarmKit)"
            icon={AlarmClock}
            onPress={() => runTestAlarm('iosAlarmKit')}
          />
          <Button
            variant="secondary"
            label="1분 뒤 알림 방식"
            icon={BellRing}
            onPress={() => runTestAlarm('localNotification')}
          />
          <AppText variant="caption" tone="muted">
            누른 뒤 무음 스위치를 켜고 화면을 잠가서 기다려 보세요. 실제 알람 기록에는 남지 않아요.
          </AppText>
        </Section>

        <Section title="결과 카드 · 롤링 숫자">
          <ResultCard
            label="지금 자면"
            value={formatDuration(sleepMin)}
            size="hero"
            tone={sleepTone(sleepMin)}
            caption="잘 수 있어요"
            accessibilityLabel={`지금 자면 ${formatDuration(sleepMin)} 잘 수 있어요`}
          />
          <Stepper label="데모: 지금 자면 값" value={sleepMin} onChange={setSleepMin} step={40} max={720} />
          <AppText variant="caption" tone="muted">
            7시간 이상 good · 5~7시간 warn · 5시간 미만 danger
          </AppText>
          <ResultCard
            label="일어날 시간"
            value={formatClock(wake)}
            caption="준비 1시간 5분"
            accessibilityLabel={`일어날 시간 ${formatClockA11y(wake)}, 준비 1시간 5분`}
          />
          <ResultCard
            label={`${formatDuration(targetMin)} 자려면`}
            value={formatClock(bed)}
            suffix="까지 누워야 해요"
            caption="2시간 10분 남았어요"
            accessory={
              <Stepper
                label="목표 수면 시간"
                value={targetMin}
                onChange={setTargetMin}
                step={30}
                min={240}
                max={600}
                format={formatDurationShort}
              />
            }
            accessibilityLabel={`${formatDuration(targetMin)} 자려면 ${formatClockA11y(bed)}까지 누워야 해요. 2시간 10분 남았어요`}
          />
          <ResultCard
            density="compact"
            label="compact 밀도"
            value={formatClock(wake)}
            caption="작은 화면용"
            accessibilityLabel="compact 밀도 예시"
          />
        </Section>

        <Section title="시각 카드">
          <TimeCard
            question="내일 몇 시에 나가요?"
            time={formatClock(depart)}
            sub="내일 출발"
            onPress={() => setDepartHour((h) => (h >= 11 ? 7 : h + 1))}
            accessibilityLabel={`나가는 시간, 내일 ${formatClockA11y(depart)}`}
          />
          <AppText variant="caption" tone="muted">
            누르면 1시간씩 바뀌어요 (타임피커는 4단계)
          </AppText>
        </Section>

        <Section title="버튼">
          <Button label="오전 7:55 알람 맞추기" icon={AlarmClock} onPress={() => {}} />
          <Button label="취침 알림 받기" icon={BellRing} variant="secondary" onPress={() => {}} />
          <Button label="비활성" disabled onPress={() => {}} />
        </Section>

        <Section title="칩">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.sm }}>
            <Chip
              label={preset}
              trailingIcon={ChevronDown}
              accessibilityHint="눌러서 루틴을 바꿔요"
              onPress={() => setPreset((p) => (p === '평일 출근' ? '주말 약속' : '평일 출근'))}
            />
            <Chip label="새벽 12:10 · 5주기 7h30m" selected onPress={() => {}} />
            <Chip label="오전 1:40 · 4주기 6h" onPress={() => {}} />
            <Chip label="설정" leadingIcon={Settings} onPress={() => {}} />
          </View>
        </Section>

        <Section title="토글 · 스테퍼">
          <Row>
            <AppText variant="bodyStrong" style={{ flex: 1 }}>
              씻기
            </AppText>
            <Stepper label="씻기 시간" value={washMin} onChange={setWashMin} max={180} />
            <Toggle value={washOn} onValueChange={setWashOn} accessibilityLabel="씻기 포함" />
          </Row>
          <Row>
            <AppText variant="bodyStrong" style={{ flex: 1 }}>
              수면 주기 추천
            </AppText>
            <Toggle value={cycleOn} onValueChange={setCycleOn} accessibilityLabel="수면 주기 추천" />
          </Row>
        </Section>

        <Section title="글자 스타일">
          {TEXT_VARIANTS.map((v) => (
            <AppText key={v} variant={v}>
              {v} 9시간 40분
            </AppText>
          ))}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.md }}>
            {(['text', 'muted', 'accent', 'good', 'warn', 'danger'] as const).map((tone) => (
              <AppText key={tone} variant="label" tone={tone}>
                {tone}
              </AppText>
            ))}
          </View>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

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

function Row({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.md,
        backgroundColor: t.color.surface,
        borderRadius: t.radius.card,
        padding: t.space.lg,
      }}
    >
      {children}
    </View>
  );
}
