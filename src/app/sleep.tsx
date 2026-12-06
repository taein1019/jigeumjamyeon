import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { BackHandler, ScrollView, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText, ContentColumn, Dino } from '@/components';
import { useAlarmPermission } from '@/features/alarm/useAlarmPermission';
import { showPermissionGuide, useWakeAlarm } from '@/features/alarm/useWakeAlarm';
import { SleepButton, SleepChip } from '@/features/sleep/SleepControls';
import { useBreathing } from '@/features/sleep/useBreathing';
import { SLEEP_SOUNDS } from '@/features/sleepSound/catalog';
import { useSleepSound } from '@/features/sleepSound/useSleepSound';
import { useSleepResult } from '@/hooks/useSleepResult';
import { formatClock } from '@/lib/timeFormat';
import { SLEEP_TIMER_OPTIONS } from '@/store/settingsActions';
import type { SleepSoundChoice } from '@/store/types';
import { useAppStore } from '@/store/useAppStore';
import { useTheme } from '@/theme/ThemeProvider';

/** 이 높이보다 작은 화면(iPhone SE 등)은 공룡을 줄인다 */
const COMPACT_BELOW_HEIGHT = 740;

/** 화면에 보이는 순서: 끄기 · 빗소리 · 파도 · 풀벌레 · 잔잔한 소음 */
const SOUND_CHIPS: { id: SleepSoundChoice; label: string }[] = [
  { id: 'off', label: '끄기' },
  ...SLEEP_SOUNDS.map(({ id, label }) => ({ id, label })),
];

/**
 * 잠들기 모드: 아기 공룡과 1분 동안 숨쉬고(4초 들이쉬기 · 6초 내쉬기 × 6), 고른 잠 소리를 들으며 잠든다.
 * 테마와 상관없이 늘 거의 검은 화면. 소리는 이 화면에 묶여 있어 그만하기·뒤로 가기로 닫히면 멈춘다.
 */
export default function SleepScreen() {
  const t = useTheme();
  const c = t.sleepColor;
  const { height } = useWindowDimensions();
  const compact = height < COMPACT_BELOW_HEIGHT;

  // 쉬는 날이면 result가 null — 알람 줄도, 소리의 알람 상한도 없다
  const { now, result, settings } = useSleepResult();
  // 밝은 토스트 대신 알람 줄이 "…에 깨워 드려요"로 바뀌어 맞춘 것을 보여 준다 (스크린리더에는 읽어준다)
  const alarm = useWakeAlarm(result, now, result?.prepTotalMin ?? 0, { quiet: true });
  const permission = useAlarmPermission(settings.alarmMethod);
  const setSleepSound = useAppStore((s) => s.setSleepSound);
  const recordSleepModeOpen = useAppStore((s) => s.recordSleepModeOpen);
  const setSleepTimer = useAppStore((s) => s.setSleepTimer);
  // 알람을 맞춰 두었으면 소리는 그 1분 전까지 끝난다 (알림 방식 알람이 소리에 묻히지 않게)
  const sound = useSleepSound({
    choice: settings.sleepSound,
    timerMin: settings.sleepTimerMin,
    alarmAt: alarm.kind === 'set' && result ? result.wakeAt.getTime() : null,
  });
  const { step, runId, again } = useBreathing();
  const done = step.phase === 'done';

  // 아침 수면 기록의 잠든 시각 후보 — 열 때 한 번만 남긴다
  useEffect(() => {
    recordSleepModeOpen();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Android 뒤로 가기 = 그만하기 (소리는 화면이 닫히며 멈춘다)
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      router.back();
      return true;
    });
    return () => sub.remove();
  }, []);

  const pickSound = (id: SleepSoundChoice) => {
    if (id !== settings.sleepSound) setSleepSound(id);
    // 잠금 화면에서 멈췄거나 타이머가 끝난 소리를 다시 누르면 새로 시작한다 (타이머도 새로)
    else if (id !== 'off' && !sound.playing) sound.restart();
  };

  const setAlarm = permission === 'denied' ? showPermissionGuide : alarm.set;
  const wakeText = result ? formatClock(result.wakeAt, { use24h: settings.use24h }) : '';
  const text = { color: c.text };
  const muted = { color: c.muted };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style="light" />
      {/* 잘 자요 뒤 위쪽 내용만 더 어둡게 — 아래 버튼 줄은 이미 어두워 그대로 둔다(대비 유지) */}
      <View testID="sleep-dim" style={{ flex: 1, opacity: done ? t.opacity.sleepDim : 1 }}>
        <ScrollView contentContainerStyle={{ paddingHorizontal: t.space.lg, paddingTop: t.space.lg }}>
          <ContentColumn>
            <View style={{ gap: compact ? t.space.md : t.space.lg }}>
              {/* 화면에 들어오면 가장 먼저 읽히는 제목 — 숨쉬기 글자는 바뀔 때마다 읽지 않게 live region을 두지 않는다 */}
              <AppText
                variant="caption"
                align="center"
                style={muted}
                accessibilityRole="header"
                accessibilityLabel="잠들기 모드. 공룡과 함께 천천히 숨쉬어요"
              >
                잠들기 모드
              </AppText>

              {/* 알람 한 줄 (쉬는 날엔 없음) */}
              {result ? (
                <View
                  testID="sleep-alarm"
                  style={{
                    minHeight: t.size.minTouch,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: t.space.xs,
                  }}
                >
                  {alarm.kind === 'set' ? (
                    <AppText variant="label" align="center" style={muted}>
                      {`${wakeText}에 깨워 드려요`}
                    </AppText>
                  ) : (
                    <>
                      <AppText variant="label" style={muted}>
                        {alarm.kind === 'stale' ? '알람을 다시 맞춰야 해요' : '알람이 아직 없어요'}
                      </AppText>
                      <SleepButton
                        variant="text"
                        accent
                        label={alarm.kind === 'stale' ? '다시 맞추기' : '맞추기'}
                        accessibilityHint={`${wakeText}에 알람을 맞춰요`}
                        disabled={alarm.busy}
                        onPress={setAlarm}
                      />
                    </>
                  )}
                </View>
              ) : null}

              {/* 아기 공룡 — 숨쉬는 동안 안내와 같은 10초 주기로 부풀고 줄어든다. 한 번 더 하면 처음부터 다시 맞춘다.
                  밤 화면이라 늘 낮은 밝기로 둔다 */}
              <View testID="sleep-dino" style={{ alignItems: 'center', opacity: t.opacity.sleepDino }}>
                <Dino
                  key={runId}
                  mood={done ? 'asleep' : 'breathing'}
                  height={compact ? t.size.dinoCompact : t.size.dino}
                />
              </View>

              {/* 숨쉬기 안내 */}
              <View style={{ alignItems: 'center', gap: t.space.xs }}>
                <AppText variant="title" align="center" style={text}>
                  {step.phase === 'done' ? '잘 자요' : step.phase === 'in' ? '들이쉬어요' : '내쉬어요'}
                </AppText>
                {step.phase !== 'done' ? (
                  <AppText variant="label" align="center" style={muted}>
                    {`${step.breathsLeft}번 남았어요`}
                  </AppText>
                ) : null}
              </View>

              {/* 잠 소리 */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: t.space.sm }}>
                {SOUND_CHIPS.map(({ id, label }) => {
                  const selected = id === settings.sleepSound;
                  const stopped = selected && id !== 'off' && !sound.playing;
                  return (
                    <SleepChip
                      key={id}
                      label={label}
                      selected={selected}
                      lit={!stopped}
                      accessibilityHint={stopped ? '멈췄어요. 눌러서 다시 틀어요' : undefined}
                      onPress={() => pickSound(id)}
                    />
                  );
                })}
              </View>

              {/* 타이머 — 들어온 순간(또는 바꾼 순간)부터 잰다 */}
              <View style={{ flexDirection: 'row', justifyContent: 'center', gap: t.space.sm }}>
                {SLEEP_TIMER_OPTIONS.map((min) => (
                  <SleepChip
                    key={min}
                    label={`${min}분`}
                    selected={min === settings.sleepTimerMin}
                    accessibilityHint="이 시간이 지나면 소리가 천천히 꺼져요"
                    onPress={() => setSleepTimer(min)}
                  />
                ))}
              </View>
            </View>
          </ContentColumn>
        </ScrollView>
      </View>

      {/* 하단 고정 */}
      <ContentColumn>
        <View style={{ paddingHorizontal: t.space.lg, paddingTop: t.space.sm, paddingBottom: t.space.lg, gap: t.space.sm }}>
          {done ? <SleepButton accent label="한 번 더" onPress={again} /> : null}
          <SleepButton label="그만하기" onPress={() => router.back()} />
        </View>
      </ContentColumn>
    </SafeAreaView>
  );
}
