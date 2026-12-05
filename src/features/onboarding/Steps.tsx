import DateTimePicker from '@react-native-community/datetimepicker';
import { Circle, CircleCheck } from 'lucide-react-native';
import { Platform, Pressable, View } from 'react-native';

import { AppText, Icon, ListRow } from '@/components';
import { MINUTE_STEP, openDepartPicker } from '@/features/departPicker/openDepartPicker';
import { useNow } from '@/hooks/useNow';
import { hhmmToDate, resolveDepartAt, toHHmm } from '@/lib/sleepCalc';
import { formatClock, formatClockA11y, formatDuration } from '@/lib/timeFormat';
import { presetTotalMin } from '@/store/routineActions';
import { useActivePreset, useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

function Intro({ title, body }: { title: string; body: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space.sm }}>
      <AppText variant="title" accessibilityRole="header">
        {title}
      </AppText>
      <AppText variant="label" tone="muted">
        {body}
      </AppText>
    </View>
  );
}

/** 1장: 나가는 시간 (휠 피커) — "매일 나가는 시간"이라 그 밤 예외가 아니라 루틴의 기본값으로 저장한다 */
export function StepDepart() {
  const t = useTheme();
  const preset = useActivePreset();
  const departTime = preset.defaultDepartTime;
  const setPresetDepartTime = useAppStore((s) => s.setPresetDepartTime);
  const setDepartTime = (v: string) => setPresetDepartTime(preset.id, v);
  const use24h = useAppStore((s) => s.settings.use24h);
  const { departAt, departDay } = resolveDepartAt(useNow(), departTime);
  const day = departDay === 'today' ? '오늘' : '내일';

  return (
    <View style={{ gap: t.space.xl }}>
      <Intro title="내일 몇 시에 나가요?" body="이 시간만 알면 언제 일어나고 언제 자야 할지 계산해 드려요" />
      {Platform.OS === 'ios' ? (
        <DateTimePicker
          testID="onboarding-picker"
          value={hhmmToDate(departTime)}
          mode="time"
          display="spinner"
          minuteInterval={MINUTE_STEP}
          locale={use24h ? 'en-GB' : 'ko-KR'}
          themeVariant={t.name}
          textColor={t.color.text}
          onValueChange={(_e, date) => setDepartTime(toHHmm(date))}
        />
      ) : (
        <View style={{ backgroundColor: t.color.surface, borderRadius: t.radius.card, paddingHorizontal: t.space.lg }}>
          <ListRow
            label="나가는 시간"
            value={`${day} ${formatClock(departAt, { use24h })}`}
            accessibilityLabel={`나가는 시간, ${day} ${formatClockA11y(departAt)}`}
            onPress={() => openDepartPicker({ departTime, use24h, fine: false, onChange: setDepartTime })}
          />
        </View>
      )}
    </View>
  );
}

/** 2장: 나가기 전에 하는 일 고르기 (체크 줄) */
export function StepRoutine() {
  const t = useTheme();
  const preset = useActivePreset();
  const update = useAppStore((s) => s.updatePrepItem);
  const total = formatDuration(presetTotalMin(preset));

  return (
    <View style={{ gap: t.space.xl }}>
      <Intro
        title="나가기 전에 뭘 하나요?"
        body="고른 항목의 시간을 더해서 일어날 시간을 정해요. 나중에 바꿀 수 있어요"
      />
      <View style={{ backgroundColor: t.color.surface, borderRadius: t.radius.card, paddingHorizontal: t.space.lg }}>
        {preset.items.map((item, i) => (
          <Pressable
            key={item.id}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: item.enabled }}
            accessibilityLabel={`${item.name}, ${formatDuration(item.minutes)}`}
            onPress={() => update(preset.id, item.id, { enabled: !item.enabled })}
            style={({ pressed }) => ({
              minHeight: t.size.rowHeight,
              flexDirection: 'row',
              alignItems: 'center',
              gap: t.space.md,
              borderBottomWidth: i < preset.items.length - 1 ? t.stroke.hairline : 0,
              borderBottomColor: t.color.line,
              opacity: pressed ? t.opacity.pressed : 1,
            })}
          >
            <Icon icon={item.enabled ? CircleCheck : Circle} tone={item.enabled ? 'accent' : 'muted'} />
            <AppText variant="body" tone={item.enabled ? 'text' : 'muted'} style={{ flex: 1 }}>
              {item.name}
            </AppText>
            <AppText variant="label" tone="muted">
              {formatDuration(item.minutes)}
            </AppText>
          </Pressable>
        ))}
      </View>
      <AppText variant="body" accessibilityLabel={`준비에 ${total} 걸려요`}>
        준비에 {total} 걸려요
      </AppText>
    </View>
  );
}

/** 3장: 알람·알림 권한 */
export function StepPermission() {
  return (
    <Intro
      title="알람과 알림을 허락해 주세요"
      body="아침에 깨워드리고, 잘 시간이 되면 알려드리려면 필요해요"
    />
  );
}
