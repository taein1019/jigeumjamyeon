import { resolveNight } from '@/lib/night';
import { computeSleep, resolveDepartAt, resolveWakeAt } from '@/lib/sleepCalc';

import { createDefaultPreset, createDefaultState } from '../defaults';
import { migrateState } from '../migrate';

const NOW = new Date(2026, 11, 1, 22, 0);

function v1(bedtimeReminderMin: 0 | 10 | 30 | null, target = 450) {
  const s = createDefaultState(NOW, 'ios');
  const { bedtimeReminderOn, sleepSound, sleepTimerMin, weekSchedule, ...oldSettings } = s.settings;
  return {
    ...s,
    schemaVersion: 1,
    settings: { ...oldSettings, bedtimeReminderMin, targetSleepMin: target },
    lastInput: { departTime: '09:00', targetSleepMin: target },
  };
}

describe('v1 → v2', () => {
  it('취침 알림이 꺼져 있던 사람은 꺼짐 + 기본 10분 전', () => {
    const s = migrateState(v1(null), 1);
    expect(s.schemaVersion).toBe(6);
    expect(s.settings.bedtimeReminderOn).toBe(false);
    expect(s.settings.bedtimeReminderMin).toBe(10);
  });

  it('켜 둔 사람은 켜짐 + 그 시점 유지', () => {
    const s = migrateState(v1(30), 1);
    expect(s.settings.bedtimeReminderOn).toBe(true);
    expect(s.settings.bedtimeReminderMin).toBe(30);
  });

  it('정각(0)도 켜진 것으로', () => {
    expect(migrateState(v1(0), 1).settings).toMatchObject({ bedtimeReminderOn: true, bedtimeReminderMin: 0 });
  });

  it('목표 수면은 6~9시간 범위로 맞춘다', () => {
    expect(migrateState(v1(null, 240), 1).settings.targetSleepMin).toBe(360);
    expect(migrateState(v1(null, 600), 1).lastInput.targetSleepMin).toBe(540);
    expect(migrateState(v1(null, 450), 1).settings.targetSleepMin).toBe(450);
  });

  it('루틴·출발 시간은 그대로 (출발 시간이 루틴 기본값과 같아서)', () => {
    const old = v1(null);
    const s = migrateState(old, 1);
    expect(s.presets).toEqual(old.presets);
    expect(s.presets[0].defaultDepartTime).toBe('09:00');
  });
});

function v2() {
  const s = createDefaultState(NOW, 'ios');
  const { sleepSound, sleepTimerMin, weekSchedule, ...oldSettings } = s.settings;
  return {
    ...s,
    schemaVersion: 2,
    settings: { ...oldSettings, themeMode: 'light', targetSleepMin: 480 },
    lastInput: { departTime: '09:00', targetSleepMin: 480 },
  };
}

describe('v2 → v3', () => {
  it('잠 소리 기본값을 채운다', () => {
    const old = v2();
    const s = migrateState(old, 2);
    expect(s.schemaVersion).toBe(6);
    expect(s.settings.sleepSound).toBe('rain');
    expect(s.settings.sleepTimerMin).toBe(30);
    expect(s.settings.themeMode).toBe('light');
    expect(s.settings.targetSleepMin).toBe(480);
    expect(s.presets).toEqual(old.presets);
  });

  it('이미 값이 있으면 덮지 않는다', () => {
    const old = { ...v2(), settings: { ...v2().settings, sleepSound: 'off', sleepTimerMin: 60 } };
    expect(migrateState(old, 2).settings).toMatchObject({ sleepSound: 'off', sleepTimerMin: 60 });
  });

  it('v1 데이터도 v6까지 한 번에 올라간다', () => {
    const s = migrateState(v1(10), 1);
    expect(s.schemaVersion).toBe(6);
    expect(s.settings).toMatchObject({ bedtimeReminderOn: true, sleepSound: 'rain', sleepTimerMin: 30 });
  });
});

/** 목요일 밤 10시 (2026-12-03) */
const THU_22 = new Date(2026, 11, 3, 22, 0);

/** v3 저장 데이터: 루틴 A(기본 09:00, 사용 중)·B(기본 10:00), 날짜 없는 메인 출발·기상 시각 */
function v3(lastInput: { departTime: string; wakeTime?: string }) {
  const s = createDefaultState(NOW, 'ios');
  const a = { ...createDefaultPreset(NOW, '평일 출근'), id: 'a', defaultDepartTime: '09:00', sortOrder: 0 };
  const b = { ...createDefaultPreset(NOW, '주말 약속'), id: 'b', defaultDepartTime: '10:00', sortOrder: 1 };
  const { weekSchedule, ...oldSettings } = s.settings;
  return {
    ...s,
    schemaVersion: 3,
    presets: [a, b],
    settings: { ...oldSettings, activePresetId: 'a' },
    lastInput: { ...lastInput, targetSleepMin: 450 },
  };
}

describe('v3 → v4', () => {
  it('요일표는 7칸 모두 사용 중이던 루틴, 메인 출발 시간은 그 루틴의 기본값으로', () => {
    const s = migrateState(v3({ departTime: '08:30' }), 3, THU_22);
    expect(s.schemaVersion).toBe(6);
    expect(s.presets.find((p) => p.id === 'a')!.defaultDepartTime).toBe('08:30');
    expect(s.presets.find((p) => p.id === 'b')!.defaultDepartTime).toBe('10:00');
    expect(s.settings.weekSchedule).toEqual(['a', 'a', 'a', 'a', 'a', 'a', 'a']);
    expect(s.lastInput).not.toHaveProperty('departTime');
    expect(s.lastInput).not.toHaveProperty('wakeTime');
    expect(s.lastInput.targetSleepMin).toBe(450);
    expect(s.lastInput.nightOverride).toBeUndefined();
  });

  it('메인 출발 시간이 루틴 기본값과 같으면 루틴은 그대로', () => {
    const old = v3({ departTime: '09:00' });
    const s = migrateState(old, 3, THU_22);
    expect(s.presets).toEqual(old.presets);
  });

  it('직접 정한 기상 시각은 그 밤(다음 아침 날짜)의 예외로 옮긴다', () => {
    const s = migrateState(v3({ departTime: '08:30', wakeTime: '07:00' }), 3, THU_22);
    expect(s.lastInput.nightOverride).toEqual({ date: '2026-12-04', kind: 'work', presetId: 'a', wakeTime: '07:00' });
  });

  it('출발 뒤라 쓸 수 없는 기상 시각은 버린다', () => {
    const s = migrateState(v3({ departTime: '08:30', wakeTime: '09:00' }), 3, THU_22);
    expect(s.lastInput.nightOverride).toBeUndefined();
    expect(s.lastInput).not.toHaveProperty('wakeTime');
  });

  it('업데이트 때 오늘 기상이 이미 지났으면 다음 출발 기준 그 밤 예외로 옮긴다', () => {
    const fri0730 = new Date(2026, 11, 4, 7, 30);
    const s = migrateState(v3({ departTime: '08:30', wakeTime: '07:00' }), 3, fri0730);
    expect(s.lastInput.nightOverride).toEqual({ date: '2026-12-05', kind: 'work', presetId: 'a', wakeTime: '07:00' });
  });

  describe('업데이트 전후 계산이 같다', () => {
    /** v3 방식: 날짜 없는 메인 출발·기상 시각 + 사용 중 루틴 */
    function v3Calc(old: ReturnType<typeof v3>, now: Date) {
      const preset = old.presets.find((p) => p.id === old.settings.activePresetId)!;
      const { departAt } = resolveDepartAt(now, old.lastInput.departTime);
      const fixed = old.lastInput.wakeTime ? resolveWakeAt(now, departAt, old.lastInput.wakeTime) : null;
      return computeSleep({
        now,
        departAt,
        wakeAt: fixed && 'wakeAt' in fixed ? fixed.wakeAt : undefined,
        prepItems: preset.items,
        bufferMin: preset.bufferMin,
        fallAsleepMin: old.settings.fallAsleepMin,
        targetSleepMin: old.lastInput.targetSleepMin,
        cycleMode: old.settings.cycleMode,
      });
    }

    /** v4 방식: resolveNight → 그 밤의 루틴·출발·기상 시각 (useSleepResult와 같은 순서) */
    function v4Calc(s: ReturnType<typeof migrateState>, now: Date) {
      const night = resolveNight(now, {
        presets: s.presets,
        weekSchedule: s.settings.weekSchedule,
        nightOverride: s.lastInput.nightOverride,
      });
      if (night.kind !== 'work') throw new Error('출근 날이어야 해요');
      const preset = s.presets.find((p) => p.id === night.presetId)!;
      const fixed = night.wakeTime ? resolveWakeAt(now, night.departAt, night.wakeTime) : null;
      return computeSleep({
        now,
        departAt: night.departAt,
        wakeAt: fixed && 'wakeAt' in fixed ? fixed.wakeAt : undefined,
        prepItems: preset.items,
        bufferMin: preset.bufferMin,
        fallAsleepMin: s.settings.fallAsleepMin,
        targetSleepMin: s.lastInput.targetSleepMin,
        cycleMode: s.settings.cycleMode,
      });
    }

    it('금 07:30에 업데이트해도 같은 날 22:00 계산이 같다', () => {
      const old = v3({ departTime: '08:30', wakeTime: '07:00' });
      const migrated = migrateState(old, 3, new Date(2026, 11, 4, 7, 30));
      const at = new Date(2026, 11, 4, 22, 0);
      const before = v3Calc(old, at);
      const after = v4Calc(migrated, at);
      expect(after.wakeFixed).toBe(true);
      expect(after.departAt).toEqual(before.departAt);
      expect(after.wakeAt).toEqual(before.wakeAt);
      expect(after.bedAt).toEqual(before.bedAt);
      expect(after.wakeFixed).toBe(before.wakeFixed);
    });

    it.each([
      ['목 22:00, 기상 직접 07:00', THU_22, { departTime: '08:30', wakeTime: '07:00' }],
      ['목 22:00, 쓸 수 없는 기상 09:00', THU_22, { departTime: '08:30', wakeTime: '09:00' }],
      ['목 22:00, 자동', THU_22, { departTime: '08:30' }],
      ['금 06:00 (오늘 출발 전), 기상 직접 07:00', new Date(2026, 11, 4, 6, 0), { departTime: '08:30', wakeTime: '07:00' }],
      ['금 07:30 (기상 뒤·출발 전), 기상 직접 07:00', new Date(2026, 11, 4, 7, 30), { departTime: '08:30', wakeTime: '07:00' }],
      ['토 01:00 (새벽), 자동', new Date(2026, 11, 5, 1, 0), { departTime: '08:30' }],
    ])('%s', (_name, now, lastInput) => {
      const old = v3(lastInput);
      const before = v3Calc(old, now);
      const after = v4Calc(migrateState(old, 3, now), now);
      expect(after.departAt).toEqual(before.departAt);
      expect(after.wakeAt).toEqual(before.wakeAt);
      expect(after.bedAt).toEqual(before.bedAt);
      expect(after.wakeFixed).toBe(before.wakeFixed);
    });
  });
});

describe('v4 → v5', () => {
  it('수면 기록과 잠들기 모드 열림이 빈 배열로 생기고 나머지는 그대로', () => {
    const { sleepLogs, sleepModeOpens, ...rest } = createDefaultState(NOW, 'ios');
    const v4 = { ...rest, schemaVersion: 4 };
    expect(migrateState(v4, 4)).toEqual({ ...rest, schemaVersion: 6, dinoTaps: 0, sleepLogs: [], sleepModeOpens: [] });
  });

  it('v1 데이터도 v6까지 한 번에 올라간다', () => {
    const s = migrateState(v1(10), 1);
    expect(s).toMatchObject({ schemaVersion: 6, dinoTaps: 0, sleepLogs: [], sleepModeOpens: [] });
  });
});

describe('v5 → v6', () => {
  it('dinoTaps 0이 생기고 sleepLogs·sleepModeOpens는 그대로', () => {
    const base = createDefaultState(NOW, 'ios');
    const v5 = {
      ...base,
      schemaVersion: 5,
      sleepLogs: [{ date: '2026-12-05', sleptAt: '2026-12-04T14:00:00.000Z', wokeAt: '2026-12-04T22:00:00.000Z', source: 'confirmed' }],
      sleepModeOpens: ['2026-12-05T13:00:00.000Z'],
    } as any;
    delete v5.dinoTaps;
    const s = migrateState(v5, 5);
    expect(s.schemaVersion).toBe(6);
    expect(s.dinoTaps).toBe(0);
    expect(s.sleepLogs).toEqual(v5.sleepLogs);
    expect(s.sleepModeOpens).toEqual(v5.sleepModeOpens);
  });
});
