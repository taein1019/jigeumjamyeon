import type { Preset } from '@/store/types';

import { dayPlan, resolveNight, toDateKey, type NightInput } from '../night';

const P: Preset = {
  id: 'p',
  name: '평일 출근',
  defaultDepartTime: '07:30',
  bufferMin: 0,
  items: [],
  sortOrder: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
};

const base: NightInput = { presets: [P], weekSchedule: [null, 'p', 'p', 'p', 'p', 'p', null] };
const at = (s: string) => new Date(s); // 로컬 시각

describe('toDateKey', () => {
  it('로컬 yyyy-MM-dd', () => {
    expect(toDateKey(new Date(2026, 11, 3, 23, 59))).toBe('2026-12-03');
  });
});

describe('dayPlan', () => {
  it('요일표를 따른다', () => {
    expect(dayPlan(at('2026-12-04T12:00'), base)).toEqual({
      kind: 'work',
      presetId: 'p',
      departTime: '07:30',
      source: 'schedule',
    });
    expect(dayPlan(at('2026-12-05T12:00'), base)).toEqual({ kind: 'rest', source: 'schedule' });
  });
});

describe('resolveNight', () => {
  it('목 23:00 → 금 출근', () =>
    expect(resolveNight(at('2026-12-03T23:00'), base)).toMatchObject({
      kind: 'work',
      date: '2026-12-04',
      presetId: 'p',
      departTime: '07:30',
      source: 'schedule',
    }));

  it('금 06:00 → 오늘(금) 출근', () =>
    expect(resolveNight(at('2026-12-04T06:00'), base)).toMatchObject({ kind: 'work', date: '2026-12-04' }));

  it('금 07:30 정각 → 토 쉬는 날', () =>
    expect(resolveNight(at('2026-12-04T07:30'), base)).toMatchObject({ kind: 'rest', date: '2026-12-05' }));

  it('토 01:00 → 오늘(토) 쉬는 날, 월요일 아님', () =>
    expect(resolveNight(at('2026-12-05T01:00'), base)).toMatchObject({ kind: 'rest', date: '2026-12-05' }));

  it('토 12:00 → 일 쉬는 날', () =>
    expect(resolveNight(at('2026-12-05T12:00'), base)).toMatchObject({ kind: 'rest', date: '2026-12-06' }));

  it('일 11:59 → 일 / 일 12:00 → 월 출근', () => {
    expect(resolveNight(at('2026-12-06T11:59'), base)).toMatchObject({ kind: 'rest', date: '2026-12-06' });
    const monday = resolveNight(at('2026-12-06T12:00'), base);
    expect(monday).toMatchObject({ kind: 'work', date: '2026-12-07' });
    expect(monday.kind === 'work' && monday.departAt.getTime()).toBe(at('2026-12-07T07:30').getTime());
  });

  it('그 밤 rest 예외: 목 23:00 + {date:금, rest} → 금 쉬는 날 source override', () =>
    expect(
      resolveNight(at('2026-12-03T23:00'), { ...base, nightOverride: { date: '2026-12-04', kind: 'rest' } }),
    ).toEqual({ kind: 'rest', date: '2026-12-04', source: 'override' }));

  it('그 밤 work 예외: 금 20:00 + {date:토, work, p, departTime:10:00} → 토 10:00 출근', () => {
    const r = resolveNight(at('2026-12-04T20:00'), {
      ...base,
      nightOverride: { date: '2026-12-05', kind: 'work', presetId: 'p', departTime: '10:00' },
    });
    expect(r).toMatchObject({ kind: 'work', date: '2026-12-05', departTime: '10:00', source: 'override' });
    expect(r.kind === 'work' && r.departAt.getTime()).toBe(at('2026-12-05T10:00').getTime());
  });

  it('오늘 날짜 work 예외, 출발 전 → 오늘 (source override)', () =>
    expect(
      resolveNight(at('2026-12-04T06:00'), {
        ...base,
        nightOverride: { date: '2026-12-04', kind: 'work', presetId: 'p', departTime: '09:00' },
      }),
    ).toMatchObject({ kind: 'work', date: '2026-12-04', departTime: '09:00', source: 'override' }));

  it('오늘 날짜 rest 예외: 정오 전 → 오늘 쉬는 날 / 정오 이후 → 내일', () => {
    const nightOverride = { date: '2026-12-04', kind: 'rest' as const };
    expect(resolveNight(at('2026-12-04T10:00'), { ...base, nightOverride })).toEqual({
      kind: 'rest',
      date: '2026-12-04',
      source: 'override',
    });
    expect(resolveNight(at('2026-12-04T12:00'), { ...base, nightOverride })).toMatchObject({
      kind: 'rest',
      date: '2026-12-05',
      source: 'schedule',
    });
  });

  it('금 08:00 (금 출발 뒤) + 토 쉬는 날 → 토 쉬는 날', () =>
    expect(resolveNight(at('2026-12-04T08:00'), base)).toMatchObject({ kind: 'rest', date: '2026-12-05' }));

  it('work 예외에 departTime이 없으면 루틴 기본값', () =>
    expect(
      resolveNight(at('2026-12-04T20:00'), {
        ...base,
        nightOverride: { date: '2026-12-05', kind: 'work', presetId: 'p' },
      }),
    ).toMatchObject({ kind: 'work', date: '2026-12-05', departTime: '07:30', source: 'override' }));

  it('지난 예외(date 수)는 목요일에 무시', () =>
    expect(
      resolveNight(at('2026-12-03T23:00'), { ...base, nightOverride: { date: '2026-12-02', kind: 'rest' } }),
    ).toMatchObject({ kind: 'work', date: '2026-12-04', source: 'schedule' }));

  it('요일표가 지워진 루틴을 가리키면 쉬는 날', () =>
    expect(
      resolveNight(at('2026-12-03T23:00'), { ...base, weekSchedule: Array(7).fill('gone') }),
    ).toMatchObject({ kind: 'rest', date: '2026-12-04' }));

  it('요일표가 모두 null이면 매일 쉬는 날', () => {
    const input = { ...base, weekSchedule: Array(7).fill(null) };
    expect(resolveNight(at('2026-12-03T23:00'), input)).toMatchObject({ kind: 'rest', date: '2026-12-04' });
    expect(resolveNight(at('2026-12-04T06:00'), input)).toMatchObject({ kind: 'rest', date: '2026-12-04' });
  });

  it('work 예외의 wakeTime이 결과에 실린다', () =>
    expect(
      resolveNight(at('2026-12-04T20:00'), {
        ...base,
        nightOverride: { date: '2026-12-05', kind: 'work', presetId: 'p', departTime: '10:00', wakeTime: '08:00' },
      }),
    ).toMatchObject({ kind: 'work', wakeTime: '08:00' }));
});
