import { getAlarmState, restAlarmLog, type AlarmLogInput } from '../alarmState';

const at = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi);
const NOW = at(2026, 12, 2, 22, 0);
const WAKE = at(2026, 12, 3, 7, 55);

function log(wakeAt: Date, createdAt: Date, extra: Partial<AlarmLogInput> = {}): AlarmLogInput {
  return { id: 'l', wakeAt: wakeAt.toISOString(), createdAt: createdAt.toISOString(), method: 'iosAlarmKit', ...extra };
}

const base = { now: NOW, wakeAt: WAKE, use24h: false, method: 'iosAlarmKit' as const };

it('기록이 없으면 none', () => {
  expect(getAlarmState({ ...base, logs: [] })).toEqual({ kind: 'none', lastLabel: null });
});

it('같은 기상 시각으로 맞춰져 있으면 set', () => {
  const s = getAlarmState({ ...base, logs: [log(WAKE, at(2026, 12, 2, 21, 50))] });
  expect(s.kind).toBe('set');
});

it('맞춘 뒤 기상 시각이 바뀌었으면 stale (다시 맞추기)', () => {
  const s = getAlarmState({ ...base, wakeAt: at(2026, 12, 3, 8, 10), logs: [log(WAKE, at(2026, 12, 2, 21, 50))] });
  expect(s.kind).toBe('stale');
});

it('이미 울린(지난) 알람은 none', () => {
  const s = getAlarmState({ ...base, logs: [log(at(2026, 12, 2, 7, 55), at(2026, 12, 1, 23, 0))] });
  expect(s.kind).toBe('none');
});

it('끈 알람은 none', () => {
  const s = getAlarmState({
    ...base,
    logs: [log(WAKE, at(2026, 12, 2, 21, 50), { cancelledAt: at(2026, 12, 2, 21, 55).toISOString() })],
  });
  expect(s.kind).toBe('none');
});

it('가장 최근 기록 기준', () => {
  const logs = [log(at(2026, 12, 3, 7, 30), at(2026, 12, 2, 20, 0), { id: 'old' }), log(WAKE, at(2026, 12, 2, 21, 0))];
  expect(getAlarmState({ ...base, logs }).kind).toBe('set');
});

describe('안드로이드 시계 앱: 지난 알람 안내', () => {
  const android = { ...base, method: 'androidClock' as const };

  it('어제 맞춘 알람', () => {
    const logs = [log(at(2026, 12, 2, 7, 30), at(2026, 12, 1, 23, 0), { method: 'androidClock' })];
    expect(getAlarmState({ ...android, logs })).toEqual({ kind: 'none', lastLabel: '어제 맞춘 알람: 오전 7:30' });
  });

  it('일주일 넘은 기록은 안내 안 함', () => {
    const logs = [log(at(2026, 11, 20, 7, 0), at(2026, 11, 19, 23, 0), { method: 'androidClock' })];
    expect(getAlarmState({ ...android, logs }).lastLabel).toBeNull();
  });

  it('아이폰 방식에서는 안내 안 함', () => {
    const logs = [log(at(2026, 12, 2, 7, 30), at(2026, 12, 1, 23, 0))];
    expect(getAlarmState({ ...base, logs }).lastLabel).toBeNull();
  });
});

describe('restAlarmLog (쉬는 날 남은 알람)', () => {
  const FRI_23 = at(2026, 12, 4, 23, 0);
  const SAT = '2026-12-05';

  it('토 07:00 알람(목에 맞춤, 취소 안 됨) → 그 기록', () => {
    const l = log(at(2026, 12, 5, 7, 0), at(2026, 12, 3, 22, 0));
    expect(restAlarmLog([l], FRI_23, SAT)).toEqual(l);
  });

  it('끈 알람은 null', () => {
    const l = log(at(2026, 12, 5, 7, 0), at(2026, 12, 3, 22, 0), { cancelledAt: at(2026, 12, 4, 1, 0).toISOString() });
    expect(restAlarmLog([l], FRI_23, SAT)).toBeNull();
  });

  it('쉬는 날 낮 12시 이후 알람은 null', () => {
    expect(restAlarmLog([log(at(2026, 12, 5, 13, 0), at(2026, 12, 3, 22, 0))], FRI_23, SAT)).toBeNull();
  });

  it('이미 울린(지난) 알람은 null', () => {
    expect(restAlarmLog([log(at(2026, 12, 5, 7, 0), at(2026, 12, 3, 22, 0))], at(2026, 12, 5, 8, 0), SAT)).toBeNull();
  });

  it('가장 최근 기록이 아니면 null', () => {
    const old = log(at(2026, 12, 5, 7, 0), at(2026, 12, 3, 22, 0), { id: 'old' });
    const newer = log(at(2026, 12, 4, 7, 0), at(2026, 12, 3, 23, 0), { id: 'new' });
    expect(restAlarmLog([old, newer], FRI_23, SAT)).toBeNull();
  });

  it('기록이 없으면 null', () => {
    expect(restAlarmLog([], FRI_23, SAT)).toBeNull();
  });
});
