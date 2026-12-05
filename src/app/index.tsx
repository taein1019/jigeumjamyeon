import { Redirect, router } from 'expo-router';
import { Check, Pencil, Settings } from 'lucide-react-native';
import { useRef } from 'react';
import { Alert, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AppText,
  Button,
  ContentColumn,
  Dino,
  HeaderBar,
  Icon,
  IconButton,
  ListRow,
  RollingText,
  StatusPill,
  Toggle,
} from '@/components';
import { useAlarmPermission } from '@/features/alarm/useAlarmPermission';
import { PERMISSION_GUIDE, showPermissionGuide, useWakeAlarm } from '@/features/alarm/useWakeAlarm';
import {
  openDepartPicker,
  openWakePicker,
  WAKE_PROBLEM_TEXT,
  wakeTimeToSave,
} from '@/features/departPicker/openDepartPicker';
import { useReminderSwitch } from '@/features/reminder/useReminderSwitch';
import { useMainScreen } from '@/hooks/useMainScreen';
import { dinoMood } from '@/lib/dinoMood';
import { toHHmm } from '@/lib/sleepCalc';
import { toneColor } from '@/lib/sleepTone';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/** 이 높이보다 작은 화면(iPhone SE 등)은 여백·줄 높이를 줄인다 */
const COMPACT_BELOW_HEIGHT = 740;
/** 잘게요를 누른 뒤 이 시간 안의 다시 누름은 무시한다 (빠른 두 번 누름에 잠들기 화면·잠 소리가 둘 생기지 않게) */
const SLEEP_PUSH_LOCK_MS = 1000;

/** 첫 실행이면 온보딩으로, 아니면 바로 결과 화면 */
export default function MainRoute() {
  const onboardingDone = useAppStore((s) => s.settings.onboardingDone);
  return onboardingDone ? <MainScreen /> : <Redirect href="/onboarding" />;
}

/**
 * 보이는 순서 = 하는 순서: 나가는 시간 → 지금 자면(결과) → 알람 버튼.
 * 큰 숫자는 "지금 자면" 하나, 나머지는 목록 한 줄씩. 색·문구는 vm.tone 하나로 정한다.
 */
function MainScreen() {
  const t = useTheme();
  const { height } = useWindowDimensions();
  const compact = height < COMPACT_BELOW_HEIGHT;
  const gap = compact ? t.space.sm : t.space.md;

  const { vm, now, result, settings, lastInput } = useMainScreen();
  const alarm = useWakeAlarm(result, now, result.prepTotalMin);
  const reminder = useReminderSwitch();
  const permission = useAlarmPermission(settings.alarmMethod);
  const setDepartTime = useAppStore((s) => s.setDepartTime);
  const setWakeTime = useAppStore((s) => s.setWakeTime);
  const late = vm.tone === 'late';
  const color = toneColor(vm.tone);
  const lastSleepPush = useRef(0);

  const openSleep = () => {
    const now = Date.now();
    if (now - lastSleepPush.current < SLEEP_PUSH_LOCK_MS) return;
    lastSleepPush.current = now;
    router.push('/sleep');
  };

  const openPicker = (fine: boolean) =>
    openDepartPicker({ departTime: lastInput.departTime, use24h: settings.use24h, fine, onChange: setDepartTime });

  const openWake = () =>
    openWakePicker({
      wakeTime: toHHmm(result.wakeAt),
      use24h: settings.use24h,
      // Android 대화상자에서 고른 값 (iOS는 시트가 직접 저장한다)
      onChange: (wakeTime) => {
        const check = wakeTimeToSave(new Date(), result.departAt, result.autoWakeAt, wakeTime);
        if ('problem' in check) Alert.alert(WAKE_PROBLEM_TEXT[check.problem]);
        else setWakeTime(check.save);
      },
    });

  const card = { backgroundColor: t.color.surface, borderRadius: t.radius.card, paddingHorizontal: t.space.lg };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.color.bg }}>
      <ContentColumn>
        <HeaderBar
          left={
            <AppText variant="label" tone="muted" style={{ paddingLeft: t.space.sm }} accessibilityRole="header">
              지금 자면
            </AppText>
          }
          right={<IconButton icon={Settings} label="설정" onPress={() => router.push('/settings')} />}
        />
      </ContentColumn>

      <ScrollView contentContainerStyle={{ paddingHorizontal: t.space.lg, paddingBottom: t.space.lg }}>
        <ContentColumn>
          <View style={{ gap }}>
            {/* 출발 줄 — 줄 전체가 버튼 */}
            <Pressable
              testID="depart"
              accessibilityRole="button"
              accessibilityLabel={vm.depart.a11y}
              accessibilityHint="눌러서 나가는 시간을 바꿔요"
              onPress={() => openPicker(false)}
              onLongPress={() => openPicker(true)}
              style={({ pressed }) => [
                card,
                {
                  minHeight: t.size.buttonHeight,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: t.space.sm,
                  opacity: pressed ? t.opacity.pressed : 1,
                },
              ]}
            >
              <AppText variant="title" style={{ flex: 1, flexShrink: 1 }}>
                {vm.depart.text}
              </AppText>
              <Icon icon={Pencil} size="small" />
            </Pressable>

            {/* 아기 공룡 — 누울 시간이 다가오면 졸고, 지나면 피곤해하다 화낸다 (VoiceOver에서는 숨김) */}
            <View style={{ alignItems: 'center' }}>
              <Dino
                mood={dinoMood(result.untilBedMin, vm.tone)}
                height={compact ? t.size.dinoCompact : t.size.dino}
              />
            </View>

            {/* 히어로 — 하나로 묶어 한 문장으로 읽힌다 */}
            <View
              testID="hero"
              accessible
              accessibilityLabel={vm.hero.a11y}
              style={{ paddingVertical: compact ? t.space.xs : t.space.lg, gap: t.space.xs }}
            >
              {!late ? (
                <AppText variant="label" tone="muted">
                  {vm.hero.label}
                </AppText>
              ) : null}
              <RollingText value={vm.hero.value} variant="hero" tone={color} fit testID="hero-value" />
              <StatusPill tone={vm.tone} text={vm.hero.pill} />
            </View>

            {/* 목록 카드 */}
            <View style={card}>
              {vm.wake ? (
                <ListRow
                  testID="wake-row"
                  label={vm.wake.label}
                  value={vm.wake.value}
                  accessibilityLabel={vm.wake.a11y}
                  accessibilityHint="눌러서 일어날 시간을 직접 정해요"
                  onPress={openWake}
                  divider
                  compact={compact}
                />
              ) : null}
              {vm.bed ? (
                <ListRow
                  testID="bed-row"
                  label={vm.bed.label}
                  value={vm.bed.value}
                  valueTone={vm.bed.tone ?? 'text'}
                  accessibilityLabel={vm.bed.a11y}
                  accessibilityHint="눌러서 목표 수면을 바꿔요"
                  onPress={() => router.push('/target-sleep')}
                  divider
                  compact={compact}
                />
              ) : null}
              <ListRow
                testID="prep-row"
                label={vm.prep.label}
                value={vm.prep.value}
                accessibilityLabel={vm.prep.a11y}
                accessibilityHint="눌러서 준비 항목을 바꿔요"
                onPress={() => router.push('/routine')}
                compact={compact}
              />
            </View>

            {vm.wakeNote ? (
              <View
                testID="wake-note"
                style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm, paddingLeft: t.space.xs }}
              >
                <AppText variant="caption" tone={vm.wakeNote.tone} style={{ flex: 1 }}>
                  {vm.wakeNote.text}
                </AppText>
                <Button
                  testID="wake-reset"
                  variant="text"
                  label="자동으로"
                  accessibilityLabel="일어날 시간을 준비 시간에 맞춰 자동으로 정하기"
                  onPress={() => setWakeTime(null)}
                />
              </View>
            ) : null}

            {vm.cycleHint ? (
              <AppText variant="caption" tone="muted" style={{ paddingHorizontal: t.space.xs }}>
                {vm.cycleHint}
              </AppText>
            ) : null}

            {/* 취침 알림 스위치 줄 — 이름 있는 스위치 */}
            <View style={card}>
              <ListRow
                label={reminder.label}
                compact={compact}
                control={
                  <Toggle
                    testID="reminder-switch"
                    value={reminder.on}
                    onValueChange={reminder.toggle}
                    accessibilityLabel={reminder.label}
                  />
                }
              />
            </View>
          </View>
        </ContentColumn>
      </ScrollView>

      {/* 하단 고정 — safe area 위 16 */}
      <SafeAreaView edges={['bottom']} style={{ backgroundColor: t.color.bg }}>
        <ContentColumn>
          <View style={{ paddingHorizontal: t.space.lg, paddingTop: t.space.sm, paddingBottom: t.space.lg, gap: t.space.xs }}>
            {permission === 'denied' && !late ? (
              <View
                testID="permission-card"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: t.space.sm,
                  backgroundColor: t.color.warnSoft,
                  borderRadius: t.radius.input,
                  paddingLeft: t.space.md,
                }}
              >
                <AppText variant="caption" tone="warn" style={{ flex: 1 }}>
                  {PERMISSION_GUIDE.title}
                </AppText>
                <Button variant="text" label="설정에서 켜기" onPress={showPermissionGuide} />
              </View>
            ) : null}

            {alarm.lastLabel && !late ? (
              <AppText variant="caption" tone="muted" align="center">
                {alarm.lastLabel}
              </AppText>
            ) : null}

            {late ? (
              <>
                <Button testID="change-depart" label="나가는 시간 바꾸기" onPress={() => openPicker(false)} />
                <Button variant="text" label="준비 시간 줄이기" onPress={() => router.push('/routine')} />
              </>
            ) : alarm.kind === 'set' ? (
              <>
                <Button testID="alarm" variant="secondary" icon={Check} label={alarm.label} onPress={alarm.reassure} />
                {alarm.canCancel ? <Button variant="text" label="알람 끄기" onPress={alarm.cancel} /> : null}
              </>
            ) : (
              <Button
                testID="alarm"
                label={alarm.label}
                disabled={alarm.busy}
                onPress={permission === 'denied' ? showPermissionGuide : alarm.set}
              />
            )}

            {!late ? (
              <Button
                testID="sleep"
                variant="text"
                label="잘게요"
                accessibilityHint="공룡과 숨쉬고 잠 소리를 틀어요"
                onPress={openSleep}
              />
            ) : null}
          </View>
        </ContentColumn>
      </SafeAreaView>
    </SafeAreaView>
  );
}
