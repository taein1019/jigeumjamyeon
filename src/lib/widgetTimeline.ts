import { set } from 'date-fns';

import type { PersistedState } from '@/store/types';

import { currentNight } from './currentNight';
import { DAYTIME_LABEL, isDaytime } from './daytime';
import { REST_DAY_CUTOFF_HOUR, type NightPlan } from './night';
import { calcNightResult } from './nightResult';
import { dinoMood, type DinoMood } from './dinoMood';
import { getSleepTone, toneColor } from './sleepTone';
import { formatClock, formatDuration } from './timeFormat';
import { widgetDinoUri } from './widgetDino';

export type WidgetTone = 'good' | 'warn' | 'danger' | 'rest' | 'none';

export interface WidgetProps {
  kind: 'work' | 'rest' | 'none';
  tone: WidgetTone;
  title: string;
  big: string;
  sub: string;
  rect1: string;
  rect2: string;
  inline: string;
  bed: string;
  wake: string;
  /** 이 값이 보여 주는 밤의 날짜 키 (yyyy-MM-dd). none이면 '' */
  nightDate: string;
  /**
   * 이 값이 보여 주는 밤이 끝나는 시각(ISO). 출근이면 그 밤의 기상 시각, 쉬는 날이면 그 날짜 12:00.
   * none이면 ''. Android 위젯이 이 시각부터 "지난 값" 안내를 보여 준다.
   */
  staleAt: string;
  /** 위젯 공룡 그림 파일 URI. 그림 폴더를 모르거나 아직 복사 전이면 '' */
  dinoImage: string;
}

export const WIDGET_STEP_MIN = 5;
/** 24시간 뒤부터는 10분 간격 */
const WIDGET_FAR_STEP_MIN = 10;
/** 5분 간격으로 채우는 범위 */
const WIDGET_NEAR_HOURS = 24;
/** 시간표 전체 길이. WidgetKit은 마지막 칸을 계속 보여 주므로 앱을 사흘 안 열어도 맞는 값이 나온다 */
const WIDGET_HORIZON_HOURS = 72;

type WidgetState = Pick<PersistedState, 'presets' | 'settings' | 'lastInput' | 'sleepLogs'>;

const NO_DATA = '앱을 열어 나가는 시간을 정해요';
const REST_BIG = '내일은 쉬는 날이에요';
const REST_SUB = '푹 자요';
const REST_INLINE = '내일은 쉬는 날';
const STALE = '앱을 열어 오늘 밤을 확인해요';
const TITLE = '지금 자면';

/** 모든 칸이 같은 문장인 값 (kind none). 부를 때마다 새 객체 */
function messageProps(text: string): WidgetProps {
  return {
    kind: 'none',
    tone: 'none',
    title: text,
    big: text,
    sub: text,
    rect1: text,
    rect2: text,
    inline: text,
    bed: text,
    wake: text,
    nightDate: '',
    staleAt: '',
    dinoImage: '',
  };
}

/** 데이터가 없을 때(온보딩 전). 위젯의 initialProps도 이 값이다. 고칠 수 없게 얼려 둔다 */
export const WIDGET_NONE_PROPS: Readonly<WidgetProps> = Object.freeze(messageProps(NO_DATA));
/** 시간표가 끝난 뒤 보이는 값: 숫자 없이 앱을 열라는 안내 */
export const WIDGET_STALE_PROPS: Readonly<WidgetProps> = Object.freeze(messageProps(STALE));

/** 쉬는 날 밤이 끝나는 시각: 그 날짜 12:00 */
function restNightEnd(date: string): Date {
  return set(new Date(date + 'T00:00'), { hours: REST_DAY_CUTOFF_HOUR, minutes: 0, seconds: 0, milliseconds: 0 });
}

/** 앱과 같은 밤: 이미 일어난 아침(기상 시각이 지났거나 그날 기록이 있으면)은 다음 밤 */
function nightOf(at: Date, state: WidgetState): NightPlan {
  return currentNight(at, state);
}

function resultOf(at: Date, night: NightPlan, state: WidgetState) {
  const preset = night.kind === 'work' ? (state.presets.find((p) => p.id === night.presetId) ?? null) : null;
  return calcNightResult(at, night, preset, state.settings, state.lastInput.targetSleepMin);
}

/** 그 시각에 위젯이 보여 줄 문구 전부. 앱(useSleepResult + 메인 화면)과 같은 계산을 쓴다 */
export function widgetPropsAt(at: Date, state: WidgetState, dinoDir = ''): WidgetProps {
  const dino = (mood: DinoMood) => widgetDinoUri(dinoDir, mood);
  if (!state.settings.onboardingDone) return { ...WIDGET_NONE_PROPS, dinoImage: dino('awake') };
  const night = nightOf(at, state);

  if (night.kind === 'rest') {
    return {
      kind: 'rest',
      tone: 'rest',
      title: TITLE,
      big: REST_BIG,
      sub: REST_SUB,
      rect1: REST_BIG,
      rect2: REST_SUB,
      inline: REST_INLINE,
      bed: REST_BIG,
      wake: REST_SUB,
      nightDate: night.date,
      staleAt: restNightEnd(night.date).toISOString(),
      dinoImage: dino('awake'),
    };
  }

  const r = resultOf(at, night, state);
  if (!r) return { ...WIDGET_NONE_PROPS, dinoImage: dino('awake') };

  const use24h = state.settings.use24h;
  const late = r.status === 'wakePassed';
  const lateText = `${formatDuration(r.lateMin)} 늦어요`;
  const dur = formatDuration(r.sleepNowMin);
  const wakeClock = `${formatClock(r.wakeAt, { use24h })} 기상`;
  const sleepMin = Math.max(0, Math.round(r.sleepNowMin));
  const hm = `${Math.floor(sleepMin / 60)}:${String(sleepMin % 60).padStart(2, '0')}`;
  const sleepTone = getSleepTone(r.sleepNowMin, state.lastInput.targetSleepMin, late);
  const tone = toneColor(sleepTone);
  const bedClock = formatClock(r.bedAt, { use24h });
  // 앱 히어로와 같은 규칙: 낮(누울 시각까지 3시간 넘게)에는 큰 시간 대신 누울 시각
  if (isDaytime(r)) {
    const bedLine = `${DAYTIME_LABEL} ${bedClock}`;
    return {
      kind: 'work',
      tone,
      title: DAYTIME_LABEL,
      big: bedClock,
      sub: wakeClock,
      rect1: bedLine,
      rect2: wakeClock,
      inline: bedLine,
      bed: `${bedClock}까지 누워요`,
      wake: wakeClock,
      nightDate: night.date,
      staleAt: r.wakeAt.toISOString(),
      dinoImage: dino(dinoMood(r.untilBedMin, sleepTone)),
    };
  }

  return {
    kind: 'work',
    tone,
    title: TITLE,
    big: late ? lateText : dur,
    sub: wakeClock,
    rect1: late ? lateText : `${TITLE} ${dur}`,
    rect2: wakeClock,
    inline: late ? lateText : `${TITLE} ${hm}`,
    bed: `${bedClock}까지 누워요`,
    wake: wakeClock,
    nightDate: night.date,
    staleAt: r.wakeAt.toISOString(),
    dinoImage: dino(dinoMood(r.untilBedMin, sleepTone)),
  };
}

/**
 * iOS 시간표. WidgetKit은 마지막 칸을 앱을 열 때까지 계속 보여 주므로(.atEnd) 길게 잡는다.
 * 첫 칸은 정확히 now, 그 뒤 now를 5분 단위로 올린 시각부터 24시간까지 5분 간격,
 * 72시간까지 10분 간격. 각 칸 = widgetPropsAt(칸 시각).
 * 끝에 한 칸 더: 숫자 없이 앱을 열라는 안내(얼어붙은 시간표가 틀린 숫자를 보여 주지 않게).
 * 온보딩 전이면 none 칸 하나.
 */
export function buildWidgetTimeline(
  now: Date,
  state: WidgetState,
  dinoDir = '',
): { date: Date; props: WidgetProps }[] {
  const awake = widgetDinoUri(dinoDir, 'awake');
  if (!state.settings.onboardingDone) {
    return [{ date: new Date(now.getTime()), props: { ...WIDGET_NONE_PROPS, dinoImage: awake } }];
  }

  const nearMs = WIDGET_STEP_MIN * 60_000;
  const farMs = WIDGET_FAR_STEP_MIN * 60_000;
  const nearEnd = now.getTime() + WIDGET_NEAR_HOURS * 3_600_000;
  const end = now.getTime() + WIDGET_HORIZON_HOURS * 3_600_000;

  const times = [now.getTime()];
  let t = Math.ceil(now.getTime() / nearMs) * nearMs;
  if (t === now.getTime()) t += nearMs;
  for (; t <= nearEnd; t += nearMs) times.push(t);
  for (t = times[times.length - 1] + farMs; t <= end; t += farMs) times.push(t);

  const out = times.map((ms) => {
    const date = new Date(ms);
    return { date, props: widgetPropsAt(date, state, dinoDir) };
  });
  out.push({ date: new Date(times[times.length - 1] + farMs), props: { ...WIDGET_STALE_PROPS, dinoImage: awake } });
  return out;
}

/**
 * Android는 시간표를 못 쓰므로 값 하나만. 끝이 아직 안 온 다음 밤을 보여 준다:
 * 출근 밤은 기상 시각에, 쉬는 밤은 정오에 끝나므로(currentNight) 지금 시각의 값이 곧 그 밤이다.
 */
export function androidSnapshot(now: Date, state: WidgetState, dinoDir = ''): WidgetProps {
  const props = widgetPropsAt(now, state);
  // 한 장을 몇 시간 보여 주므로 표정은 시각과 무관하게 고정: 출근 밤 sleepy, 그 밖 awake
  return { ...props, dinoImage: widgetDinoUri(dinoDir, props.kind === 'work' ? 'sleepy' : 'awake') };
}
