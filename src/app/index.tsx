import { Redirect, router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { AlarmClock, AlarmClockCheck, BellRing } from 'lucide-react-native';
import { ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, IconButton, ResultCard, TimeCard } from '@/components';
import { useWakeAlarm } from '@/features/alarm/useWakeAlarm';
import { openDepartPicker } from '@/features/departPicker/openDepartPicker';
import { CycleChips } from '@/features/main/CycleChips';
import { LateCard } from '@/features/main/LateCard';
import { MainHeader } from '@/features/main/MainHeader';
import { takePendingNavigation } from '@/features/navigation/afterSheet';
import { WakeBedCard } from '@/features/main/WakeBedCard';
import { useReminderToggle } from '@/features/reminder/useReminderToggle';
import { useMainScreen } from '@/hooks/useMainScreen';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/** 이 높이보다 작은 화면(iPhone SE 등)은 카드를 촘촘하게 */
const COMPACT_BELOW_HEIGHT = 740;

/** 첫 실행이면 온보딩으로, 아니면 바로 결과 화면 */
export default function MainRoute() {
  const onboardingDone = useAppStore((s) => s.settings.onboardingDone);
  return onboardingDone ? <MainScreen /> : <Redirect href="/onboarding" />;
}

function MainScreen() {
  const t = useTheme();
  const { height } = useWindowDimensions();
  const density = height < COMPACT_BELOW_HEIGHT ? 'compact' : 'regular';
  const gap = density === 'compact' ? t.space.sm : t.space.md;

  const { vm, now, result, preset, settings, lastInput } = useMainScreen();
  const alarm = useWakeAlarm(result, now);
  const setDepartTime = useAppStore((s) => s.setDepartTime);
  const setTargetSleep = useAppStore((s) => s.setTargetSleep);
  const reminder = useReminderToggle();

  // 시트(루틴 바꾸기)에서 "편집하기"를 눌렀으면 시트가 닫힌 뒤 여기서 이동한다
  useFocusEffect(
    useCallback(() => {
      const next = takePendingNavigation();
      if (next) router.push(next);
    }, []),
  );

  const openPicker = (fine: boolean) =>
    openDepartPicker({ departTime: lastInput.departTime, use24h: settings.use24h, fine, onChange: setDepartTime });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.color.bg }}>
      <View style={{ paddingHorizontal: t.space.lg, paddingTop: t.space.xs }}>
        <MainHeader presetName={preset.name} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: t.space.lg, paddingTop: gap, paddingBottom: t.space.lg, gap }}
      >
        <TimeCard
          testID="depart"
          question={vm.depart.question}
          time={vm.depart.time}
          sub={vm.depart.sub}
          accessibilityLabel={vm.depart.a11y}
          density={density}
          onPress={() => openPicker(false)}
          onLongPress={() => openPicker(true)}
        />

        {vm.kind === 'late' ? (
          <LateCard message={vm.message} />
        ) : (
          <>
            <ResultCard
              testID="sleep-now"
              label="지금 자면"
              value={vm.sleepNow.value}
              size="hero"
              tone={vm.sleepNow.tone}
              caption={vm.sleepNow.caption}
              captionTone={result.status === 'ok' ? 'muted' : vm.sleepNow.tone}
              accessibilityLabel={vm.sleepNow.a11y}
              density={density}
            />
            <WakeBedCard
              wake={vm.wake}
              bed={vm.bed}
              targetSleepMin={lastInput.targetSleepMin}
              onChangeTarget={setTargetSleep}
              density={density}
            />
            {vm.cycles ? (
              <CycleChips chips={vm.cycles} targetSleepMin={lastInput.targetSleepMin} onPick={setTargetSleep} />
            ) : null}
          </>
        )}
      </ScrollView>

      {vm.kind === 'result' ? (
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: t.color.bg }}>
          {alarm.lastLabel ? (
            <AppText
              testID="last-alarm"
              variant="caption"
              tone="muted"
              align="center"
              style={{ paddingTop: t.space.xs }}
            >
              {alarm.lastLabel}
            </AppText>
          ) : null}
          <View
            style={{
              flexDirection: 'row',
              gap: t.space.sm,
              paddingHorizontal: t.space.lg,
              paddingTop: t.space.sm,
              paddingBottom: t.space.md,
            }}
          >
            <IconButton
              testID="bedtime-reminder"
              variant="filled"
              icon={BellRing}
              selected={reminder.on}
              label={reminder.label}
              accessibilityHint={reminder.hint}
              onPress={reminder.toggle}
            />
            <Button
              testID="alarm"
              style={{ flex: 1 }}
              icon={alarm.alreadySet ? AlarmClockCheck : AlarmClock}
              label={alarm.label}
              disabled={alarm.busy}
              onPress={alarm.press}
            />
          </View>
        </SafeAreaView>
      ) : null}
    </SafeAreaView>
  );
}
