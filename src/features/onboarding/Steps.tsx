import { BellRing, ListChecks, Moon, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { AppText, Icon, Stepper, TimeCard, Toggle } from '@/components';
import { openDepartPicker } from '@/features/departPicker/openDepartPicker';
import { ITEM_STEP } from '@/features/routine/PrepItemRow';
import { useNow } from '@/hooks/useNow';
import { resolveDepartAt } from '@/lib/sleepCalc';
import { departDayLabel, formatClock, formatClockA11y, formatDuration } from '@/lib/timeFormat';
import { ITEM_MINUTES_MAX, presetTotalMin } from '@/store/routineActions';
import { useActivePreset, useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

import type { NotifPermission } from '../notifications/permission';

function Intro({ icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.md }}>
      <Icon icon={icon} tone="accent" size="hero" />
      <AppText variant="number" accessibilityRole="header">
        {title}
      </AppText>
      <AppText tone="muted">{body}</AppText>
    </View>
  );
}

/** 1장: 무엇을 해주는 앱인지 + 나가는 시간 한 번 입력해보기 */
export function StepDepart() {
  const t = useTheme();
  const departTime = useAppStore((s) => s.lastInput.departTime);
  const use24h = useAppStore((s) => s.settings.use24h);
  const { departAt, departDay } = resolveDepartAt(useNow(), departTime);
  const day = departDay === 'today' ? '오늘' : '내일';
  return (
    <View style={{ gap: t.space.xl }}>
      <Intro
        icon={Moon}
        title="내일 몇 시에 나가요?"
        body="그것만 알려주면 지금 자면 몇 시간 잘 수 있는지 알려드릴게요."
      />
      <TimeCard
        question="나가는 시간"
        time={formatClock(departAt, { use24h })}
        sub={departDayLabel(departDay)}
        accessibilityLabel={`나가는 시간, ${day} ${formatClockA11y(departAt)}`}
        onPress={() =>
          openDepartPicker({
            departTime,
            use24h,
            fine: false,
            onChange: (v) => useAppStore.getState().setDepartTime(v),
          })
        }
      />
    </View>
  );
}

/** 2장: 준비 루틴 빠르게 고르기 */
export function StepRoutine() {
  const t = useTheme();
  const preset = useActivePreset();
  const update = useAppStore((s) => s.updatePrepItem);
  return (
    <View style={{ gap: t.space.xl }}>
      <Intro
        icon={ListChecks}
        title="아침에 뭘 준비해요?"
        body="평소에 하는 것만 켜 두세요. 나중에 언제든 바꿀 수 있어요."
      />
      <View style={{ gap: t.space.sm }}>
        {preset.items.map((item) => (
          <View
            key={item.id}
            style={{
              backgroundColor: t.color.surface,
              borderRadius: t.radius.card,
              paddingHorizontal: t.space.lg,
              paddingVertical: t.space.sm,
              gap: t.space.xs,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: t.size.minTouch }}>
              <AppText variant="bodyStrong" tone={item.enabled ? 'text' : 'muted'} style={{ flex: 1 }}>
                {item.name}
              </AppText>
              <Toggle
                value={item.enabled}
                onValueChange={(enabled) => update(preset.id, item.id, { enabled })}
                accessibilityLabel={`${item.name} 포함`}
              />
            </View>
            {item.enabled ? (
              <Stepper
                label={`${item.name} 시간`}
                value={item.minutes}
                onChange={(minutes) => update(preset.id, item.id, { minutes })}
                step={ITEM_STEP}
                max={ITEM_MINUTES_MAX}
              />
            ) : null}
          </View>
        ))}
      </View>
      <AppText variant="title" accessibilityLabel={`준비 총 ${formatDuration(presetTotalMin(preset))}`}>
        준비 총 {formatDuration(presetTotalMin(preset))}
      </AppText>
    </View>
  );
}

/** 3장: 알림 권한 */
export function StepNotify({ permission }: { permission: NotifPermission | null }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.xl }}>
      <Intro
        icon={BellRing}
        title="알림을 허용해 주세요"
        body="취침 시간과 기상 알람을 알려드리려면 알림이 필요해요."
      />
      {permission === 'denied' ? (
        <AppText tone="warn" accessibilityRole="alert">
          괜찮아요. 기기 설정에서 언제든 켤 수 있어요.
        </AppText>
      ) : null}
    </View>
  );
}
