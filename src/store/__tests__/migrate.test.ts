import { createDefaultState } from '../defaults';
import { migrateState } from '../migrate';

const NOW = new Date(2026, 11, 1, 22, 0);

function v1(bedtimeReminderMin: 0 | 10 | 30 | null, target = 450) {
  const s = createDefaultState(NOW, 'ios');
  const { bedtimeReminderOn, ...oldSettings } = s.settings;
  return {
    ...s,
    schemaVersion: 1,
    settings: { ...oldSettings, bedtimeReminderMin, targetSleepMin: target },
    lastInput: { ...s.lastInput, targetSleepMin: target },
  };
}

describe('v1 → v2', () => {
  it('취침 알림이 꺼져 있던 사람은 꺼짐 + 기본 10분 전', () => {
    const s = migrateState(v1(null), 1);
    expect(s.schemaVersion).toBe(3);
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

  it('루틴·출발 시간은 그대로', () => {
    const old = v1(null);
    const s = migrateState(old, 1);
    expect(s.presets).toEqual(old.presets);
    expect(s.lastInput.departTime).toBe(old.lastInput.departTime);
  });
});

function v2() {
  const s = createDefaultState(NOW, 'ios');
  const { sleepSound, sleepTimerMin, ...oldSettings } = s.settings;
  return { ...s, schemaVersion: 2, settings: { ...oldSettings, themeMode: 'light', targetSleepMin: 480 } };
}

describe('v2 → v3', () => {
  it('잠 소리 기본값을 채운다', () => {
    const old = v2();
    const s = migrateState(old, 2);
    expect(s.schemaVersion).toBe(3);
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

  it('v1 데이터도 v3까지 한 번에 올라간다', () => {
    const s = migrateState(v1(10), 1);
    expect(s.schemaVersion).toBe(3);
    expect(s.settings).toMatchObject({ bedtimeReminderOn: true, sleepSound: 'rain', sleepTimerMin: 30 });
  });
});
