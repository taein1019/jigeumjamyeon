import { router } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { useRef, type ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';

import { AppText, Button, ContentColumn, HeaderBar, IconButton, ListRow, Toggle } from '@/components';
import { useReminderSwitch } from '@/features/reminder/useReminderSwitch';
import { useTheme } from '@/theme/ThemeProvider';

/** 이 높이보다 작은 화면(iPhone SE 등)은 여백·줄 높이를 줄인다 */
const COMPACT_BELOW_HEIGHT = 740;
/** 잘게요를 누른 뒤 이 시간 안의 다시 누름은 무시한다 (빠른 두 번 누름에 잠들기 화면·잠 소리가 둘 생기지 않게) */
const SLEEP_PUSH_LOCK_MS = 1000;

export function useCompact() {
  const t = useTheme();
  const { height } = useWindowDimensions();
  const compact = height < COMPACT_BELOW_HEIGHT;
  return { compact, gap: compact ? t.space.sm : t.space.md };
}

export function useCardStyle() {
  const t = useTheme();
  return { backgroundColor: t.color.surface, borderRadius: t.radius.card, paddingHorizontal: t.space.lg };
}

/** 잘게요를 누른 뒤 잠깐은 다시 눌러도 /sleep을 또 열지 않는다 */
export function useOpenSleep() {
  const lastSleepPush = useRef(0);
  return () => {
    const now = Date.now();
    if (now - lastSleepPush.current < SLEEP_PUSH_LOCK_MS) return;
    lastSleepPush.current = now;
    router.push('/sleep');
  };
}

export function MainHeader() {
  const t = useTheme();
  return (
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
  );
}

/** 잠자리 알림 스위치 줄 — 이름 있는 스위치 (전역 설정이라 쉬는 날에도 보인다) */
export function ReminderCard({ compact }: { compact: boolean }) {
  const card = useCardStyle();
  const reminder = useReminderSwitch();
  return (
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
  );
}

export function SleepButton({ onPress }: { onPress: () => void }) {
  return (
    <Button
      testID="sleep"
      variant="text"
      label="잘게요"
      accessibilityHint="공룡과 숨쉬고 잠 소리를 틀어요"
      onPress={onPress}
    />
  );
}

/** 작은 안내 문장 + 글자 버튼 한 줄 (기상 시각 안내·그 밤만 바뀌어요 등) */
export function NoteRow({
  testID,
  text,
  tone = 'muted',
  action,
}: {
  testID?: string;
  text: string;
  tone?: 'muted' | 'warn';
  action?: ReactNode;
}) {
  const t = useTheme();
  return (
    <View testID={testID} style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.sm, paddingLeft: t.space.xs }}>
      <AppText variant="caption" tone={tone} style={{ flex: 1 }}>
        {text}
      </AppText>
      {action}
    </View>
  );
}
