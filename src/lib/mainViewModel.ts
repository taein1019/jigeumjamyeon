/**
 * 계산 결과(CalcResult) → 메인 화면 문구. 순수 함수.
 * 화면 컴포넌트는 이 결과를 그대로 그리기만 한다.
 */
import type { CalcResult } from './sleepCalc';
import { sleepTone, type SleepTone } from './sleepTone';
import {
  departDayLabel,
  formatClock,
  formatClockA11y,
  formatDuration,
  formatDurationShort,
} from './timeFormat';

export interface MainViewOptions {
  targetSleepMin: number;
  use24h: boolean;
}

interface DepartVM {
  question: string;
  time: string;
  sub: string;
  a11y: string;
}

export interface CycleChipVM {
  key: string;
  label: string;
  a11y: string;
  /** 칩을 누르면 목표 수면을 이 값으로 맞춘다 */
  sleepMin: number;
}

export interface ResultVM {
  kind: 'result';
  depart: DepartVM;
  sleepNow: { value: string; tone: SleepTone; caption: string; a11y: string };
  wake: { value: string; caption: string; a11y: string };
  bed: {
    label: string;
    value: string;
    suffix: string;
    caption: string;
    captionTone: 'muted' | 'warn';
    a11y: string;
  };
  alarmButton: { label: string };
  cycles?: CycleChipVM[];
}

export interface LateVM {
  kind: 'late';
  depart: DepartVM;
  message: string;
}

export type MainViewModel = ResultVM | LateVM;

export function buildMainViewModel(r: CalcResult, { targetSleepMin, use24h }: MainViewOptions): MainViewModel {
  const clock = (d: Date) => formatClock(d, { use24h });
  const dayWord = r.departDay === 'today' ? '오늘' : '내일';

  const depart: DepartVM = {
    question: `${dayWord} 몇 시에 나가요?`,
    time: clock(r.departAt),
    sub: departDayLabel(r.departDay),
    a11y: `나가는 시간, ${dayWord} ${formatClockA11y(r.departAt)}`,
  };

  if (r.status === 'wakePassed') {
    return { kind: 'late', depart, message: `지금 준비 시작해도 ${formatDuration(r.lateMin)} 늦어요` };
  }

  const sleepValue = formatDuration(r.sleepNowMin);
  let sleepCaption: string;
  if (r.status === 'tooShort') sleepCaption = '3시간도 못 자요 · 지금 바로 누워요';
  else if (r.status === 'bedPassed')
    sleepCaption = `목표보다 ${formatDuration(targetSleepMin - r.sleepNowMin)} 적어요 · 지금 바로 누워요`;
  else sleepCaption = '잘 수 있어요';

  const prepCaption = `준비 ${formatDuration(r.prepTotalMin)}`;
  const bedLabel = `${formatDuration(targetSleepMin)} 자려면`;
  const bedSuffix = '까지 누워야 해요';
  let bedCaption: string;
  if (r.untilBedMin > 0) bedCaption = `${formatDuration(r.untilBedMin)} 남았어요`;
  else if (r.untilBedMin === 0) bedCaption = '지금 누우면 딱 맞아요';
  else bedCaption = `${formatDuration(-r.untilBedMin)} 지났어요`;

  const vm: ResultVM = {
    kind: 'result',
    depart,
    sleepNow: {
      value: sleepValue,
      tone: sleepTone(r.sleepNowMin),
      caption: sleepCaption,
      a11y: `지금 자면 ${sleepValue} ${r.status === 'ok' ? '잘 수 있어요' : `잘 수 있어요. ${sleepCaption}`}`,
    },
    wake: {
      value: clock(r.wakeAt),
      caption: prepCaption,
      a11y: `일어날 시간 ${formatClockA11y(r.wakeAt)}, ${prepCaption}`,
    },
    bed: {
      label: bedLabel,
      value: clock(r.bedAt),
      suffix: bedSuffix,
      caption: bedCaption,
      captionTone: r.untilBedMin < 0 ? 'warn' : 'muted',
      a11y: `${bedLabel} ${formatClockA11y(r.bedAt)}${bedSuffix}. ${bedCaption}`,
    },
    alarmButton: { label: `${clock(r.wakeAt)} 알람 맞추기` },
  };

  if (r.cycleOptions) {
    vm.cycles = r.cycleOptions.map((o) => ({
      key: String(o.cycles),
      label: `${clock(o.bedAt)} · ${o.cycles}주기 ${formatDurationShort(o.sleepMin)}`,
      a11y: `${formatClockA11y(o.bedAt)}에 누우면 ${o.cycles}주기, ${formatDuration(o.sleepMin)}`,
      sleepMin: o.sleepMin,
    }));
  }
  return vm;
}
