import { planBedtimeReminder } from '../reminderPlan';
import { computeSleep, resolveDepartAt } from '../sleepCalc';

const at = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi);

/** 출발 09:00, 준비 65분, 잠들기 15분, 목표 7h30 → 기상 07:55, 자야 할 시각 00:10 */
function plan(now: Date, reminderMin: 0 | 10 | 30 | null, use24h = false) {
  const result = computeSleep({
    now,
    departAt: resolveDepartAt(now, '09:00').departAt,
    prepItems: [{ id: 'a', name: '준비', minutes: 65, enabled: true }],
    bufferMin: 0,
    fallAsleepMin: 15,
    targetSleepMin: 450,
    cycleMode: false,
  });
  return planBedtimeReminder({ now, result, fallAsleepMin: 15, reminderMin, use24h });
}

it('10분 전: 새벽 12:00에 "지금 자면 7시간 40분"', () => {
  const p = plan(at(2026, 12, 1, 22, 0), 10)!;
  expect(p.fireAt).toEqual(at(2026, 12, 2, 0, 0));
  expect(p.title).toBe('10분 뒤 잘 시간이에요');
  expect(p.body).toBe('지금 자면 7시간 40분 잘 수 있어요 · 오전 7:55 기상');
});

it('정각: 자야 할 시각에 "지금 자면 7시간 30분"', () => {
  const p = plan(at(2026, 12, 1, 22, 0), 0)!;
  expect(p.fireAt).toEqual(at(2026, 12, 2, 0, 10));
  expect(p.title).toBe('잘 시간이에요');
  expect(p.body).toBe('지금 자면 7시간 30분 잘 수 있어요 · 오전 7:55 기상');
});

it('30분 전', () => {
  const p = plan(at(2026, 12, 1, 22, 0), 30)!;
  expect(p.fireAt).toEqual(at(2026, 12, 1, 23, 40));
  expect(p.title).toBe('30분 뒤 잘 시간이에요');
  expect(p.body).toBe('지금 자면 8시간 잘 수 있어요 · 오전 7:55 기상');
});

it('24시간제면 기상 시각도 24시간제로', () => {
  expect(plan(at(2026, 12, 1, 22, 0), 10, true)!.body).toBe('지금 자면 7시간 40분 잘 수 있어요 · 07:55 기상');
});

it('끄면 없음', () => {
  expect(plan(at(2026, 12, 1, 22, 0), null)).toBeNull();
});

it('알릴 시각이 이미 지났으면 없음', () => {
  expect(plan(at(2026, 12, 2, 0, 5), 10)).toBeNull(); // 00:00 지남
  expect(plan(at(2026, 12, 2, 0, 0), 10)).toBeNull(); // 딱 지금은 예약하지 않는다
});

it('알릴 시각이 1분이라도 남았으면 예약', () => {
  expect(plan(at(2026, 12, 1, 23, 59), 10)!.fireAt).toEqual(at(2026, 12, 2, 0, 0));
});

it('일어날 시각이 이미 지났으면 없음', () => {
  expect(plan(at(2026, 12, 2, 8, 20), 0)).toBeNull();
});

it('식별 키는 시각·문구가 같으면 같다 (분이 지나도 다시 예약하지 않게)', () => {
  const a = plan(at(2026, 12, 1, 22, 0), 10)!;
  const b = plan(at(2026, 12, 1, 22, 1), 10)!;
  expect(a.key).toBe(b.key);
  expect(plan(at(2026, 12, 1, 22, 0), 30)!.key).not.toBe(a.key);
});
