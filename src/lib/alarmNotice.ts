/**
 * 알람 버튼 옆 안내 — 순수 함수.
 * - alreadySet: 지금 기상 시각으로 이미 맞춰 둔 알람이 있다
 * - lastLabel: 시계 앱 방식일 때 "어제 맞춘 알람: 오전 7:55" (시계 앱에 쌓인 알람을 또 만들지 않게)
 */
import { differenceInCalendarDays, isSameMinute } from 'date-fns';

import { formatClock } from './timeFormat';

export type AlarmLogMethod = 'androidClock' | 'iosAlarmKit' | 'localNotification';

export interface AlarmLogInput {
  wakeAt: string;
  createdAt: string;
  method: AlarmLogMethod;
}

export interface AlarmNotice {
  alreadySet: boolean;
  lastLabel: string | null;
}

/** 이보다 오래된 기록은 안내하지 않는다 */
const LAST_LABEL_MAX_DAYS = 7;

export function alarmNotice({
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
}): AlarmNotice {
  const latest = [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  if (!latest) return { alreadySet: false, lastLabel: null };

  const latestWake = new Date(latest.wakeAt);
  const alreadySet = isSameMinute(latestWake, wakeAt) && wakeAt.getTime() > now.getTime();
  if (alreadySet || method !== 'androidClock') return { alreadySet, lastLabel: null };

  const days = differenceInCalendarDays(now, new Date(latest.createdAt));
  if (days > LAST_LABEL_MAX_DAYS) return { alreadySet, lastLabel: null };
  const when = days === 0 ? '오늘' : days === 1 ? '어제' : `${days}일 전`;
  return { alreadySet, lastLabel: `${when} 맞춘 알람: ${formatClock(latestWake, { use24h })}` };
}
