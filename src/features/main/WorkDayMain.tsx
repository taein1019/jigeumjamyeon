import { router } from 'expo-router';
import { Check, Pencil } from 'lucide-react-native';
import { Alert, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, ContentColumn, Icon, ListRow, RollingText, StatusPill } from '@/components';
import { useAlarmPermission } from '@/features/alarm/useAlarmPermission';
import { PERMISSION_GUIDE, showPermissionGuide, useWakeAlarm } from '@/features/alarm/useWakeAlarm';
import {
  openDepartPicker,
  openWakePicker,
  WAKE_PROBLEM_TEXT,
  wakeTimeToSave,
} from '@/features/departPicker/openDepartPicker';
import { useSetNightDepart } from '@/features/departPicker/useSetNightDepart';
import { MorningCard } from '@/features/sleepLog/MorningCard';
import { WeekRow } from '@/features/sleepLog/WeekRow';
import { dinoMood } from '@/lib/dinoMood';
import type { MainViewModel } from '@/lib/mainViewModel';
import { dayPlan, toDateKey, type NightPlan } from '@/lib/night';
import { toHHmm, type CalcResult } from '@/lib/sleepCalc';
import { toneColor } from '@/lib/sleepTone';
import type { Settings as AppSettings } from '@/store/types';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

import { DinoButton } from './DinoButton';
import { MainHeader, NoteRow, ReminderCard, useCardStyle, useCompact } from './MainParts';

interface WorkDayProps {
  vm: MainViewModel;
  result: CalcResult;
  now: Date;
  night: Extract<NightPlan, { kind: 'work' }>;
  settings: AppSettings;
  openSleep: () => void;
}

/**
 * 보이는 순서 = 하는 순서: 나가는 시간 → 지금 자면(결과) → 알람 버튼.
 * 큰 숫자는 "지금 자면" 하나, 나머지는 목록 한 줄씩. 색·문구는 vm.tone 하나로 정한다.
 */
export function WorkDayMain({ vm, result, now, night, settings, openSleep }: WorkDayProps) {
  const t = useTheme();
  const { compact, gap } = useCompact();
  const card = useCardStyle();

  const alarm = useWakeAlarm(result, now, result.prepTotalMin);
  const permission = useAlarmPermission(settings.alarmMethod);
  const setNightDepart = useSetNightDepart();
  const setNightWake = useAppStore((s) => s.setNightWake);
  const setNightRest = useAppStore((s) => s.setNightRest);
  const resetNightDepart = useAppStore((s) => s.resetNightDepart);
  const clearNightOverride = useAppStore((s) => s.clearNightOverride);
  const selectPreset = useAppStore((s) => s.selectPreset);
  const presets = useAppStore((s) => s.presets);
  const nightOverride = useAppStore((s) => s.lastInput.nightOverride);
  const late = vm.tone === 'late';
  const color = toneColor(vm.tone);
  const { departTime } = night;

  const today = night.date === toDateKey(now);
  // 그 밤 예외로만 나가는 날 (요일표로는 쉬는 날)
  const overrideWork =
    night.source === 'override' &&
    dayPlan(night.departAt, { presets, weekSchedule: settings.weekSchedule }).kind === 'rest';
  const presetName = presets.find((p) => p.id === night.presetId)?.name ?? '';
  // 나가는 시간을 그 밤만 바꿨는가
  const departChanged =
    night.source === 'override' && nightOverride?.kind === 'work' && nightOverride.departTime !== undefined;

  // 준비 시간 줄은 이 밤이 실제로 쓰는 루틴을 연다
  const openRoutine = () => {
    selectPreset(night.presetId);
    router.push('/routine');
  };

  // 메인에서 고른 나가는 시간은 그 밤에만 쓴다 (루틴 기본값은 그대로)
  const openPicker = (fine: boolean) =>
    openDepartPicker({ departTime, use24h: settings.use24h, fine, onChange: setNightDepart });

  const openWake = () =>
    openWakePicker({
      wakeTime: toHHmm(result.wakeAt),
      use24h: settings.use24h,
      // Android 대화상자에서 고른 값 (iOS는 시트가 직접 저장한다)
      onChange: (wakeTime) => {
        const check = wakeTimeToSave(new Date(), result.departAt, result.autoWakeAt, wakeTime);
        if ('problem' in check) Alert.alert(WAKE_PROBLEM_TEXT[check.problem]);
        else setNightWake(check.save);
      },
    });

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: t.color.bg }}>
      <MainHeader />

      <ScrollView contentContainerStyle={{ paddingHorizontal: t.space.lg, paddingBottom: t.space.lg }}>
        <ContentColumn>
          <View style={{ gap }}>
            <MorningCard />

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

            {overrideWork ? (
              <NoteRow
                testID="night-override-note"
                text={`오늘 밤만 '${presetName}' 루틴으로 계산해요`}
                action={<Button testID="night-rest-again" variant="text" label="원래대로 쉬기" onPress={clearNightOverride} />}
              />
            ) : null}

            {departChanged ? (
              <NoteRow
                testID="night-depart-note"
                text="오늘 밤만 바뀌어요"
                action={
                  <Button
                    testID="night-depart-reset"
                    variant="text"
                    label="루틴 시간으로 돌리기"
                    onPress={resetNightDepart}
                  />
                }
              />
            ) : null}

            {/* 아기 공룡 — 누울 시간이 다가오면 졸고, 지나면 피곤해하다 화낸다. 누르면 잠들기 모드 */}
            <DinoButton
              mood={dinoMood(result.untilBedMin, vm.tone)}
              height={compact ? t.size.dinoCompact : t.size.dino}
              onPress={openSleep}
            />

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
                onPress={openRoutine}
                compact={compact}
              />
            </View>

            {vm.wakeNote ? (
              <NoteRow
                testID="wake-note"
                text={vm.wakeNote.text}
                tone={vm.wakeNote.tone}
                action={
                  <Button
                    testID="wake-reset"
                    variant="text"
                    label="자동으로"
                    accessibilityLabel="일어날 시간을 준비 시간에 맞춰 자동으로 정하기"
                    onPress={() => setNightWake(null)}
                  />
                }
              />
            ) : null}

            {vm.cycleHint ? (
              <AppText variant="caption" tone="muted" style={{ paddingHorizontal: t.space.xs }}>
                {vm.cycleHint}
              </AppText>
            ) : null}

            <WeekRow compact={compact} />
            <ReminderCard compact={compact} />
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
                <Button variant="text" label="준비 시간 줄이기" onPress={openRoutine} />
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

            <Button
              testID="night-rest"
              variant="text"
              label={today ? '오늘은 쉬어요' : '내일은 쉬어요'}
              onPress={setNightRest}
            />
          </View>
        </ContentColumn>
      </SafeAreaView>
    </SafeAreaView>
  );
}
