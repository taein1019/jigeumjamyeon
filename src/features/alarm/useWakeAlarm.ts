import { useMemo, useState } from 'react';
import { AccessibilityInfo, Alert, Linking } from 'react-native';

import { useToast } from '@/components';
import { getAlarmState, type AlarmState } from '@/lib/alarmState';
import { createId } from '@/lib/id';
import type { CalcResult } from '@/lib/sleepCalc';
import { formatClock, formatDuration } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';

import { canCancelAlarm, cancelWakeAlarm, setWakeAlarm, type AlarmFailure } from './wakeAlarm';

export const PERMISSION_GUIDE = {
  title: '알람 권한이 꺼져 있어 깨워드릴 수 없어요',
  body: '기기 설정에서 「지금 자면」의 알람과 알림을 켜 주세요.',
};

const FAILURE_TEXT: Record<AlarmFailure, { title: string; body: string }> = {
  alarmPermissionDenied: PERMISSION_GUIDE,
  notificationPermissionDenied: PERMISSION_GUIDE,
};

export function showPermissionGuide(): void {
  Alert.alert(PERMISSION_GUIDE.title, PERMISSION_GUIDE.body, [
    { text: '닫기', style: 'cancel' },
    { text: '설정에서 켜기', onPress: () => Linking.openSettings() },
  ]);
}

export interface WakeAlarmOptions {
  /**
   * 토스트를 띄우지 않고 스크린리더에만 같은 문장을 읽어준다.
   * 잠들기 화면처럼 늘 어두운 화면에서 테마색(라이트면 흰색) 토스트가 밝게 뜨지 않게.
   */
  quiet?: boolean;
}

/** 쉬는 날(계산 결과 없음)에는 맞출 알람이 없다 */
const NO_ALARM: AlarmState = { kind: 'none', lastLabel: null };

/**
 * 메인 주 버튼: none(깨워주세요) / set(알람 켜짐 · 시각) / stale(다시 맞추기)
 * 맞추면 기록을 남기고 "오전 7:55에 깨워드릴게요" 토스트.
 * result가 null(쉬는 날)이면 늘 none이고 set은 아무것도 하지 않는다.
 */
export function useWakeAlarm(
  result: CalcResult | null,
  now: Date,
  prepTotalMin: number,
  { quiet = false }: WakeAlarmOptions = {},
) {
  const method = useAppStore((s) => s.settings.alarmMethod);
  const use24h = useAppStore((s) => s.settings.use24h);
  const logs = useAppStore((s) => s.alarmLogs);
  const addAlarmLog = useAppStore((s) => s.addAlarmLog);
  const cancelAlarmLog = useAppStore((s) => s.cancelAlarmLog);
  const showToast = useToast();
  const toast = quiet ? (message: string) => AccessibilityInfo.announceForAccessibility(message) : showToast;
  const [busy, setBusy] = useState(false);

  const wakeAt = result?.wakeAt ?? null;
  const wakeText = wakeAt ? formatClock(wakeAt, { use24h }) : '';
  const state = useMemo(
    () => (wakeAt ? getAlarmState({ logs, now, wakeAt, use24h, method }) : NO_ALARM),
    [logs, now, wakeAt, use24h, method],
  );

  const set = async () => {
    if (!result) return;
    setBusy(true);
    try {
      const res = await setWakeAlarm({
        wakeAt: result.wakeAt,
        body: `${formatClock(result.departAt, { use24h })}에 나가요. 준비에 ${formatDuration(prepTotalMin)} 걸려요`,
        method,
        previous: logs[0],
      });
      if (!res.ok) {
        const { title, body } = FAILURE_TEXT[res.reason];
        Alert.alert(title, body, [
          { text: '닫기', style: 'cancel' },
          { text: '설정에서 켜기', onPress: () => Linking.openSettings() },
        ]);
        return;
      }
      addAlarmLog({
        id: createId(),
        wakeAt: result.wakeAt.toISOString(),
        method: res.method,
        createdAt: new Date().toISOString(),
        externalIds: res.externalIds,
      });
      toast(res.fellBack ? `${wakeText}에 알림으로 깨워드릴게요` : `${wakeText}에 깨워드릴게요`);
    } finally {
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (state.kind === 'none') return;
    const log = logs.find((l) => l.id === state.log.id);
    if (!log || !(await cancelWakeAlarm(log))) return;
    cancelAlarmLog(log.id);
    toast('알람을 껐어요');
  };

  const setText = state.kind === 'none' ? wakeText : formatClock(new Date(state.log.wakeAt), { use24h });
  const label =
    state.kind === 'set'
      ? `알람 켜짐 · ${setText}`
      : state.kind === 'stale'
        ? `${wakeText}으로 다시 맞추기`
        : `${wakeText}에 깨워주세요`;

  return {
    kind: state.kind,
    label,
    lastLabel: state.lastLabel,
    canCancel: state.kind === 'set' && canCancelAlarm(state.log.method),
    busy,
    set,
    cancel,
    /** 이미 맞춘 알람을 다시 누르면 안심 문구만 */
    reassure: () => toast(`${setText}에 깨워드릴게요`),
  };
}
