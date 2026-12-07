/**
 * 계산 결과(CalcResult) → 메인 화면 문구. 순수 함수.
 * 큰 숫자 색·상태 알약·"자려면" 줄 색은 모두 getSleepTone 결과 하나(tone)로 정한다.
 */
import { addMinutes, differenceInMinutes, isSameMinute } from 'date-fns';

import { DAYTIME_LABEL, isDaytime } from './daytime';
import type { CalcResult } from './sleepCalc';
import { getSleepTone, type SleepTone } from './sleepTone';
import { formatClock, formatClockA11y, formatDuration } from './timeFormat';

export interface MainViewOptions {
  now: Date;
  targetSleepMin: number;
  fallAsleepMin: number;
  use24h: boolean;
  cycleMode: boolean;
}

export interface RowVM {
  label: string;
  value: string;
  a11y: string;
}

export interface MainViewModel {
  tone: SleepTone;
  /** "내일 오전 9:00에 나가요" */
  depart: { text: string; a11y: string };
  hero: { label: string; value: string; pill: string; a11y: string };
  /** 늦음 상태에서는 숨김 */
  wake: RowVM | null;
  /** 늦음 상태에서는 숨김. 낮(히어로가 누울 시각)에는 "목표 수면" 줄. 지난 경우 "30분 지났어요"(warn/danger 색) */
  bed: (RowVM & { tone: 'warn' | 'danger' | null }) | null;
  prep: RowVM;
  /** 기상 시각을 직접 정했을 때만: 준비하고 남는/모자라는 시간 */
  wakeNote?: { text: string; tone: 'muted' | 'warn' };
  /** 수면 주기 추천을 켰을 때만 */
  cycleHint?: string;
  /** 버튼 문구용 "오전 7:55" */
  wakeText: string;
}

const CYCLE_MIN = 90;
const MIN_CYCLES = 3;

/** 지금 잠들면 끝나는 90분 주기 중, 기상 시각 이전의 가장 늦은 시각 (3주기 미만이거나 딱 맞으면 null) */
export function cycleWakeHint(now: Date, wakeAt: Date, fallAsleepMin: number): Date | null {
  const sleepStart = addMinutes(now, fallAsleepMin);
  const cycles = Math.floor(differenceInMinutes(wakeAt, sleepStart) / CYCLE_MIN);
  if (cycles < MIN_CYCLES) return null;
  const end = addMinutes(sleepStart, cycles * CYCLE_MIN);
  return isSameMinute(end, wakeAt) ? null : end;
}

const PILL: Record<Exclude<SleepTone, 'warn'>, string> = {
  good: '충분히 잘 수 있어요',
  danger: '잠이 많이 부족해요. 바로 누워요',
  late: '준비 시간이 출발까지 남은 시간보다 길어요',
};

function wakeNote(spareMin: number): NonNullable<MainViewModel['wakeNote']> {
  if (spareMin < 0) return { text: `직접 정했어요 · 준비 시간이 ${formatDuration(-spareMin)} 모자라요`, tone: 'warn' };
  if (spareMin === 0) return { text: '직접 정했어요 · 준비 시간에 딱 맞아요', tone: 'muted' };
  return { text: `직접 정했어요 · 준비하고 ${formatDuration(spareMin)} 남아요`, tone: 'muted' };
}

export function buildMainViewModel(r: CalcResult, o: MainViewOptions): MainViewModel {
  const clock = (d: Date) => formatClock(d, { use24h: o.use24h });
  const late = r.status === 'wakePassed';
  const daytime = isDaytime(r);
  const tone = getSleepTone(r.sleepNowMin, o.targetSleepMin, late);
  const dayWord = r.departDay === 'today' ? '오늘' : '내일';

  const depart = {
    text: `${dayWord} ${clock(r.departAt)}에 나가요`,
    a11y: `나가는 시간, ${dayWord} ${formatClockA11y(r.departAt)}`,
  };
  const prepValue = formatDuration(r.prepTotalMin);
  const prep = { label: '준비 시간', value: prepValue, a11y: `준비 시간, ${prepValue}` };

  const pill = daytime
    ? `${formatDuration(o.targetSleepMin)} 자려면 이때 누워요`
    : tone === 'warn'
      ? `목표보다 ${formatDuration(o.targetSleepMin - r.sleepNowMin)} 짧아요. 지금 누우면 좋아요`
      : PILL[tone];
  const heroValue = late
    ? `${formatDuration(r.lateMin)} 늦어요`
    : daytime
      ? clock(r.bedAt)
      : formatDuration(r.sleepNowMin);
  // 낮에는 "지금 자면 20시간"이 뜻이 없으므로 누울 시각을 크게 보여 준다
  const hero = {
    label: daytime ? DAYTIME_LABEL : '지금 자면',
    value: heroValue,
    pill,
    a11y: late
      ? `${heroValue}. ${pill}`
      : daytime
        ? `${DAYTIME_LABEL}, ${formatClockA11y(r.bedAt)}. ${pill}`
        : `지금 자면 ${heroValue} 잘 수 있어요. ${pill}`,
  };

  if (late) {
    return { tone, depart, hero, wake: null, bed: null, prep, wakeText: clock(r.wakeAt) };
  }

  const wake = {
    label: '일어날 시간',
    value: clock(r.wakeAt),
    a11y: `일어날 시간, ${formatClockA11y(r.wakeAt)}${r.wakeFixed ? ', 직접 정한 시간' : ''}`,
  };

  const bedLabel = `${formatDuration(o.targetSleepMin)} 자려면`;
  // 낮에는 히어로가 이미 누울 시각이라, 같은 자리(목표 수면 시트로 가는 줄)에 목표 수면만 보여 준다
  const targetText = formatDuration(o.targetSleepMin);
  const bed = daytime
    ? { label: '목표 수면', value: targetText, tone: null, a11y: `목표 수면, ${targetText}` }
    : r.untilBedMin >= 0
      ? {
          label: bedLabel,
          value: `${clock(r.bedAt)}까지 누워요`,
          tone: null,
          a11y: `${bedLabel}, ${formatClockA11y(r.bedAt)}까지 누워요`,
        }
      : {
          label: bedLabel,
          value: `${formatDuration(-r.untilBedMin)} 지났어요`,
          tone: tone === 'danger' ? ('danger' as const) : ('warn' as const),
          a11y: `${bedLabel}, ${formatDuration(-r.untilBedMin)} 지났어요`,
        };

  const vm: MainViewModel = { tone, depart, hero, wake, bed, prep, wakeText: clock(r.wakeAt) };
  if (r.wakeFixed) vm.wakeNote = wakeNote(r.spareMin);
  if (o.cycleMode && !daytime) {
    const hint = cycleWakeHint(o.now, r.wakeAt, o.fallAsleepMin);
    if (hint) vm.cycleHint = `수면 주기에 맞추면 ${clock(hint)}에 일어나는 게 개운해요`;
  }
  return vm;
}
