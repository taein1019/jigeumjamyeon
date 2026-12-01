/**
 * 취침 알림 계획 — 순수 함수. 언제, 무슨 문구로 알릴지만 정한다 (예약은 features/reminder).
 */
import { addMinutes, differenceInMinutes, subMinutes } from 'date-fns';

import type { CalcResult } from './sleepCalc';
import { formatClock, formatDuration } from './timeFormat';

export interface ReminderPlan {
  fireAt: Date;
  title: string;
  body: string;
  /** 같은 키면 다시 예약할 필요가 없다 */
  key: string;
}

interface PlanInput {
  now: Date;
  result: CalcResult;
  fallAsleepMin: number;
  /** null = 끔. 0 = 자야 할 시각 정각 */
  reminderMin: number | null;
  use24h: boolean;
}

export function planBedtimeReminder({ now, result, fallAsleepMin, reminderMin, use24h }: PlanInput): ReminderPlan | null {
  if (reminderMin === null || result.status === 'wakePassed') return null;

  const fireAt = subMinutes(result.bedAt, reminderMin);
  if (fireAt.getTime() <= now.getTime()) return null;

  // 알림이 울리는 그 순간에 누우면 잘 수 있는 시간
  const sleepMin = differenceInMinutes(result.wakeAt, addMinutes(fireAt, fallAsleepMin));
  const title = reminderMin === 0 ? '잘 시간이에요' : `${reminderMin}분 뒤 잘 시간이에요`;
  const body = `지금 자면 ${formatDuration(sleepMin)} 잘 수 있어요 · ${formatClock(result.wakeAt, { use24h })} 기상`;

  return { fireAt, title, body, key: `${fireAt.getTime()}|${title}|${body}` };
}
