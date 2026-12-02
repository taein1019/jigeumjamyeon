import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, Button, IconButton, Segmented, Stepper, Toggle } from '@/components';
import { SettingRow, SettingSection } from '@/features/settings/SettingRow';
import { alarmOptions, REMINDER_OPTIONS, THEME_OPTIONS } from '@/features/settings/options';
import { ensureReminderPermission } from '@/features/reminder/ensurePermission';
import { useBedtimePlan } from '@/features/reminder/useBedtimeReminder';
import { formatClock, formatDuration, formatDurationShort } from '@/lib/timeFormat';
import { TARGET_SLEEP_MAX, TARGET_SLEEP_MIN, TARGET_SLEEP_STEP } from '@/store/defaults';
import { FALL_ASLEEP_MAX } from '@/store/settingsActions';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

const FALL_ASLEEP_STEP = 5;

/** 04 설정 */
export default function SettingsScreen() {
  const t = useTheme();
  const s = useAppStore((st) => st.settings);
  const store = useAppStore.getState;
  const alarms = alarmOptions(Platform.OS);
  const alarmHint = alarms.find((a) => a.value === s.alarmMethod)?.hint;
  const plan = useBedtimePlan();
  const reminderHint =
    s.bedtimeReminderMin === null
      ? '자야 할 시간에 맞춰 알려줘요'
      : plan
        ? `${formatClock(plan.fireAt, { use24h: s.use24h })}에 알려드려요`
        : '오늘은 이미 지났어요. 앱을 열 때마다 다시 맞춰요';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.color.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: t.space.sm }}>
        <IconButton icon={ChevronLeft} label="뒤로" onPress={() => router.back()} />
        <AppText variant="title" accessibilityRole="header">
          설정
        </AppText>
      </View>

      <ScrollView contentContainerStyle={{ padding: t.space.lg, gap: t.space.xl }}>
        <SettingSection title="계산">
          <SettingRow
            label="잠드는 데 걸리는 시간"
            hint="누운 뒤 잠들 때까지"
            control={
              <Stepper
                testID="fall-asleep"
                label="잠드는 데 걸리는 시간"
                value={s.fallAsleepMin}
                onChange={(v) => store().setFallAsleep(v)}
                step={FALL_ASLEEP_STEP}
                max={FALL_ASLEEP_MAX}
                compact
              />
            }
          />
          <SettingRow
            label="기본 목표 수면 시간"
            hint={`지금 ${formatDuration(s.targetSleepMin)}`}
            control={
              <Stepper
                testID="target-default"
                label="기본 목표 수면 시간"
                value={s.targetSleepMin}
                onChange={(v) => store().setDefaultTargetSleep(v)}
                step={TARGET_SLEEP_STEP}
                min={TARGET_SLEEP_MIN}
                max={TARGET_SLEEP_MAX}
                format={formatDurationShort}
                compact
              />
            }
          />
          <SettingRow
            label="수면 주기 추천"
            hint="90분 주기로 개운하게 일어날 시각을 알려줘요"
            control={
              <Toggle
                value={s.cycleMode}
                onValueChange={(v) => store().setCycleMode(v)}
                accessibilityLabel="수면 주기 추천"
              />
            }
          />
        </SettingSection>

        <SettingSection title="알림 · 알람">
          <SettingRow
            label="취침 알림"
            hint={reminderHint}
            below={
              <Segmented
                testID="reminder"
                accessibilityLabel="취침 알림"
                options={REMINDER_OPTIONS}
                value={s.bedtimeReminderMin}
                onChange={async (v) => {
                  if (v !== null && !(await ensureReminderPermission())) return;
                  store().setBedtimeReminder(v);
                }}
              />
            }
          />
          <SettingRow
            label="기상 알람 방식"
            hint={alarmHint}
            below={
              <Segmented
                testID="alarm-method"
                accessibilityLabel="기상 알람 방식"
                options={alarms}
                value={s.alarmMethod}
                onChange={(v) => store().setAlarmMethod(v)}
              />
            }
          />
        </SettingSection>

        <SettingSection title="화면">
          <SettingRow
            label="24시간제"
            hint="오후 11:30 대신 23:30"
            control={
              <Toggle value={s.use24h} onValueChange={(v) => store().setUse24h(v)} accessibilityLabel="24시간제" />
            }
          />
          <SettingRow
            label="테마"
            below={
              <Segmented
                testID="theme"
                accessibilityLabel="테마"
                options={THEME_OPTIONS}
                value={s.themeMode}
                onChange={(v) => store().setThemeMode(v)}
              />
            }
          />
        </SettingSection>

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
      </ScrollView>
    </SafeAreaView>
  );
}
