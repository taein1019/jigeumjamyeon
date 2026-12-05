/**
 * 메인 주 버튼 상태 — 순수 함수.
 *  none  : 맞춰 둔 알람이 없다 → "오전 7:55에 깨워주세요"
 *  set   : 지금 기상 시각으로 맞춰져 있다 → "알람 켜짐 · 오전 7:55"
 *  stale : 맞춘 뒤 출발·준비 시간이 바뀌어 기상 시각이 달라졌다 → "오전 8:10으로 다시 맞추기"
 * 아직 울리지 않았고(기상 시각이 지금 이후) 끄지 않은 가장 최근 기록만 본다.
 * lastLabel: 안드로이드 시계 앱 방식일 때 "어제 맞춘 알람: 오전 7:55" (앱이 지울 수 없어 중복 안내용)
 */
import { differenceInCalendarDays, isSameMinute } from 'date-fns';

import { formatClock } from './timeFormat';

export type AlarmLogMethod = 'androidClock' | 'iosAlarmKit' | 'localNotification';

export interface AlarmLogInput {
  id: string;
  wakeAt: string;
  createdAt: string;
  method: AlarmLogMethod;
  cancelledAt?: string;
}

export type AlarmState =
  | { kind: 'none'; lastLabel: string | null }
  | { kind: 'set'; log: AlarmLogInput; lastLabel: null }
  | { kind: 'stale'; log: AlarmLogInput; lastLabel: null };

const LAST_LABEL_MAX_DAYS = 7;

export function getAlarmState({
  logs,
  now,
  wakeAt,
  use24h,
  method,
}: {
  logs: AlarmLogInput[];
  now: Date;
  wakeAt: Date;
  use24h: boolean;
  method: AlarmLogMethod;
}): AlarmState {
  const latest = [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (latest && !latest.cancelledAt && new Date(latest.wakeAt).getTime() > now.getTime()) {
    return isSameMinute(new Date(latest.wakeAt), wakeAt)
      ? { kind: 'set', log: latest, lastLabel: null }
      : { kind: 'stale', log: latest, lastLabel: null };
  }
  return { kind: 'none', lastLabel: lastClockAppLabel(latest, now, use24h, method) };
}

function lastClockAppLabel(
  latest: AlarmLogInput | undefined,
  now: Date,
  use24h: boolean,
  method: AlarmLogMethod,
): string | null {
  if (!latest || method !== 'androidClock' || latest.method !== 'androidClock') return null;
  const days = differenceInCalendarDays(now, new Date(latest.createdAt));
  if (days > LAST_LABEL_MAX_DAYS) return null;
  const when = days === 0 ? '오늘' : days === 1 ? '어제' : `${days}일 전`;
  return `${when} 맞춘 알람: ${formatClock(new Date(latest.wakeAt), { use24h })}`;
}

/**
 * 쉬는 날 아침에 남아 있는 알람 — 가장 최근 기록이 끄지 않았고
 * 아직 울리기 전(now < wakeAt)이며 쉬는 날 낮 12시 전에 울리면 그 기록.
 * (쉬는 날로 바꾸기 전에 맞춘 알람이라 앱이 모르게 남을 수 있다)
 */
export function restAlarmLog(logs: AlarmLogInput[], now: Date, restDate: string): AlarmLogInput | null {
  const latest = [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (!latest || latest.cancelledAt) return null;
  const [y, m, d] = restDate.split('-').map(Number);
  const noon = new Date(y, m - 1, d, 12).getTime();
  const wake = new Date(latest.wakeAt).getTime();
  return wake > now.getTime() && wake < noon ? latest : null;
}
