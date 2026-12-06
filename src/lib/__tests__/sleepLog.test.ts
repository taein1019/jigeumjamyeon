import type { AlarmLog, SleepLogEntry } from '@/store/types';

import {
  checkEntry,
  goalText,
  morningCard,
  pruneLogs,
  sleepCandidate,
  sleptMinutes,
  upsertLog,
  wakeCandidate,
  weekStartKey,
  weekSummary,
  weekTitle,
} from '../sleepLog';

const d = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m); // 12월
const n = (day: number, h: number, m = 0) => new Date(2026, 10, day, h, m); // 11월
const iso = (x: Date) => x.toISOString();

describe('sleepLog', () => {
  it('잠든 시각 후보: 전날 18:00 ~ 당일 06:00의 마지막 열림', () => {
    const opens = [iso(d(6, 0, 30)), iso(d(5, 23, 40)), iso(d(5, 17, 59)), iso(d(6, 10, 0))];
    expect(sleepCandidate(opens, '2026-12-06')).toEqual(d(6, 0, 30));
    expect(sleepCandidate([iso(d(5, 17, 59)), iso(d(6, 6, 0))], '2026-12-06')).toBeNull();
  });

  it('잠든 시각 후보: 배열 순서와 상관없이 가장 늦은 시각', () => {
    const opens = [iso(d(5, 23, 40)), iso(d(6, 0, 30)), iso(d(5, 21, 0))];
    expect(sleepCandidate(opens, '2026-12-06')).toEqual(d(6, 0, 30));
  });

  it('깬 시각 후보: 그날 지난 유효 알람 중 마지막으로 맞춘 것', () => {
    const logs = [
      { id: 'a', wakeAt: iso(d(6, 7, 30)), method: 'localNotification', createdAt: iso(d(5, 22, 0)) },
      { id: 'b', wakeAt: iso(d(6, 7, 55)), method: 'localNotification', createdAt: iso(d(5, 23, 0)) },
      { id: 'c', wakeAt: iso(d(6, 6, 0)), method: 'localNotification', createdAt: iso(d(5, 23, 30)), cancelledAt: iso(d(5, 23, 31)) },
    ] as AlarmLog[];
    expect(wakeCandidate(logs, '2026-12-06', d(6, 9, 0))).toEqual(d(6, 7, 55));
    expect(wakeCandidate(logs, '2026-12-06', d(6, 7, 40))).toEqual(d(6, 7, 30)); // 7:55는 아직 안 지남
    expect(wakeCandidate(logs, '2026-12-07', d(7, 9, 0))).toBeNull();
  });

  it('checkEntry', () => {
    expect(checkEntry('2026-12-06', d(5, 23, 40), d(6, 7, 55))).toBeNull();
    expect(checkEntry('2026-12-06', d(6, 7, 55), d(6, 7, 0))).toBe('order');
    expect(checkEntry('2026-12-06', d(6, 7, 0), d(6, 7, 30))).toBe('range');
    expect(checkEntry('2026-12-06', d(5, 11, 0), d(6, 7, 0))).toBe('order'); // 전날 12:00 이전
  });

  it('morningCard: 04:00~12:00, 기록 없을 때만', () => {
    const opens = [iso(d(5, 23, 40))];
    const alarms = [{ id: 'b', wakeAt: iso(d(6, 7, 55)), method: 'localNotification', createdAt: iso(d(5, 23, 0)) }] as AlarmLog[];
    expect(morningCard(d(6, 3, 59), [], opens, alarms)).toBeNull();
    expect(morningCard(d(6, 4, 0), [], opens, alarms)).toMatchObject({ kind: 'ask', sleptAt: d(5, 23, 40), wokeAt: null });
    expect(morningCard(d(6, 8, 0), [], opens, alarms)).toEqual({ kind: 'confirm', dateKey: '2026-12-06', sleptAt: d(5, 23, 40), wokeAt: d(6, 7, 55) });
    expect(morningCard(d(6, 12, 0), [], opens, alarms)).toBeNull();
    expect(morningCard(d(6, 8, 0), [{ date: '2026-12-06', skipped: true }], opens, alarms)).toBeNull();
  });

  it('morningCard: 후보가 검사를 통과하지 못하면 ask', () => {
    const opens = [iso(d(6, 5, 30))];
    const alarms = [{ id: 'b', wakeAt: iso(d(6, 6, 0)), method: 'localNotification', createdAt: iso(d(5, 23, 0)) }] as AlarmLog[];
    expect(morningCard(d(6, 8, 0), [], opens, alarms)).toMatchObject({ kind: 'ask', sleptAt: d(6, 5, 30), wokeAt: d(6, 6, 0) });
  });

  it('sleptMinutes: 건너뛰기는 null', () => {
    expect(sleptMinutes({ date: '2026-12-06', skipped: true })).toBeNull();
    expect(sleptMinutes({ date: '2026-12-06', sleptAt: iso(d(5, 23, 40)), wokeAt: iso(d(6, 7, 55)), source: 'confirmed' })).toBe(495);
  });

  it('weekSummary: 월~일, 건너뛰기 제외 평균, 목표 비교', () => {
    const logs: SleepLogEntry[] = [
      { date: '2026-11-30', sleptAt: iso(n(29, 23, 0)), wokeAt: iso(n(30, 6, 40)), source: 'confirmed' }, // 월 460
      { date: '2026-12-02', sleptAt: iso(d(1, 23, 50)), wokeAt: iso(d(2, 6, 0)), source: 'edited' }, // 수 370
      { date: '2026-12-03', skipped: true },
      { date: '2026-12-07', sleptAt: iso(d(6, 23, 0)), wokeAt: iso(d(7, 7, 0)), source: 'manual' }, // 다음 주 월
    ];
    const s = weekSummary(logs, weekStartKey(d(6, 9, 0)), 450, d(4, 9, 0));
    expect(s.weekStart).toBe('2026-11-30');
    expect(s.days.map((x) => x.minutes)).toEqual([460, null, 370, null, null, null, null]);
    expect(s.days.map((x) => x.future)).toEqual([false, false, false, false, false, true, true]); // 오늘(금)은 미래 아님
    expect(s.avgMin).toBe(415);
    expect(s.goal).toBe('short');
    expect(s.diffMin).toBe(35);
    expect(goalText(s)).toBe('평균 6시간 55분 · 목표보다 35분 짧아요');
    expect(weekTitle('2026-11-30', d(4, 9, 0))).toBe('이번 주 (11월 30일~12월 6일)');
    expect(weekTitle('2026-11-23', d(4, 9, 0))).toBe('11월 23일~29일');
  });

  it('목표만큼(±10분), 더 잤어요, 기록 없음', () => {
    const one = (min: number): SleepLogEntry[] => [
      { date: '2026-12-02', sleptAt: iso(d(1, 22, 0)), wokeAt: iso(new Date(2026, 11, 1, 22, min)), source: 'manual' },
    ];
    const week = '2026-11-30';
    const now = d(6, 9, 0);
    const met = weekSummary(one(455), week, 450, now);
    expect(met.goal).toBe('met');
    expect(goalText(met)).toBe('평균 7시간 35분 · 목표만큼 잤어요');
    expect(weekSummary(one(460), week, 450, now).goal).toBe('met');
    const over = weekSummary(one(461), week, 450, now);
    expect(over.goal).toBe('over');
    expect(goalText(over)).toBe('평균 7시간 41분 · 목표보다 11분 더 잤어요');
    const empty = weekSummary([{ date: '2026-12-03', skipped: true }], week, 450, now);
    expect(empty.avgMin).toBeNull();
    expect(empty.goal).toBeNull();
    expect(goalText(empty)).toBe('이 주에는 기록이 없어요');
  });

  it('pruneLogs/upsertLog: 56일, 같은 날짜 교체, 내림차순', () => {
    const now = d(6, 9, 0);
    const old: SleepLogEntry[] = [
      { date: '2026-10-11', skipped: true },
      { date: '2026-10-12', skipped: true },
      { date: '2026-12-01', skipped: true },
    ];
    expect(pruneLogs(old, now).map((e) => e.date)).toEqual(['2026-10-12', '2026-12-01']);

    const replaced: SleepLogEntry = { date: '2026-12-01', sleptAt: iso(d(1, 23, 0)), wokeAt: iso(d(2, 7, 0)), source: 'edited' };
    const next = upsertLog(old, replaced, now);
    expect(next.map((e) => e.date)).toEqual(['2026-12-01', '2026-10-12']);
    expect(next[0]).toEqual(replaced);

    const added = upsertLog(next, { date: '2026-12-05', skipped: true }, now);
    expect(added.map((e) => e.date)).toEqual(['2026-12-05', '2026-12-01', '2026-10-12']);
  });
});
