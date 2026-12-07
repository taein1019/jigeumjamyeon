import { createDefaultState } from '@/store/defaults';
import type { PersistedState } from '@/store/types';

import { currentNight } from '../currentNight';
import { calcNightResult } from '../nightResult';
import { formatClock, formatDuration } from '../timeFormat';
import {
  androidSnapshot,
  buildWidgetTimeline,
  widgetPropsAt,
  WIDGET_NONE_PROPS,
  WIDGET_STALE_PROPS,
  WIDGET_STEP_MIN,
} from '../widgetTimeline';

const NO_DATA = '앱을 열어 나가는 시간을 정해요';
const at = (s: string) => new Date(s); // 로컬 시각

function makeState(patch?: (s: PersistedState) => void): PersistedState {
  const s = createDefaultState(new Date(2026, 11, 1), 'ios');
  s.settings.onboardingDone = true;
  s.settings.weekSchedule = [null, s.presets[0].id, s.presets[0].id, s.presets[0].id, s.presets[0].id, s.presets[0].id, null];
  patch?.(s);
  return s;
}

/** 앱(hook)이 같은 시각에 보여 주는 값 */
function appResult(now: Date, s: PersistedState) {
  const night = currentNight(now, s);
  const preset = night.kind === 'work' ? (s.presets.find((p) => p.id === night.presetId) ?? null) : null;
  return { night, result: calcNightResult(now, night, preset, s.settings, s.lastInput.targetSleepMin) };
}

describe('widgetPropsAt', () => {
  it('목 22:00 기본 상태: 앱 숫자와 같다', () => {
    const s = makeState();
    const now = at('2026-12-03T22:00');
    const { result } = appResult(now, s);
    const p = widgetPropsAt(now, s);
    expect(result).not.toBeNull();
    expect(p.kind).toBe('work');
    expect(p.title).toBe('지금 자면');
    expect(p.big).toBe(formatDuration(result!.sleepNowMin));
    expect(p.sub).toBe('오전 7:55 기상');
    expect(p.rect1).toBe(`지금 자면 ${formatDuration(result!.sleepNowMin)}`);
    expect(p.rect2).toBe('오전 7:55 기상');
    expect(p.inline).toBe('지금 자면 9:40');
    expect(p.wake).toBe('오전 7:55 기상');
    expect(p.bed).toBe('밤 12:10까지 누워요');
    expect(p.nightDate).toBe('2026-12-04');
    expect(p.tone).toBe('good');
  });

  it('24시간제', () => {
    const s = makeState((x) => {
      x.settings.use24h = true;
    });
    const p = widgetPropsAt(at('2026-12-03T22:00'), s);
    expect(p.wake).toBe('07:55 기상');
    expect(p.bed).toBe('00:10까지 누워요');
  });

  it('inline은 시:분(분 두 자리)', () => {
    const s = makeState();
    // 22:00 → 580분, 23:00 → 520분(8:40), 00:50 → 405분(6:45) 가운데 분이 한 자리인 값: 23:55 → 7:10? 직접 계산과 비교
    for (const t of ['2026-12-03T23:00', '2026-12-04T00:45', '2026-12-04T01:20']) {
      const now = at(t);
      const min = appResult(now, s).result!.sleepNowMin;
      const mm = String(min % 60).padStart(2, '0');
      expect(widgetPropsAt(now, s).inline).toBe(`지금 자면 ${Math.floor(min / 60)}:${mm}`);
    }
  });

  it('누울 시각이 지난 01:20도 앱 숫자와 같다', () => {
    const s = makeState();
    const now = at('2026-12-04T01:20');
    const { result } = appResult(now, s);
    expect(result!.status).toBe('bedPassed');
    const p = widgetPropsAt(now, s);
    expect(p.big).toBe(formatDuration(result!.sleepNowMin));
    expect(p.bed).toBe(`${formatClock(result!.bedAt)}까지 누워요`);
  });

  it('쉬는 날 11:55 / 12:00', () => {
    const s = makeState();
    // 토요일은 쉬는 날. 토 11:55는 아직 오늘 아침
    const a = widgetPropsAt(at('2026-12-05T11:55'), s);
    expect(a).toMatchObject({ kind: 'rest', tone: 'rest', nightDate: '2026-12-05' });
    expect(a.big).toBe('내일은 쉬는 날이에요');
    expect(a.sub).toBe('푹 자요');
    expect(a.inline).toBe('내일은 쉬는 날');
    expect(a.bed).toBe('내일은 쉬는 날이에요');
    expect(a.wake).toBe('푹 자요');
    // 정오부터는 일요일 밤(쉬는 날)
    const b = widgetPropsAt(at('2026-12-05T12:00'), s);
    expect(b).toMatchObject({ kind: 'rest', nightDate: '2026-12-06' });
    // 일요일 12:00 이후 → 월요일 밤(출근)
    const c = widgetPropsAt(at('2026-12-06T12:00'), s);
    expect(c).toMatchObject({ kind: 'work', nightDate: '2026-12-07' });
    // 낮이므로 큰 시간 대신 월요일 아침의 누울 시각 (앱 히어로와 같다)
    expect(c).toMatchObject({ title: '늦어도 이때 누워요', big: '밤 12:10' });
  });

  it('그 밤 예외(출발 08:00)가 있는 밤', () => {
    const s = makeState((x) => {
      x.lastInput.nightOverride = { date: '2026-12-04', kind: 'work', presetId: x.presets[0].id, departTime: '08:00' };
    });
    const now = at('2026-12-03T22:00');
    const { result } = appResult(now, s);
    const p = widgetPropsAt(now, s);
    expect(p.big).toBe(formatDuration(result!.sleepNowMin));
    expect(p.wake).toBe('오전 6:55 기상');
    expect(p.nightDate).toBe('2026-12-04');
    // 다음 날 밤은 예외가 없으니 원래 시각
    expect(widgetPropsAt(at('2026-12-04T22:00'), s)).toMatchObject({ nightDate: '2026-12-05', kind: 'rest' });
  });

  it('온보딩 전이면 none', () => {
    const s = makeState((x) => {
      x.settings.onboardingDone = false;
    });
    const p = widgetPropsAt(at('2026-12-03T22:00'), s);
    expect(p).toEqual({
      kind: 'none',
      tone: 'none',
      title: NO_DATA,
      big: NO_DATA,
      sub: NO_DATA,
      rect1: NO_DATA,
      rect2: NO_DATA,
      inline: NO_DATA,
      bed: NO_DATA,
      wake: NO_DATA,
      nightDate: '',
      staleAt: '',
      dinoImage: '',
    });
  });

  it('none 값은 부를 때마다 새 객체다 (고쳐도 다음 값에 번지지 않는다)', () => {
    const s = makeState((x) => {
      x.settings.onboardingDone = false;
    });
    const a = widgetPropsAt(at('2026-12-03T22:00'), s);
    const b = widgetPropsAt(at('2026-12-03T22:00'), s);
    expect(a).not.toBe(b);
    a.big = 'x';
    expect(b.big).toBe(NO_DATA);
  });

  it('없는 루틴을 가리키는 밤과 루틴이 하나도 없는 밤은 쉬는 날(rest)로 본다', () => {
    const s = makeState((x) => {
      x.lastInput.nightOverride = { date: '2026-12-04', kind: 'work', presetId: 'missing' };
    });
    // 없는 루틴을 가리키면 dayPlan이 쉬는 날로 본다 → 쉬는 날 문구
    expect(widgetPropsAt(at('2026-12-03T22:00'), s).kind).toBe('rest');
    const s2 = makeState((x) => {
      x.presets = [];
    });
    expect(widgetPropsAt(at('2026-12-03T22:00'), s2).kind).toBe('rest');
  });

  it('톤은 앱과 같은 규칙: 목표 미달 warn, 5시간 미만 danger, 늦음 danger', () => {
    const s = makeState();
    expect(widgetPropsAt(at('2026-12-04T00:30'), s).tone).toBe('warn'); // 7시간 10분 < 7.5
    expect(widgetPropsAt(at('2026-12-04T03:00'), s).tone).toBe('danger'); // 4시간 40분
  });

  it('기상 시각(07:55)이 지난 목 08:30: "늦어요"가 아니라 다음 밤(금)의 값 — 낮이라 누울 시각', () => {
    const p = widgetPropsAt(at('2026-12-03T08:30'), makeState());
    expect(p).toMatchObject({
      kind: 'work',
      nightDate: '2026-12-04',
      title: '늦어도 이때 누워요',
      big: '밤 12:10',
      sub: '오전 7:55 기상',
      rect1: '밤 12:10까지 누워요',
      rect2: '오전 7:55 기상',
      inline: '밤 12:10까지 누워요',
      tone: 'good',
    });
  });

  it('낮 경계: 21:05는 누울 시각, 21:10부터 "지금 자면" (앱과 같은 3시간 기준)', () => {
    const s = makeState();
    expect(widgetPropsAt(at('2026-12-03T21:05'), s).big).toBe('밤 12:10');
    const p = widgetPropsAt(at('2026-12-03T21:10'), s);
    expect(p.title).toBe('지금 자면');
    expect(p.big).toBe('10시간 30분');
  });

  it('그날 아침 수면 기록이 있으면 기상 시각 전(목 07:20)이라도 다음 밤', () => {
    const s = makeState((x) => {
      x.sleepLogs = [{ date: '2026-12-03', skipped: true }];
    });
    expect(widgetPropsAt(at('2026-12-03T07:20'), s).nightDate).toBe('2026-12-04');
    expect(widgetPropsAt(at('2026-12-03T07:20'), makeState()).nightDate).toBe('2026-12-03');
  });
});

describe('buildWidgetTimeline', () => {
  const STALE = '앱을 열어 오늘 밤을 확인해요';
  const MIN = 60_000;

  it('첫 칸은 정확히 now, 다음 칸은 now를 5분 단위로 올린 시각 (경계면 겹치지 않는다)', () => {
    const s = makeState();
    const a = buildWidgetTimeline(at('2026-12-03T22:01'), s);
    expect(a[0].date).toEqual(at('2026-12-03T22:01'));
    expect(a[0].props).toEqual(widgetPropsAt(at('2026-12-03T22:01'), s));
    expect(a[1].date).toEqual(at('2026-12-03T22:05'));
    const b = buildWidgetTimeline(at('2026-12-03T22:00'), s);
    expect(b[0].date).toEqual(at('2026-12-03T22:00'));
    expect(b[1].date).toEqual(at('2026-12-03T22:05'));
    const c = buildWidgetTimeline(at('2026-12-03T22:04:59'), s);
    expect(c[0].date).toEqual(at('2026-12-03T22:04:59'));
    expect(c[1].date).toEqual(at('2026-12-03T22:05'));
  });

  it('24시간까지 5분, 72시간까지 10분 간격. 마지막 칸 앞까지 모두 그 시각의 widgetPropsAt', () => {
    const s = makeState();
    const now = at('2026-12-03T22:00');
    const tl = buildWidgetTimeline(now, s);
    expect(WIDGET_STEP_MIN).toBe(5);
    const real = tl.slice(0, -1);
    for (let i = 1; i < real.length; i++) {
      const gap = real[i].date.getTime() - real[i - 1].date.getTime();
      const step = real[i].date.getTime() - now.getTime() <= 24 * 60 * MIN ? 5 * MIN : 10 * MIN;
      expect(gap).toBe(step);
    }
    expect(real[real.length - 1].date.getTime()).toBeLessThanOrEqual(now.getTime() + 72 * 60 * MIN);
    expect(real[real.length - 1].date.getTime()).toBeGreaterThan(now.getTime() + 72 * 60 * MIN - 10 * MIN);
    for (const e of real) expect(e.props).toEqual(widgetPropsAt(e.date, s));
  });

  it('마지막 칸은 한 칸 뒤의 "지난 값" 안내: 숫자가 없다', () => {
    const s = makeState();
    const tl = buildWidgetTimeline(at('2026-12-03T22:00'), s);
    const last = tl[tl.length - 1];
    const prev = tl[tl.length - 2];
    expect(last.date.getTime() - prev.date.getTime()).toBe(10 * MIN);
    expect(last.props).toEqual({
      kind: 'none',
      tone: 'none',
      title: STALE,
      big: STALE,
      sub: STALE,
      rect1: STALE,
      rect2: STALE,
      inline: STALE,
      bed: STALE,
      wake: STALE,
      nightDate: '',
      staleAt: '',
      dinoImage: '',
    });
  });

  it('칸 수: 기본 상태 578개(600개 미만)', () => {
    const s = makeState();
    expect(buildWidgetTimeline(at('2026-12-03T22:00'), s)).toHaveLength(578);
    expect(buildWidgetTimeline(at('2026-12-03T22:01'), s)).toHaveLength(578);
    expect(buildWidgetTimeline(at('2026-12-06T22:00'), s).length).toBeLessThan(600);
  });

  it('금 22:00에 열면 일 23:00 칸은 그 시각의 값이고 월요일 출근 밤이다', () => {
    const s = makeState();
    const tl = buildWidgetTimeline(at('2026-12-04T22:00'), s);
    const e = tl.find((x) => x.date.getTime() === at('2026-12-06T23:00').getTime())!;
    expect(e).toBeDefined();
    expect(e.props).toEqual(widgetPropsAt(at('2026-12-06T23:00'), s));
    expect(e.props).toMatchObject({ kind: 'work', nightDate: '2026-12-07' });
    const { result } = appResult(at('2026-12-06T23:00'), s);
    expect(e.props.big).toBe(formatDuration(result!.sleepNowMin));
  });

  it('목 08:00에 열면 금 22:00 칸이 실제 값이다 (금 07:55에서 끝나지 않는다)', () => {
    const s = makeState();
    const tl = buildWidgetTimeline(at('2026-12-03T08:00'), s);
    const e = tl.find((x) => x.date.getTime() === at('2026-12-04T22:00').getTime())!;
    expect(e).toBeDefined();
    expect(e.props).toEqual(widgetPropsAt(at('2026-12-04T22:00'), s));
    expect(e.props).toMatchObject({ kind: 'rest', nightDate: '2026-12-05' });
    // 금 07:55 이후에도 칸이 이어진다
    expect(tl.filter((x) => x.date.getTime() > at('2026-12-04T07:55').getTime()).length).toBeGreaterThan(100);
  });

  it('목 22:00에 열면 일요일 밤 칸은 "쉬는 날"이 아니라 월요일 출근 값이다', () => {
    const s = makeState();
    const tl = buildWidgetTimeline(at('2026-12-03T22:00'), s);
    const e = tl.find((x) => x.date.getTime() === at('2026-12-06T22:00').getTime())!;
    expect(e.props).toMatchObject({ kind: 'work', nightDate: '2026-12-07' });
  });

  it('쉬는 날 11:55와 12:00 칸', () => {
    const s = makeState();
    const tl = buildWidgetTimeline(at('2026-12-05T11:50'), s);
    const byTime = (hm: string) => tl.find((e) => e.date.getTime() === at(`2026-12-05T${hm}`).getTime())!;
    expect(byTime('11:55').props.nightDate).toBe('2026-12-05');
    expect(byTime('12:00').props.nightDate).toBe('2026-12-06');
  });

  it('누울 시각이 지난 01:20 칸과 그 밤 예외 칸이 calcNightResult와 같다', () => {
    const s = makeState((x) => {
      x.lastInput.nightOverride = { date: '2026-12-04', kind: 'work', presetId: x.presets[0].id, departTime: '08:00' };
    });
    const tl = buildWidgetTimeline(at('2026-12-03T22:00'), s);
    for (const hm of ['2026-12-04T01:20', '2026-12-04T05:00', '2026-12-03T22:00']) {
      const e = tl.find((x) => x.date.getTime() === at(hm).getTime())!;
      const { result } = appResult(e.date, s);
      expect(e.props.big).toBe(formatDuration(result!.sleepNowMin));
      expect(e.props.wake).toBe(`${formatClock(result!.wakeAt)} 기상`);
      expect(e.props.bed).toBe(`${formatClock(result!.bedAt)}까지 누워요`);
    }
  });

  it('온보딩 전: now에 none 칸 하나', () => {
    const s = makeState((x) => {
      x.settings.onboardingDone = false;
    });
    const tl = buildWidgetTimeline(at('2026-12-03T22:00'), s);
    expect(tl).toHaveLength(1);
    expect(tl[0].date).toEqual(at('2026-12-03T22:00'));
    expect(tl[0].props).toMatchObject({ kind: 'none', big: NO_DATA });
  });
});

describe('androidSnapshot', () => {
  it('nightDate, bed, wake, staleAt(그 밤 기상 시각)을 담는다', () => {
    const s = makeState();
    const p = androidSnapshot(at('2026-12-03T22:00'), s);
    expect(p.nightDate).toBe('2026-12-04');
    expect(p.bed).toBe('밤 12:10까지 누워요');
    expect(p.wake).toBe('오전 7:55 기상');
    expect(p.staleAt).toBe(at('2026-12-04T07:55').toISOString());
  });

  it('목 08:30(기상 지남, 출발 전, 금 출근): 금요일 출근 밤을 보여 준다', () => {
    const s = makeState();
    const p = androidSnapshot(at('2026-12-03T08:30'), s);
    expect(p).toMatchObject({ kind: 'work', nightDate: '2026-12-04', wake: '오전 7:55 기상', bed: '밤 12:10까지 누워요' });
    expect(p.staleAt).toBe(at('2026-12-04T07:55').toISOString());
  });

  it('금 08:30(기상 지남, 토 쉼): 토요일 쉬는 밤을 보여 주고 토 12:00에 지난다', () => {
    const s = makeState();
    const p = androidSnapshot(at('2026-12-04T08:30'), s);
    expect(p).toMatchObject({ kind: 'rest', nightDate: '2026-12-05' });
    expect(p.staleAt).toBe(at('2026-12-05T12:00').toISOString());
  });

  it('기상 전(목 07:00)은 그 아침의 밤 그대로', () => {
    const s = makeState();
    const p = androidSnapshot(at('2026-12-03T07:00'), s);
    expect(p).toMatchObject({ kind: 'work', nightDate: '2026-12-03' });
    expect(p.staleAt).toBe(at('2026-12-03T07:55').toISOString());
  });

  it('쉬는 날 아침(토 10:00)은 토요일 밤, 정오에 지난다', () => {
    const s = makeState();
    const p = androidSnapshot(at('2026-12-05T10:00'), s);
    expect(p).toMatchObject({ kind: 'rest', nightDate: '2026-12-05' });
    expect(p.staleAt).toBe(at('2026-12-05T12:00').toISOString());
  });

  it('온보딩 전이면 staleAt은 빈 문자열', () => {
    const s = makeState((x) => {
      x.settings.onboardingDone = false;
    });
    expect(androidSnapshot(at('2026-12-03T22:00'), s)).toMatchObject({ kind: 'none', staleAt: '' });
  });
});

describe('위젯 공룡 그림 경로', () => {
  const DIR = 'file:///w/';
  const img = (m: string) => `${DIR}widget-dino-v1-${m}.png`;

  it('폴더 인자 없이 부르면 모든 칸이 빈 문자열', () => {
    const s = makeState();
    const now = at('2026-12-03T22:00');
    expect(widgetPropsAt(now, s).dinoImage).toBe('');
    expect(buildWidgetTimeline(now, s).every((e) => e.props.dinoImage === '')).toBe(true);
    expect(androidSnapshot(now, s).dinoImage).toBe('');
  });

  it('출근 밤: 누울 시각(00:10) 기준 앱 dinoMood와 같은 경계', () => {
    const s = makeState();
    expect(widgetPropsAt(at('2026-12-03T23:10'), s, DIR).dinoImage).toBe(img('awake')); // 60분 전
    expect(widgetPropsAt(at('2026-12-03T23:55'), s, DIR).dinoImage).toBe(img('sleepy')); // 15분 전
    expect(widgetPropsAt(at('2026-12-04T00:00'), s, DIR).dinoImage).toBe(img('sleepy')); // 10분 전
    expect(widgetPropsAt(at('2026-12-04T00:40'), s, DIR).dinoImage).toBe(img('tired')); // 30분 지남
    expect(widgetPropsAt(at('2026-12-04T03:00'), s, DIR).dinoImage).toBe(img('angry')); // danger
  });

  it('쉬는 날 칸은 awake', () => {
    const s = makeState();
    expect(widgetPropsAt(at('2026-12-05T11:55'), s, DIR).dinoImage).toBe(img('awake'));
  });

  it('시간표: 마지막 안내 칸·온보딩 전 칸은 awake, 얼린 상수는 그대로 빈 문자열', () => {
    const s = makeState();
    const tl = buildWidgetTimeline(at('2026-12-03T22:00'), s, DIR);
    expect(tl[tl.length - 1].props.dinoImage).toBe(img('awake'));
    expect(tl[0].props.dinoImage).toBe(img('awake'));
    const s2 = makeState((x) => {
      x.settings.onboardingDone = false;
    });
    expect(buildWidgetTimeline(at('2026-12-03T22:00'), s2, DIR)[0].props.dinoImage).toBe(img('awake'));
    expect(widgetPropsAt(at('2026-12-03T22:00'), s2, DIR).dinoImage).toBe(img('awake'));
    expect(WIDGET_STALE_PROPS.dinoImage).toBe('');
    expect(WIDGET_NONE_PROPS.dinoImage).toBe('');
  });

  it('androidSnapshot: 출근 밤은 시각과 관계없이 sleepy, 쉬는 날은 awake', () => {
    const s = makeState();
    expect(androidSnapshot(at('2026-12-03T22:00'), s, DIR).dinoImage).toBe(img('sleepy'));
    expect(androidSnapshot(at('2026-12-04T00:40'), s, DIR).dinoImage).toBe(img('sleepy'));
    expect(androidSnapshot(at('2026-12-03T07:00'), s, DIR).dinoImage).toBe(img('sleepy'));
    expect(androidSnapshot(at('2026-12-05T10:00'), s, DIR).dinoImage).toBe(img('awake'));
  });
});
