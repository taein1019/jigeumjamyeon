/**
 * 시간대(DST 포함)가 바뀌어도 수면 기록의 키와 주 경계가 맞는지 검증.
 * scripts/run-tests.js가 이 파일을 TZ별로 따로 실행한다.
 * 2027-03-14는 일요일, 미국 동부 DST 시작일.
 */
import type { AlarmLog, SleepLogEntry } from '@/store/types';

import { morningCard, sleepCandidate, weekStartKey, weekSummary } from '../sleepLog';

const at = (y: number, mo: number, d: number, h: number, mi = 0) => new Date(y, mo - 1, d, h, mi);

describe('sleepLog 시간대', () => {
  it('자정 넘김 후보: 00:30에 연 잠들기 모드가 깬 날짜의 후보', () => {
    const opens = [at(2027, 3, 14, 0, 30).toISOString(), at(2027, 3, 13, 17, 59).toISOString()];
    expect(sleepCandidate(opens, '2027-03-14')).toEqual(at(2027, 3, 14, 0, 30));
    const alarms = [
      { id: 'a', wakeAt: at(2027, 3, 14, 7, 55).toISOString(), method: 'localNotification', createdAt: at(2027, 3, 13, 23, 0).toISOString() },
    ] as AlarmLog[];
    expect(morningCard(at(2027, 3, 14, 8, 0), [], opens, alarms)).toEqual({
      kind: 'confirm',
      dateKey: '2027-03-14',
      sleptAt: at(2027, 3, 14, 0, 30),
      wokeAt: at(2027, 3, 14, 7, 55),
    });
  });

  it('일요일은 그 주, 월요일은 다음 주', () => {
    const logs: SleepLogEntry[] = [
      { date: '2027-03-14', sleptAt: at(2027, 3, 14, 4).toISOString(), wokeAt: at(2027, 3, 14, 12).toISOString(), source: 'manual' },
      { date: '2027-03-15', sleptAt: at(2027, 3, 14, 23).toISOString(), wokeAt: at(2027, 3, 15, 7).toISOString(), source: 'manual' },
    ];
    const now = at(2027, 3, 16, 9);
    const week = weekSummary(logs, '2027-03-08', 450, now);
    expect(week.days.map((x) => x.minutes)).toEqual([null, null, null, null, null, null, 480]);
    expect(week.days.map((x) => x.weekday)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    const next = weekSummary(logs, '2027-03-15', 450, now);
    expect(next.days[0]).toMatchObject({ dateKey: '2027-03-15', minutes: 480 });
    expect(next.days.map((x) => x.dateKey)).toEqual([
      '2027-03-15', '2027-03-16', '2027-03-17', '2027-03-18', '2027-03-19', '2027-03-20', '2027-03-21',
    ]);
  });

  it('weekStartKey: 일요일 밤과 월요일 아침', () => {
    expect(weekStartKey(at(2027, 3, 14, 23, 59))).toBe('2027-03-08');
    expect(weekStartKey(at(2027, 3, 15, 0, 0))).toBe('2027-03-15');
    expect(weekStartKey(at(2027, 3, 11, 12))).toBe('2027-03-08');
  });
});
