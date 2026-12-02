/**
 * 「지금 자면」 시간 계산 — 순수 함수 모음.
 * React·React Native·저장소에 의존하지 않는다. (UI와 분리, 단위 테스트 대상)
 *
 * 시각 처리 원칙
 * - 출발 시각은 "시:분" 벽시계 값 → 기기 로컬 타임존에서 해석한다.
 * - 이후의 빼기·더하기는 실제 경과 시간(ms)으로 한다. 서머타임이 있는 지역에서도
 *   "실제로 잘 수 있는 시간"이 정확히 나온다.
 * - 모든 계산은 분 단위. now의 초·밀리초는 버린다.
 */
import { addDays, addMinutes, differenceInMinutes, isSameDay, set, startOfMinute, subMinutes } from 'date-fns';

export interface PrepItemInput {
  id: string;
  name: string;
  minutes: number;
  enabled: boolean;
}

export interface CalcInput {
  /** 현재 시각 (테스트용으로 주입) */
  now: Date;
  /** 나가야 하는 시각 — resolveDepartAt으로 만든 값 */
  departAt: Date;
  prepItems: PrepItemInput[];
  /** 여유 시간 (기본 0) */
  bufferMin: number;
  /** 잠드는 데 걸리는 시간 (기본 15) */
  fallAsleepMin: number;
  /** 목표 수면 시간 (기본 450 = 7시간 30분) */
  targetSleepMin: number;
  /** 90분 주기 추천 */
  cycleMode: boolean;
  /** 사용자가 직접 정한 기상 시각 (resolveWakeAt 결과). 없으면 출발 − 준비로 계산 */
  wakeAt?: Date;
}

export type CalcStatus = 'ok' | 'bedPassed' | 'tooShort' | 'wakePassed';
export type DepartDay = 'today' | 'tomorrow';

export interface CycleOption {
  bedAt: Date;
  cycles: number;
  sleepMin: number;
}

export interface CalcResult {
  prepTotalMin: number;
  departAt: Date;
  departDay: DepartDay;
  wakeAt: Date;
  /** 출발 − 준비로 계산한 기상 시각 (직접 정하지 않았으면 wakeAt과 같음) */
  autoWakeAt: Date;
  /** 기상 시각을 직접 정했는지 */
  wakeFixed: boolean;
  /** 직접 정한 기상 시각에서 준비하고 남는 분. 음수 = 모자람. 자동이면 0 */
  spareMin: number;
  /** 지금 자면 잘 수 있는 시간. 음수는 0으로 고정 */
  sleepNowMin: number;
  /** 이 시각에 누워야 목표 수면을 채움 */
  bedAt: Date;
  /** 음수 = 이미 지남 */
  untilBedMin: number;
  /** wakePassed일 때 "지금 준비 시작해도 n분 늦어요"의 n. 그 외 0 */
  lateMin: number;
  status: CalcStatus;
  /** cycleMode일 때만 존재. 긴 것부터 */
  cycleOptions?: CycleOption[];
}

export const TOO_SHORT_MIN = 180;
/** 직접 정하는 기상 시각은 출발 전 12시간 안에서만 */
export const MAX_WAKE_LEAD_MIN = 12 * 60;
export const CYCLE_MIN = 90;
export const CYCLE_COUNTS = [6, 5, 4, 3] as const;

const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** 'HH:mm' (00:00~23:59, 두 자리) → 시·분 */
export function parseHHmm(value: string): { hours: number; minutes: number } {
  const m = HHMM.exec(value);
  if (!m) throw new Error(`시각 형식이 잘못됐어요: "${value}" (HH:mm)`);
  return { hours: Number(m[1]), minutes: Number(m[2]) };
}

/** Date의 로컬 시:분 → 'HH:mm' */
export function toHHmm(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** 'HH:mm' → 기준일(기본 오늘)의 그 시각. 타임피커 초기값용 */
export function hhmmToDate(value: string, base: Date = new Date()): Date {
  const { hours, minutes } = parseHHmm(value);
  return set(base, { hours, minutes, seconds: 0, milliseconds: 0 });
}

/**
 * 지금 이후 가장 먼저 오는 그 시:분.
 * 지금과 같은 분이면 이미 지난 것으로 보고 다음 날로 넘긴다.
 */
export function resolveDepartAt(now: Date, departTime: string): { departAt: Date; departDay: DepartDay } {
  const { hours, minutes } = parseHHmm(departTime);
  const nowMin = startOfMinute(now);
  let departAt = set(nowMin, { hours, minutes, seconds: 0, milliseconds: 0 });
  if (departAt.getTime() <= nowMin.getTime()) departAt = addDays(departAt, 1);
  return { departAt, departDay: isSameDay(departAt, nowMin) ? 'today' : 'tomorrow' };
}

export type WakeResolution = { wakeAt: Date } | { problem: 'past' | 'tooFar' };

/**
 * 직접 고른 기상 시:분 → 출발 시각 이전(같은 시각 포함) 가장 가까운 그 시각.
 * 지금보다 이르거나 같으면 past, 출발보다 12시간 넘게 앞서면 tooFar.
 */
export function resolveWakeAt(now: Date, departAt: Date, wakeTime: string): WakeResolution {
  const { hours, minutes } = parseHHmm(wakeTime);
  const depart = startOfMinute(departAt);
  let wakeAt = set(depart, { hours, minutes, seconds: 0, milliseconds: 0 });
  if (wakeAt.getTime() > depart.getTime()) wakeAt = addDays(wakeAt, -1);
  if (wakeAt.getTime() <= startOfMinute(now).getTime()) return { problem: 'past' };
  if (differenceInMinutes(depart, wakeAt) > MAX_WAKE_LEAD_MIN) return { problem: 'tooFar' };
  return { wakeAt };
}

function assertMinutes(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${name}는 0 이상의 숫자여야 해요: ${value}`);
  }
}

export function computeSleep(input: CalcInput): CalcResult {
  const { prepItems, bufferMin, fallAsleepMin, targetSleepMin, cycleMode } = input;
  assertMinutes('bufferMin', bufferMin);
  assertMinutes('fallAsleepMin', fallAsleepMin);
  assertMinutes('targetSleepMin', targetSleepMin);
  prepItems.forEach((i) => assertMinutes(`prepItems[${i.id}].minutes`, i.minutes));

  const now = startOfMinute(input.now);
  const departAt = startOfMinute(input.departAt);

  const prepTotalMin = prepItems.reduce((sum, i) => (i.enabled ? sum + i.minutes : sum), 0) + bufferMin;
  const autoWakeAt = subMinutes(departAt, prepTotalMin);
  const wakeFixed = input.wakeAt !== undefined;
  const wakeAt = wakeFixed ? startOfMinute(input.wakeAt!) : autoWakeAt;
  const spareMin = differenceInMinutes(autoWakeAt, wakeAt);
  const rawSleepNow = differenceInMinutes(wakeAt, addMinutes(now, fallAsleepMin));
  const bedAt = subMinutes(wakeAt, targetSleepMin + fallAsleepMin);
  const untilBedMin = differenceInMinutes(bedAt, now);
  const lateMin = Math.max(0, differenceInMinutes(now, wakeAt));

  let status: CalcStatus;
  if (lateMin > 0) status = 'wakePassed';
  else if (rawSleepNow < TOO_SHORT_MIN) status = 'tooShort';
  else if (untilBedMin < 0) status = 'bedPassed';
  else status = 'ok';

  const result: CalcResult = {
    prepTotalMin,
    departAt,
    departDay: isSameDay(departAt, now) ? 'today' : 'tomorrow',
    wakeAt,
    autoWakeAt,
    wakeFixed,
    spareMin,
    sleepNowMin: Math.max(0, rawSleepNow),
    bedAt,
    untilBedMin,
    lateMin,
    status,
  };

  if (cycleMode) {
    result.cycleOptions =
      status === 'wakePassed' ? [] : buildCycleOptions(now, wakeAt, fallAsleepMin);
  }
  return result;
}

/** 기상 − 잠들기 − 90분 × k (k = 6,5,4,3) 중 지금 이후인 것, 긴 것부터 */
export function buildCycleOptions(now: Date, wakeAt: Date, fallAsleepMin: number): CycleOption[] {
  return CYCLE_COUNTS.map((cycles) => {
    const sleepMin = CYCLE_MIN * cycles;
    return { cycles, sleepMin, bedAt: subMinutes(wakeAt, fallAsleepMin + sleepMin) };
  }).filter((o) => o.bedAt.getTime() >= now.getTime());
}
