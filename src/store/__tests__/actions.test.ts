import {
  activePreset,
  addAlarmLog,
  cancelAlarmLog,
  recordDinoTap,
  clearNightOverride,
  resetNightDepart,
  selectPreset,
  setNightDepart,
  setNightRest,
  setNightWake,
  setNightWork,
  setTargetSleep,
  setWeekday,
} from '../actions';
import { createDefaultPreset, createDefaultState, defaultAlarmMethod } from '../defaults';
import type { NightOverride, PersistedState } from '../types';

const NOW = new Date(2026, 11, 1, 22, 0);

describe('기본 상태', () => {
  const s = createDefaultState(NOW, 'ios');

  it('평일 출근 프리셋 하나, 기본 항목 합계 65분(화장/머리는 꺼짐)', () => {
    expect(s.presets).toHaveLength(1);
    const p = s.presets[0];
    expect(p.name).toBe('평일 출근');
    expect(p.items.map((i) => [i.name, i.minutes, i.enabled])).toEqual([
      ['씻기', 30, true],
      ['밥 먹기', 20, true],
      ['옷 입기', 10, true],
      ['화장/머리', 15, false],
      ['이동 준비', 5, true],
    ]);
    expect(p.items.filter((i) => i.enabled).reduce((a, i) => a + i.minutes, 0)).toBe(65);
  });

  it('설정 기본값', () => {
    expect(s.settings).toMatchObject({
      fallAsleepMin: 15,
      targetSleepMin: 450,
      cycleMode: false,
      use24h: false,
      bedtimeReminderOn: false,
      bedtimeReminderMin: 10,
      themeMode: 'dark',
      alarmMethod: 'iosAlarmKit',
      onboardingDone: false,
    });
    expect(s.lastInput).toEqual({ targetSleepMin: 450 });
    expect(s.schemaVersion).toBe(6);
    expect(s.dinoTaps).toBe(0);
    expect(s.settings.weekSchedule).toEqual(Array(7).fill(s.presets[0].id));
    expect(activePreset(s).id).toBe(s.presets[0].id);
  });

  it('플랫폼별 기본 알람 방식', () => {
    expect(defaultAlarmMethod('android')).toBe('androidClock');
    expect(defaultAlarmMethod('ios')).toBe('iosAlarmKit');
    expect(defaultAlarmMethod('web')).toBe('localNotification');
  });

  it('항목 ID는 모두 다르다', () => {
    const ids = s.presets[0].items.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('setTargetSleep', () => {
  it('6~9시간 범위로 제한', () => {
    const s = createDefaultState(NOW, 'ios');
    expect(setTargetSleep(s, 480).lastInput.targetSleepMin).toBe(480);
    expect(setTargetSleep(s, 120).lastInput.targetSleepMin).toBe(360);
    expect(setTargetSleep(s, 700).lastInput.targetSleepMin).toBe(540);
  });
});

describe('addAlarmLog', () => {
  it('최근 것이 앞, 14개까지만', () => {
    let s = createDefaultState(NOW, 'ios');
    for (let i = 0; i < 20; i++) {
      const created = new Date(2026, 10, i + 1, 23, 0).toISOString();
      s = addAlarmLog(s, { id: `a${i}`, wakeAt: created, createdAt: created, method: 'iosAlarmKit' });
    }
    expect(s.alarmLogs).toHaveLength(14);
    expect(s.alarmLogs[0].id).toBe('a19');
    expect(s.alarmLogs.at(-1)!.id).toBe('a6');
  });
});

describe('cancelAlarmLog', () => {
  it('끈 시각만 적고 기록은 남긴다', () => {
    const created = new Date(2026, 11, 1, 22, 0).toISOString();
    const s = addAlarmLog(createDefaultState(NOW, 'ios'), {
      id: 'a', wakeAt: created, createdAt: created, method: 'iosAlarmKit',
    });
    const next = cancelAlarmLog(s, 'a', new Date(2026, 11, 1, 22, 5));
    expect(next.alarmLogs).toHaveLength(1);
    expect(next.alarmLogs[0].cancelledAt).toBe(new Date(2026, 11, 1, 22, 5).toISOString());
  });
});

describe('selectPreset', () => {
  it('편집 대상(activePresetId)만 바꾸고 요일표·그 밤 예외는 그대로', () => {
    const s = createDefaultState(NOW, 'ios');
    const weekend = { ...createDefaultPreset(NOW, '주말 약속'), defaultDepartTime: '11:00', sortOrder: 1 };
    const override: NightOverride = { date: '2026-12-02', kind: 'work', presetId: s.presets[0].id, departTime: '07:00' };
    const withTwo = { ...s, presets: [...s.presets, weekend], lastInput: { ...s.lastInput, nightOverride: override } };
    const next = selectPreset(withTwo, weekend.id);
    expect(next.settings.activePresetId).toBe(weekend.id);
    expect(activePreset(next).name).toBe('주말 약속');
    expect(next.settings.weekSchedule).toBe(withTwo.settings.weekSchedule);
    expect(next.lastInput).toBe(withTwo.lastInput);
  });

  it('없는 ID면 그대로', () => {
    const s = createDefaultState(NOW, 'ios');
    expect(selectPreset(s, 'nope')).toBe(s);
  });
});

// ── 그 밤 예외 ──────────────────────────────────────────

/** 루틴 p(기본 07:30), 월~금 p · 토·일 쉬는 날. 2026-12-03 = 목, 12-04 = 금, 12-05 = 토 */
function week(nightOverride?: NightOverride): PersistedState {
  const s = createDefaultState(NOW, 'ios');
  const p = { ...s.presets[0], id: 'p', defaultDepartTime: '07:30' };
  const q = { ...createDefaultPreset(NOW, '주말 약속'), id: 'q', defaultDepartTime: '11:00', sortOrder: 1 };
  return {
    ...s,
    presets: [p, q],
    settings: { ...s.settings, activePresetId: 'p', weekSchedule: [null, 'p', 'p', 'p', 'p', 'p', null] },
    lastInput: nightOverride ? { ...s.lastInput, nightOverride } : s.lastInput,
  };
}
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m);
const THU_23 = at(3, 23);
const override = (s: PersistedState) => s.lastInput.nightOverride;

describe('setNightDepart', () => {
  it('목 23:00 06:30 → 금 출근 예외, 루틴 기본값(07:30)으로 다시 고르면 예외 삭제', () => {
    const once = setNightDepart(week(), THU_23, '06:30');
    expect(override(once)).toEqual({ date: '2026-12-04', kind: 'work', presetId: 'p', departTime: '06:30' });
    const back = setNightDepart(once, THU_23, '07:30');
    expect(back.lastInput).not.toHaveProperty('nightOverride');
  });

  it('고른 시각이 지금보다 이르면 내일 — 금 02:00에 01:00 → 토요일 날짜, 루틴은 지금 결과(금)의 루틴', () => {
    const next = setNightDepart(week(), at(4, 2), '01:00');
    expect(override(next)).toEqual({ date: '2026-12-05', kind: 'work', presetId: 'p', departTime: '01:00' });
  });

  it('그 날짜가 쉬는 날이고 지금 결과도 쉬는 날이면 편집 중인 루틴', () => {
    // 토 13:00 → 결과는 일(쉬는 날). 10:00을 고르면 일요일 날짜
    const s = { ...week(), settings: { ...week().settings, activePresetId: 'q' } };
    const next = setNightDepart(s, at(5, 13), '10:00');
    expect(override(next)).toEqual({ date: '2026-12-06', kind: 'work', presetId: 'q', departTime: '10:00' });
  });

  it('같은 날짜의 출근 예외에 있던 기상 시각과 루틴은 유지', () => {
    const s = week({ date: '2026-12-04', kind: 'work', presetId: 'q', wakeTime: '06:00' });
    const next = setNightDepart(s, THU_23, '08:00');
    expect(override(next)).toEqual({
      date: '2026-12-04', kind: 'work', presetId: 'q', departTime: '08:00', wakeTime: '06:00',
    });
  });

  it('기상 시각이 있는 예외에서 루틴 기본값으로 다시 고르면 departTime만 지우고 기상 시각은 유지', () => {
    const s = week({ date: '2026-12-04', kind: 'work', presetId: 'p', wakeTime: '05:30' });
    const next = setNightDepart(s, THU_23, '07:30');
    expect(override(next)).toEqual({ date: '2026-12-04', kind: 'work', presetId: 'p', wakeTime: '05:30' });
  });

  it('잘못된 형식은 에러', () => {
    expect(() => setNightDepart(week(), THU_23, '6:30')).toThrow();
  });
});

describe('resetNightDepart', () => {
  it('출발 시간만 바꾼 예외는 통째로 삭제', () => {
    const s = week({ date: '2026-12-04', kind: 'work', presetId: 'p', departTime: '06:30' });
    expect(resetNightDepart(s).lastInput).not.toHaveProperty('nightOverride');
  });

  it('기상 시각도 있으면 기상 시각만 남는다', () => {
    const s = week({ date: '2026-12-04', kind: 'work', presetId: 'p', departTime: '06:30', wakeTime: '05:30' });
    expect(override(resetNightDepart(s))).toEqual({ date: '2026-12-04', kind: 'work', presetId: 'p', wakeTime: '05:30' });
  });

  it('출근 예외가 아니면 그대로', () => {
    const rest = week({ date: '2026-12-04', kind: 'rest' });
    expect(resetNightDepart(rest)).toBe(rest);
    const none = week();
    expect(resetNightDepart(none)).toBe(none);
  });
});

describe('setNightWake', () => {
  it('지금 결과 날짜의 출근 예외에 기상 시각을 넣고, null이면 지운다 (요일표와 같아지면 예외 삭제)', () => {
    const fixed = setNightWake(week(), THU_23, '06:00');
    expect(override(fixed)).toEqual({ date: '2026-12-04', kind: 'work', presetId: 'p', wakeTime: '06:00' });
    const auto = setNightWake(fixed, THU_23, null);
    expect(auto.lastInput).not.toHaveProperty('nightOverride');
  });

  it('출발 시간 예외는 남기고 기상 시각만 지운다', () => {
    const s = week({ date: '2026-12-04', kind: 'work', presetId: 'p', departTime: '08:00', wakeTime: '06:00' });
    expect(override(setNightWake(s, THU_23, null))).toEqual({
      date: '2026-12-04', kind: 'work', presetId: 'p', departTime: '08:00',
    });
  });

  it('쉬는 날 결과면 상태 그대로', () => {
    const s = week();
    expect(setNightWake(s, at(5, 13), '08:00')).toBe(s);
  });

  it('기상 시각이 지난 아침(목 06:40)에는 다음 밤(금)의 기상 시각을 정한다', () => {
    expect(override(setNightWake(week(), at(3, 6, 40), '06:00'))).toEqual({
      date: '2026-12-04', kind: 'work', presetId: 'p', wakeTime: '06:00',
    });
  });

  it('잘못된 형식은 에러', () => {
    expect(() => setNightWake(week(), THU_23, '6:00')).toThrow();
  });
});

describe('setNightRest / setNightWork', () => {
  it('목 23:00 내일은 쉬어요 → 금 쉬는 날 예외, 이어서 내일은 나가요(p) → 예외 삭제(되돌리기)', () => {
    const rest = setNightRest(week(), THU_23);
    expect(override(rest)).toEqual({ date: '2026-12-04', kind: 'rest' });
    const work = setNightWork(rest, THU_23, 'p');
    expect(work.lastInput).not.toHaveProperty('nightOverride');
  });

  it('쉬는 날 결과에서 setNightRest는 그대로', () => {
    const s = week();
    expect(setNightRest(s, at(5, 13))).toBe(s);
  });

  it('쉬는 날(일) 결과에서 다른 루틴으로 나가요 → 그 날짜의 출근 예외', () => {
    expect(override(setNightWork(week(), at(5, 13), 'q'))).toEqual({ date: '2026-12-06', kind: 'work', presetId: 'q' });
  });

  it('토요일 새벽(정오 전)은 오늘(토) 날짜로', () => {
    expect(override(setNightWork(week(), at(5, 1), 'p'))).toEqual({ date: '2026-12-05', kind: 'work', presetId: 'p' });
  });

  it('출근 날 결과에서 setNightWork, 없는 루틴이면 그대로', () => {
    const s = week();
    expect(setNightWork(s, THU_23, 'q')).toBe(s);
    expect(setNightWork(s, at(5, 13), 'nope')).toBe(s);
  });

  it('기상 시각(06:25)이 지난 목 06:40: 쉬어요는 화면에 보이는 다음 밤(금)에', () => {
    expect(override(setNightRest(week(), at(3, 6, 40)))).toEqual({ date: '2026-12-04', kind: 'rest' });
  });

  it('그날 아침 기록이 있으면 기상 시각 전(목 06:10)이라도 다음 밤(금)에', () => {
    const s = { ...week(), sleepLogs: [{ date: '2026-12-03', skipped: true as const }] };
    expect(override(setNightRest(s, at(3, 6, 10)))).toEqual({ date: '2026-12-04', kind: 'rest' });
  });

  it('쉬는 날을 출근으로 바꾼 예외에서 다시 쉬어요 → 요일표와 같으므로 예외 삭제', () => {
    const work = setNightWork(week(), at(5, 13), 'q');
    const rest = setNightRest(work, at(5, 13));
    expect(rest.lastInput).not.toHaveProperty('nightOverride');
  });
});

describe('clearNightOverride', () => {
  it('예외를 지운다', () => {
    const s = week({ date: '2026-12-04', kind: 'rest' });
    expect(clearNightOverride(s).lastInput).toEqual({ targetSleepMin: 450 });
  });
});

describe('setWeekday', () => {
  it('요일을 루틴에 넣거나 쉬는 날(null)로, 그 밤 예외는 그대로', () => {
    const o: NightOverride = { date: '2026-12-04', kind: 'rest' };
    const s = week(o);
    const sat = setWeekday(s, 6, 'p');
    expect(sat.settings.weekSchedule).toEqual([null, 'p', 'p', 'p', 'p', 'p', 'p']);
    const mon = setWeekday(sat, 1, null);
    expect(mon.settings.weekSchedule).toEqual([null, null, 'p', 'p', 'p', 'p', 'p']);
    expect(override(mon)).toEqual(o);
    expect(s.settings.weekSchedule).toEqual([null, 'p', 'p', 'p', 'p', 'p', null]); // 원본 불변
  });

  it('없는 루틴이면 그대로', () => {
    const s = week();
    expect(setWeekday(s, 0, 'nope')).toBe(s);
  });
});

describe('recordDinoTap', () => {
  const base = createDefaultState(new Date('2026-12-06T10:00:00Z'), 'ios');
  it('0 → 1, 2 → 3', () => {
    expect(recordDinoTap({ ...base, dinoTaps: 0 }).dinoTaps).toBe(1);
    expect(recordDinoTap({ ...base, dinoTaps: 2 }).dinoTaps).toBe(3);
  });
  it('3에서 멈춘다', () => {
    expect(recordDinoTap({ ...base, dinoTaps: 3 }).dinoTaps).toBe(3);
  });
});
