import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, ContentColumn, HeaderBar } from '@/components';
import { requestAlarmPermission } from '@/features/alarm/useAlarmPermission';
import { requestNotificationPermission } from '@/features/notifications/permission';
import { StepDepart, StepPermission, StepRoutine } from '@/features/onboarding/Steps';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

const STEPS = 3;

/** 첫 실행 안내 (3장) — 나가는 시간 → 준비 항목 → 알람·알림 권한 */
export default function OnboardingScreen() {
  const t = useTheme();
  const [step, setStep] = useState(0);
  const [asking, setAsking] = useState(false);

  const finish = () => {
    useAppStore.getState().completeOnboarding();
    router.replace('/');
  };

  const allow = async () => {
    setAsking(true);
    try {
      await requestNotificationPermission();
      await requestAlarmPermission(useAppStore.getState().settings.alarmMethod);
    } catch {
      // 권한 요청이 실패해도 시작은 할 수 있다 (메인에서 다시 안내)
    } finally {
      setAsking(false);
      finish();
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.color.bg }}>
      <ContentColumn>
        <HeaderBar
          left={step > 0 ? <Button variant="text" label="이전" onPress={() => setStep(step - 1)} /> : null}
          title={<Progress step={step} />}
        />
      </ContentColumn>

      <ScrollView contentContainerStyle={{ padding: t.space.xl, paddingTop: t.space.xxl }}>
        <ContentColumn>
          {step === 0 ? <StepDepart /> : null}
          {step === 1 ? <StepRoutine /> : null}
          {step === 2 ? <StepPermission /> : null}
        </ContentColumn>
      </ScrollView>

      <ContentColumn>
        <View style={{ paddingHorizontal: t.space.lg, paddingBottom: t.space.lg, gap: t.space.xs }}>
          {step < STEPS - 1 ? (
            <Button label="다음" onPress={() => setStep(step + 1)} />
          ) : (
            <>
              <Button label="허락하기" onPress={allow} disabled={asking} />
              <Button variant="text" label="나중에 할게요" onPress={finish} />
            </>
          )}
        </View>
      </ContentColumn>
    </SafeAreaView>
  );
}

function Progress({ step }: { step: number }) {
  const t = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${STEPS}단계 중 ${step + 1}단계`}
      style={{ flexDirection: 'row', gap: t.space.sm }}
    >
      {Array.from({ length: STEPS }, (_, i) => (
        <View
          key={i}
          style={{
            width: i === step ? t.size.dot * 3 : t.size.dot,
            height: t.size.dot,
            borderRadius: t.radius.pill,
            backgroundColor: i === step ? t.color.accent : t.color.line,
          }}
        />
      ))}
    </View>
  );
}
