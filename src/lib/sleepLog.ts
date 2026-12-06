import { addDays, differenceInMinutes, startOfWeek } from 'date-fns';

import type { AlarmLog, SleepLogEntry } from '@/store/types';

import { toDateKey } from './night';
import { formatDuration } from './timeFormat';

/** 기록은 오늘 − 55일까지(56일치)만 남긴다 */
export const SLEEP_LOG_KEEP_DAYS = 56;
/** 잠들기 모드 열림 시각은 최근 5개만 남긴다 */
export const SLEEP_OPEN_KEEP = 5;
export const MIN_SLEEP_MIN = 60;
export const MAX_SLEEP_MIN = 960;
/** 아침 카드는 04:00 ≤ 지금 < 12:00 에만 */
export const CARD_FROM_HOUR = 4;
export const CARD_UNTIL_HOUR = 12;
/** 평균이 목표와 이 분 이내로 다르면 "목표만큼" */
export const GOAL_TOLERANCE_MIN = 10;

/** 'yyyy-MM-dd' → 그날 자정(로컬) */
function keyToDate(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function atHour(day: Date, hour: number): Date {
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
}

/** 잠든 시각 후보: 키 D의 전날 18:00 ≤ t < D 06:00 범위에서 가장 늦은 잠들기 모드 열림 */
export function sleepCandidate(opens: string[], dateKey: string): Date | null {
  const day = keyToDate(dateKey);
  const from = atHour(addDays(day, -1), 18).getTime();
  const until = atHour(day, 6).getTime();
  let best: number | null = null;
  for (const o of opens) {
    const t = new Date(o).getTime();
    if (t >= from && t < until && (best === null || t > best)) best = t;
  }
  return best === null ? null : new Date(best);
}

/** 깬 시각 후보: 그날 지난 유효 알람 중 가장 나중에 맞춘 것의 wakeAt */
export function wakeCandidate(alarmLogs: AlarmLog[], dateKey: string, now: Date): Date | null {
  let best: AlarmLog | null = null;
  for (const log of alarmLogs) {
    if (log.cancelledAt) continue;
    const wake = new Date(log.wakeAt);
    if (toDateKey(wake) !== dateKey || wake.getTime() > now.getTime()) continue;
    if (!best || new Date(log.createdAt).getTime() > new Date(best.createdAt).getTime()) best = log;
  }
  return best ? new Date(best.wakeAt) : null;
}

export type EntryProblem = 'order' | 'range';

export function checkEntry(dateKey: string, sleptAt: Date, wokeAt: Date): EntryProblem | null {
  const day = keyToDate(dateKey);
  const sleptOk = sleptAt >= atHour(addDays(day, -1), 12) && sleptAt < atHour(day, 12);
  if (!sleptOk || toDateKey(wokeAt) !== dateKey || wokeAt <= sleptAt) return 'order';
  const min = differenceInMinutes(wokeAt, sleptAt);
  return min < MIN_SLEEP_MIN || min > MAX_SLEEP_MIN ? 'range' : null;
}

/** 잔 시간(분). 건너뛰기는 null */
export function sleptMinutes(e: SleepLogEntry): number | null {
  if ('skipped' in e) return null;
  return differenceInMinutes(new Date(e.wokeAt), new Date(e.sleptAt));
}

export type MorningCard =
  | { kind: 'confirm'; dateKey: string; sleptAt: Date; wokeAt: Date }
  | { kind: 'ask'; dateKey: string; sleptAt: Date | null; wokeAt: Date | null };

export function morningCard(
  now: Date,
  logs: SleepLogEntry[],
  opens: string[],
  alarmLogs: AlarmLog[],
): MorningCard | null {
  const hour = now.getHours();
  if (hour < CARD_FROM_HOUR || hour >= CARD_UNTIL_HOUR) return null;
  const dateKey = toDateKey(now);
  if (logs.some((l) => l.date === dateKey)) return null;
  const sleptAt = sleepCandidate(opens, dateKey);
  const wokeAt = wakeCandidate(alarmLogs, dateKey, now);
  if (sleptAt && wokeAt && checkEntry(dateKey, sleptAt, wokeAt) === null) {
    return { kind: 'confirm', dateKey, sleptAt, wokeAt };
  }
  return { kind: 'ask', dateKey, sleptAt, wokeAt };
}

/** 그 주 월요일의 키 */
export function weekStartKey(d: Date): string {
  return toDateKey(startOfWeek(d, { weekStartsOn: 1 }));
}

export function addWeeks(weekStart: string, n: number): string {
  return toDateKey(addDays(keyToDate(weekStart), n * 7));
}

export type WeekDay = {
  dateKey: string;
  /** Date.getDay()와 같은 값 (0 = 일요일) */
  weekday: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  minutes: number | null;
  future: boolean;
};

export type WeekSummary = {
  weekStart: string;
  /** 월 → 일 */
  days: WeekDay[];
  avgMin: number | null;
  goal: 'short' | 'met' | 'over' | null;
  /** |평균 − 목표| */
  diffMin: number;
};

export function weekSummary(logs: SleepLogEntry[], weekStart: string, targetMin: number, now: Date): WeekSummary {
  const start = keyToDate(weekStart);
  const todayKey = toDateKey(now);
  const days: WeekDay[] = [];
  for (let i = 0; i < 7; i++) {
    const day = addDays(start, i);
    const dateKey = toDateKey(day);
    const entry = logs.find((l) => l.date === dateKey);
    days.push({
      dateKey,
      weekday: day.getDay() as WeekDay['weekday'],
      minutes: entry ? sleptMinutes(entry) : null,
      future: dateKey > todayKey,
    });
  }
  const mins = days.flatMap((x) => (x.minutes === null ? [] : [x.minutes]));
  if (mins.length === 0) return { weekStart, days, avgMin: null, goal: null, diffMin: 0 };
  const avgMin = Math.round(mins.reduce((a, b) => a + b, 0) / mins.length);
  const diffMin = Math.abs(avgMin - targetMin);
  const goal = diffMin <= GOAL_TOLERANCE_MIN ? 'met' : avgMin < targetMin ? 'short' : 'over';
  return { weekStart, days, avgMin, goal, diffMin };
}

/** 오늘 − 55일(포함)보다 오래된 기록을 지운다 */
export function pruneLogs(logs: SleepLogEntry[], now: Date): SleepLogEntry[] {
  const oldest = toDateKey(addDays(now, -(SLEEP_LOG_KEEP_DAYS - 1)));
  return logs.filter((l) => l.date >= oldest);
}

/** 같은 날짜는 교체하고, 오래된 기록을 지우고, 날짜 내림차순으로 돌려준다 */
export function upsertLog(logs: SleepLogEntry[], entry: SleepLogEntry, now: Date): SleepLogEntry[] {
  return pruneLogs([...logs.filter((l) => l.date !== entry.date), entry], now).sort((a, b) =>
    a.date < b.date ? 1 : a.date > b.date ? -1 : 0,
  );
}

export function weekTitle(weekStart: string, now: Date): string {
  const start = keyToDate(weekStart);
  const end = addDays(start, 6);
  const startText = `${start.getMonth() + 1}월 ${start.getDate()}일`;
  const endText =
    end.getMonth() === start.getMonth() ? `${end.getDate()}일` : `${end.getMonth() + 1}월 ${end.getDate()}일`;
  const range = `${startText}~${endText}`;
  return weekStartKey(now) === weekStart ? `이번 주 (${range})` : range;
}

export function goalText(s: WeekSummary): string {
  if (s.avgMin === null || s.goal === null) return '이 주에는 기록이 없어요';
  const avg = `평균 ${formatDuration(s.avgMin)}`;
  if (s.goal === 'met') return `${avg} · 목표만큼 잤어요`;
  const diff = formatDuration(s.diffMin);
  return s.goal === 'short' ? `${avg} · 목표보다 ${diff} 짧아요` : `${avg} · 목표보다 ${diff} 더 잤어요`;
}
