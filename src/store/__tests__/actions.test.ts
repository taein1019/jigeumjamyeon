import { activePreset, addAlarmLog, cancelAlarmLog, selectPreset, setDepartTime, setTargetSleep, setWakeTime } from '../actions';
import { createDefaultPreset, createDefaultState, defaultAlarmMethod } from '../defaults';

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
    expect(s.lastInput).toEqual({ departTime: '09:00', targetSleepMin: 450 });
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

describe('setDepartTime', () => {
  it('lastInput만 바꾸고 프리셋 기본값은 그대로', () => {
    const s = createDefaultState(NOW, 'ios');
    const next = setDepartTime(s, '08:30');
    expect(next.lastInput.departTime).toBe('08:30');
    expect(next.presets[0].defaultDepartTime).toBe('09:00');
    expect(s.lastInput.departTime).toBe('09:00'); // 원본 불변
  });

  it('잘못된 형식은 에러', () => {
    expect(() => setDepartTime(createDefaultState(NOW, 'ios'), '8:30')).toThrow();
  });
});

describe('setWakeTime', () => {
  it('직접 정한 기상 시각을 lastInput에 저장하고, null이면 자동으로 되돌린다', () => {
    const s = createDefaultState(NOW, 'ios');
    expect(s.lastInput.wakeTime).toBeUndefined();
    const fixed = setWakeTime(s, '07:30');
    expect(fixed.lastInput.wakeTime).toBe('07:30');
    expect(setWakeTime(fixed, null).lastInput.wakeTime).toBeUndefined();
  });

  it('잘못된 형식은 에러', () => {
    expect(() => setWakeTime(createDefaultState(NOW, 'ios'), '7:30')).toThrow();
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
  it('프리셋을 바꾸면 그 프리셋의 기본 출발 시간이 들어간다', () => {
    const s = createDefaultState(NOW, 'ios');
    const weekend = { ...createDefaultPreset(NOW, '주말 약속'), defaultDepartTime: '11:00', sortOrder: 1 };
    const withTwo = { ...s, presets: [...s.presets, weekend] };
    const next = selectPreset(setDepartTime(withTwo, '07:00'), weekend.id);
    expect(next.settings.activePresetId).toBe(weekend.id);
    expect(next.lastInput.departTime).toBe('11:00');
    expect(activePreset(next).name).toBe('주말 약속');
  });

  it('없는 ID면 그대로', () => {
    const s = createDefaultState(NOW, 'ios');
    expect(selectPreset(s, 'nope')).toBe(s);
  });
});
