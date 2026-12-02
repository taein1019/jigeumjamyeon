import {
  computeSleep,
  hhmmToDate,
  resolveDepartAt,
  resolveWakeAt,
  toHHmm,
  type CalcInput,
  type PrepItemInput,
} from '../sleepCalc';

/** 로컬 시각으로 Date 만들기 (month는 1부터). */
const at = (y: number, mo: number, d: number, h: number, mi: number, s = 0) =>
  new Date(y, mo - 1, d, h, mi, s);

const hm = (date: Date) =>
  `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;

// 첫 실행 기본 항목: 씻기 30 + 밥 20 + 옷 10 + (화장 15 꺼짐) + 이동 준비 5 = 65분
const DEFAULT_ITEMS: PrepItemInput[] = [
  { id: 'wash', name: '씻기', minutes: 30, enabled: true },
  { id: 'eat', name: '밥 먹기', minutes: 20, enabled: true },
  { id: 'dress', name: '옷 입기', minutes: 10, enabled: true },
  { id: 'makeup', name: '화장/머리', minutes: 15, enabled: false },
  { id: 'go', name: '이동 준비', minutes: 5, enabled: true },
];

function input(now: Date, departTime: string, over: Partial<Omit<CalcInput, 'now' | 'departAt'>> = {}): CalcInput {
  return {
    now,
    departAt: resolveDepartAt(now, departTime).departAt,
    prepItems: DEFAULT_ITEMS,
    bufferMin: 0,
    fallAsleepMin: 15,
    targetSleepMin: 450,
    cycleMode: false,
    ...over,
  };
}

describe('테스트 환경', () => {
  it('기본 타임존은 Asia/Seoul (UTC+9) — npm test가 TZ를 고정한다', () => {
    expect(at(2026, 12, 1, 0, 0).getTimezoneOffset()).toBe(-540);
  });
});

describe('HH:mm 변환', () => {
  it('toHHmm은 두 자리로', () => {
    expect(toHHmm(at(2026, 12, 1, 7, 5))).toBe('07:05');
    expect(toHHmm(at(2026, 12, 1, 23, 59))).toBe('23:59');
  });
  it('hhmmToDate는 기준일의 그 시각', () => {
    expect(hhmmToDate('08:30', at(2026, 12, 1, 22, 15, 40))).toEqual(at(2026, 12, 1, 8, 30));
  });
  it('왕복해도 같다', () => {
    expect(toHHmm(hhmmToDate('00:10'))).toBe('00:10');
  });
});

describe('resolveDepartAt — 지금 이후 가장 먼저 오는 그 시:분', () => {
  it('밤 23:40에 09:00 입력 → 내일 09:00', () => {
    const r = resolveDepartAt(at(2026, 12, 1, 23, 40), '09:00');
    expect(r.departAt).toEqual(at(2026, 12, 2, 9, 0));
    expect(r.departDay).toBe('tomorrow');
  });

  it('새벽 01:20에 09:00 입력 → 오늘 09:00', () => {
    const r = resolveDepartAt(at(2026, 12, 2, 1, 20), '09:00');
    expect(r.departAt).toEqual(at(2026, 12, 2, 9, 0));
    expect(r.departDay).toBe('today');
  });

  it('08:50에 09:00 입력 → 오늘 09:00', () => {
    const r = resolveDepartAt(at(2026, 12, 2, 8, 50), '09:00');
    expect(r.departAt).toEqual(at(2026, 12, 2, 9, 0));
    expect(r.departDay).toBe('today');
  });

  it('지금과 같은 분이면 내일로 본다', () => {
    const r = resolveDepartAt(at(2026, 12, 2, 9, 0, 30), '09:00');
    expect(r.departAt).toEqual(at(2026, 12, 3, 9, 0));
    expect(r.departDay).toBe('tomorrow');
  });

  it('월말·연말도 다음 날로 넘어간다', () => {
    const r = resolveDepartAt(at(2026, 12, 31, 22, 0), '07:30');
    expect(r.departAt).toEqual(at(2027, 1, 1, 7, 30));
  });

  it.each(['9:00', '24:00', '09:60', 'abc', ''])('잘못된 시각 "%s"은 에러', (bad) => {
    expect(() => resolveDepartAt(at(2026, 12, 1, 22, 0), bad)).toThrow();
  });
});

describe('computeSleep', () => {
  it('기본: 22:00, 출발 09:00, 준비 65분 → 기상 07:55 / 지금 자면 9h40m / 자야 할 시각 00:10', () => {
    const r = computeSleep(input(at(2026, 12, 1, 22, 0), '09:00'));
    expect(r.prepTotalMin).toBe(65);
    expect(r.wakeAt).toEqual(at(2026, 12, 2, 7, 55));
    expect(r.sleepNowMin).toBe(9 * 60 + 40);
    expect(r.bedAt).toEqual(at(2026, 12, 2, 0, 10));
    expect(r.untilBedMin).toBe(2 * 60 + 10);
    expect(r.status).toBe('ok');
    expect(r.departDay).toBe('tomorrow');
    expect(r.lateMin).toBe(0);
  });

  it('초 단위는 버리고 분 단위로 계산한다 (22:00:59도 9h40m)', () => {
    const r = computeSleep(input(at(2026, 12, 1, 22, 0, 59), '09:00'));
    expect(r.sleepNowMin).toBe(580);
  });

  it('새벽 01:30에 출발 08:00 → 같은 날 08:00 기준', () => {
    const r = computeSleep(input(at(2026, 12, 2, 1, 30), '08:00'));
    expect(r.departDay).toBe('today');
    expect(r.wakeAt).toEqual(at(2026, 12, 2, 6, 55));
    expect(r.sleepNowMin).toBe(5 * 60 + 10);
    expect(r.bedAt).toEqual(at(2026, 12, 1, 23, 10));
    expect(r.status).toBe('bedPassed');
  });

  it('bedPassed: 자야 할 시각은 지났지만 아직 3시간 이상 잘 수 있음', () => {
    const r = computeSleep(input(at(2026, 12, 2, 0, 30), '09:00'));
    expect(r.status).toBe('bedPassed');
    expect(r.untilBedMin).toBe(-20);
    expect(r.sleepNowMin).toBe(7 * 60 + 10);
  });

  it('자야 할 시각과 정확히 같으면 아직 ok', () => {
    const r = computeSleep(input(at(2026, 12, 2, 0, 10), '09:00'));
    expect(r.untilBedMin).toBe(0);
    expect(r.status).toBe('ok');
  });

  it('tooShort: 지금 자도 3시간 미만', () => {
    const r = computeSleep(input(at(2026, 12, 2, 5, 0), '09:00'));
    expect(r.sleepNowMin).toBe(160);
    expect(r.status).toBe('tooShort');
  });

  it('정확히 3시간이면 tooShort가 아니다', () => {
    // 기상 07:55 − 잠들기 15분 − 180분 = 04:40
    const r = computeSleep(input(at(2026, 12, 2, 4, 40), '09:00'));
    expect(r.sleepNowMin).toBe(180);
    expect(r.status).toBe('bedPassed');
  });

  it('wakePassed: 준비 시간이 출발까지 남은 시간보다 김 → 늦는 분 계산', () => {
    const r = computeSleep(input(at(2026, 12, 2, 8, 20), '09:00'));
    expect(r.status).toBe('wakePassed');
    expect(r.lateMin).toBe(25);
    expect(r.sleepNowMin).toBe(0);
  });

  it('기상 시각과 지금이 같으면 늦지 않았지만 잘 시간은 없음 → tooShort', () => {
    const r = computeSleep(input(at(2026, 12, 2, 7, 55), '09:00'));
    expect(r.lateMin).toBe(0);
    expect(r.sleepNowMin).toBe(0);
    expect(r.status).toBe('tooShort');
  });

  it('준비 항목이 전부 꺼지면 기상 = 출발 − 여유', () => {
    const items = DEFAULT_ITEMS.map((i) => ({ ...i, enabled: false }));
    const r = computeSleep(input(at(2026, 12, 1, 22, 0), '09:00', { prepItems: items, bufferMin: 10 }));
    expect(r.prepTotalMin).toBe(10);
    expect(r.wakeAt).toEqual(at(2026, 12, 2, 8, 50));
  });

  it('여유 시간은 준비 총합에 더해진다', () => {
    const r = computeSleep(input(at(2026, 12, 1, 22, 0), '09:00', { bufferMin: 15 }));
    expect(r.prepTotalMin).toBe(80);
    expect(r.wakeAt).toEqual(at(2026, 12, 2, 7, 40));
  });

  it('목표 수면·잠들기 시간을 바꾸면 자야 할 시각이 바뀐다', () => {
    const r = computeSleep(input(at(2026, 12, 1, 22, 0), '09:00', { targetSleepMin: 480, fallAsleepMin: 30 }));
    expect(r.bedAt).toEqual(at(2026, 12, 1, 23, 25));
    expect(r.sleepNowMin).toBe(9 * 60 + 25);
  });

  it('잘못된 분 값(음수·NaN)은 에러', () => {
    expect(() => computeSleep(input(at(2026, 12, 1, 22, 0), '09:00', { bufferMin: -5 }))).toThrow();
    expect(() => computeSleep(input(at(2026, 12, 1, 22, 0), '09:00', { fallAsleepMin: NaN }))).toThrow();
  });
});

describe('수면 주기 추천 (90분)', () => {
  it('cycleMode가 꺼져 있으면 후보 없음', () => {
    const r = computeSleep(input(at(2026, 12, 1, 22, 0), '09:00'));
    expect(r.cycleOptions).toBeUndefined();
  });

  it('6·5·4·3주기 후보를 긴 것부터', () => {
    const r = computeSleep(input(at(2026, 12, 1, 22, 0), '09:00', { cycleMode: true }));
    expect(r.cycleOptions?.map((o) => [hm(o.bedAt), o.cycles, o.sleepMin])).toEqual([
      ['22:40', 6, 540],
      ['00:10', 5, 450],
      ['01:40', 4, 360],
      ['03:10', 3, 270],
    ]);
  });

  it('지금 이전인 후보는 제외', () => {
    const r = computeSleep(input(at(2026, 12, 1, 23, 0), '09:00', { cycleMode: true }));
    expect(r.cycleOptions?.map((o) => o.cycles)).toEqual([5, 4, 3]);
  });

  it('지금과 같은 시각의 후보는 포함', () => {
    const r = computeSleep(input(at(2026, 12, 1, 22, 40), '09:00', { cycleMode: true }));
    expect(r.cycleOptions?.[0].cycles).toBe(6);
  });

  it('wakePassed면 후보 없음(빈 배열)', () => {
    const r = computeSleep(input(at(2026, 12, 2, 8, 20), '09:00', { cycleMode: true }));
    expect(r.cycleOptions).toEqual([]);
  });
});

describe('일어날 시간 직접 정하기', () => {
  const NOW = at(2026, 12, 1, 22, 0);
  const DEPART = at(2026, 12, 2, 9, 0);

  it('resolveWakeAt: 출발 전 가장 가까운 그 시각', () => {
    expect(resolveWakeAt(NOW, DEPART, '07:30')).toEqual({ wakeAt: at(2026, 12, 2, 7, 30) });
    expect(resolveWakeAt(NOW, DEPART, '23:30')).toEqual({ wakeAt: at(2026, 12, 1, 23, 30) });
  });

  it('출발과 같은 시각까지는 된다', () => {
    expect(resolveWakeAt(NOW, DEPART, '09:00')).toEqual({ wakeAt: DEPART });
  });

  it('지금보다 이르면 past', () => {
    expect(resolveWakeAt(NOW, DEPART, '21:30')).toEqual({ problem: 'past' });
    expect(resolveWakeAt(NOW, DEPART, '22:00')).toEqual({ problem: 'past' });
  });

  it('출발보다 12시간 넘게 앞서면 tooFar (출발보다 늦은 시각을 고른 경우 포함)', () => {
    const early = at(2026, 12, 1, 18, 0);
    expect(resolveWakeAt(early, DEPART, '20:30')).toEqual({ problem: 'tooFar' });
    expect(resolveWakeAt(early, DEPART, '21:00')).toEqual({ wakeAt: at(2026, 12, 1, 21, 0) });
    expect(resolveWakeAt(NOW, DEPART, '09:30')).toEqual({ problem: 'past' });
    expect(resolveWakeAt(at(2026, 12, 2, 0, 0), DEPART, '09:30')).toEqual({ problem: 'past' });
  });

  it('직접 정한 기상 시각으로 계산하고, 준비하고 남는 시간을 알려준다', () => {
    const r = computeSleep(input(NOW, '09:00', { wakeAt: at(2026, 12, 2, 7, 30) }));
    expect(r.wakeFixed).toBe(true);
    expect(r.wakeAt).toEqual(at(2026, 12, 2, 7, 30));
    expect(r.autoWakeAt).toEqual(at(2026, 12, 2, 7, 55));
    expect(r.spareMin).toBe(25);
    expect(r.sleepNowMin).toBe(9 * 60 + 15);
    expect(hm(r.bedAt)).toBe('23:45');
    expect(r.status).toBe('ok');
  });

  it('자동보다 늦게 정하면 spareMin이 음수', () => {
    const r = computeSleep(input(NOW, '09:00', { wakeAt: at(2026, 12, 2, 8, 10) }));
    expect(r.spareMin).toBe(-15);
  });

  it('자동이면 wakeFixed false, spareMin 0, autoWakeAt = wakeAt', () => {
    const r = computeSleep(input(NOW, '09:00'));
    expect(r.wakeFixed).toBe(false);
    expect(r.spareMin).toBe(0);
    expect(r.autoWakeAt).toEqual(r.wakeAt);
  });
});
