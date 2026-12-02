import { WakeAlarm } from '@modules/wake-alarm';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import type { AlarmMethod } from '@/store/types';

import { getNotificationPermission } from '../notifications/permission';

export type AlarmPermission = 'ok' | 'denied';

/** 묻지 않고 지금 상태만 확인한다 (요청은 사용자가 버튼을 눌렀을 때만). */
export async function checkAlarmPermission(method: AlarmMethod): Promise<AlarmPermission> {
  if (method === 'androidClock') return 'ok';
  if (method === 'iosAlarmKit' && WakeAlarm?.isAvailable()) {
    return WakeAlarm.getAuthorizationState() === 'denied' ? 'denied' : 'ok';
  }
  return (await getNotificationPermission()) === 'denied' ? 'denied' : 'ok';
}

/** 알람 권한이 꺼져 있는지. 앱으로 돌아올 때마다 다시 확인한다 (설정에서 켜고 돌아온 경우). */
export function useAlarmPermission(method: AlarmMethod): AlarmPermission {
  const [state, setState] = useState<AlarmPermission>('ok');

  useEffect(() => {
    let alive = true;
    const check = () => {
      checkAlarmPermission(method)
        .then((s) => alive && setState(s))
        .catch(() => {});
    };
    check();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => {
      alive = false;
      sub.remove();
    };
  }, [method]);

  return state;
}

/** 첫 실행 안내에서: 시스템 알람(AlarmKit) 권한을 아직 묻지 않았으면 묻는다. */
export async function requestAlarmPermission(method: AlarmMethod): Promise<void> {
  if (method !== 'iosAlarmKit' || !WakeAlarm?.isAvailable()) return;
  if (WakeAlarm.getAuthorizationState() === 'notDetermined') await WakeAlarm.requestAuthorization();
}
