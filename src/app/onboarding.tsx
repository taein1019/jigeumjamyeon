import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, IconButton } from '@/components';
import { requestNotificationPermission, type NotifPermission } from '@/features/notifications/permission';
import { StepDepart, StepNotify, StepRoutine } from '@/features/onboarding/Steps';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

const STEPS = 3;

/** 05 온보딩 (첫 실행 1회, 3장) */
export default function OnboardingScreen() {
  const t = useTheme();
  const [step, setStep] = useState(0);
  const [permission, setPermission] = useState<NotifPermission | null>(null);
  const [asking, setAsking] = useState(false);

  const finish = () => {
    useAppStore.getState().completeOnboarding();
    router.replace('/');
  };

  const askPermission = async () => {
    setAsking(true);
    try {
      const result = await requestNotificationPermission();
      setPermission(result);
      if (result === 'granted') finish();
    } finally {
      setAsking(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.color.bg }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: t.space.sm,
          minHeight: t.size.minTouch,
        }}
      >
        {step > 0 ? (
          <IconButton icon={ChevronLeft} label="이전" onPress={() => setStep(step - 1)} />
        ) : (
          <View style={{ width: t.size.minTouch }} />
        )}
        <Progress step={step} />
        <View style={{ width: t.size.minTouch }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: t.space.xl, paddingTop: t.space.xxl }}>
        {step === 0 ? <StepDepart /> : null}
        {step === 1 ? <StepRoutine /> : null}
        {step === 2 ? <StepNotify permission={permission} /> : null}
      </ScrollView>

      <View style={{ paddingHorizontal: t.space.lg, paddingBottom: t.space.md, gap: t.space.sm }}>
        {step < STEPS - 1 ? (
          <Button label="다음" onPress={() => setStep(step + 1)} />
        ) : permission === 'denied' ? (
          <Button label="시작하기" onPress={finish} />
        ) : (
          <>
            <Button label="알림 허용하기" onPress={askPermission} disabled={asking} />
            <Button variant="secondary" label="나중에 할게요" onPress={finish} />
          </>
        )}
      </View>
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
