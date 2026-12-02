import { useMemo, useState } from 'react';
import { Alert, Linking } from 'react-native';

import { useToast } from '@/components';
import { alarmNotice } from '@/lib/alarmNotice';
import { createId } from '@/lib/id';
import type { CalcResult } from '@/lib/sleepCalc';
import { formatClock } from '@/lib/timeFormat';
import { useAppStore } from '@/store/useAppStore';

import { setWakeAlarm, type AlarmFailure } from './wakeAlarm';

const FAILURE_TEXT: Record<AlarmFailure, { title: string; body: string }> = {
  alarmPermissionDenied: {
    title: '알람 권한이 꺼져 있어요',
    body: '기기 설정에서 「지금 자면」의 알람을 허용해 주세요.',
  },
  notificationPermissionDenied: {
    title: '알림이 꺼져 있어요',
    body: '알림으로 깨워드리려면 기기 설정에서 알림을 켜 주세요.',
  },
};

/** 메인 화면 "오전 7:55 알람 맞추기" 버튼 */
export function useWakeAlarm(result: CalcResult, now: Date) {
  const method = useAppStore((s) => s.settings.alarmMethod);
  const use24h = useAppStore((s) => s.settings.use24h);
  const logs = useAppStore((s) => s.alarmLogs);
  const addAlarmLog = useAppStore((s) => s.addAlarmLog);
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const wakeText = formatClock(result.wakeAt, { use24h });
  const notice = useMemo(
    () => alarmNotice({ logs, now, wakeAt: result.wakeAt, use24h, method }),
    [logs, now, result.wakeAt, use24h, method],
  );

  const run = async () => {
    setBusy(true);
    try {
      const res = await setWakeAlarm({
        wakeAt: result.wakeAt,
        body: `${formatClock(result.departAt, { use24h })} 출발이에요`,
        method,
        previous: logs[0],
      });
      if (!res.ok) {
        const { title, body } = FAILURE_TEXT[res.reason];
        Alert.alert(title, body, [
          { text: '닫기', style: 'cancel' },
          { text: '설정 열기', onPress: () => Linking.openSettings() },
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
      toast(res.fellBack ? `${wakeText} 알람을 알림으로 맞췄어요` : `${wakeText} 알람을 맞췄어요`);
    } finally {
      setBusy(false);
    }
  };

  const press = () => {
    if (!notice.alreadySet) {
      run();
      return;
    }
    Alert.alert(
      '이미 맞춘 알람이 있어요',
      method === 'androidClock'
        ? `${wakeText} 알람이 시계 앱에 이미 있어요. 또 맞추면 같은 알람이 하나 더 생겨요.`
        : `${wakeText} 알람이 이미 있어요. 다시 맞출까요?`,
      [
        { text: '취소', style: 'cancel' },
        { text: '다시 맞추기', onPress: run },
      ],
    );
  };

  return {
    label: notice.alreadySet ? `${wakeText} 알람 맞춰져 있어요` : `${wakeText} 알람 맞추기`,
    alreadySet: notice.alreadySet,
    lastLabel: notice.lastLabel,
    busy,
    press,
  };
}
