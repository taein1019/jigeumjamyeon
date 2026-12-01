/**
 * 타임존이 바뀌어도 깨지지 않는지 검증.
 * Jest 안에서 process.env.TZ를 바꾸면 반영되지 않으므로(샌드박스),
 * scripts/run-tests.js가 이 파일을 TZ별로 따로 실행한다.
 */
import { computeSleep, resolveDepartAt, type PrepItemInput } from '../sleepCalc';

const at = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi);
const hm = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

const ITEMS: PrepItemInput[] = [{ id: 'all', name: '준비', minutes: 65, enabled: true }];

function calc(now: Date) {
  return computeSleep({
    now,
    departAt: resolveDepartAt(now, '09:00').departAt,
    prepItems: ITEMS,
    bufferMin: 0,
    fallAsleepMin: 15,
    targetSleepMin: 450,
    cycleMode: true,
  });
}

const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

describe(`타임존 ${tz}`, () => {
  it('실행 환경의 TZ가 실제로 적용됐다', () => {
    if (process.env.TZ) expect(tz).toBe(process.env.TZ);
  });

  it('기본 케이스(서머타임 없는 날) 결과가 한국과 같다', () => {
    const r = calc(at(2026, 12, 1, 22, 0));
    expect(hm(r.wakeAt)).toBe('07:55');
    expect(hm(r.bedAt)).toBe('00:10');
    expect(r.sleepNowMin).toBe(580);
    expect(r.departDay).toBe('tomorrow');
    expect(r.cycleOptions?.map((o) => hm(o.bedAt))).toEqual(['22:40', '00:10', '01:40', '03:10']);
  });

  const nyOnly = tz === 'America/New_York' ? it : it.skip;

  nyOnly('서머타임 시작 밤: 벽시계 기상은 07:55 그대로, 실제 잘 수 있는 시간은 1시간 줄어든다', () => {
    // 2026-03-08 02:00 → 03:00
    const r = calc(at(2026, 3, 7, 22, 0));
    expect(hm(r.wakeAt)).toBe('07:55');
    expect(r.sleepNowMin).toBe(580 - 60);
  });

  nyOnly('서머타임 끝나는 밤: 실제 잘 수 있는 시간이 1시간 늘어난다', () => {
    // 2026-11-01 02:00 → 01:00
    const r = calc(at(2026, 10, 31, 22, 0));
    expect(hm(r.wakeAt)).toBe('07:55');
    expect(r.sleepNowMin).toBe(580 + 60);
  });
});
