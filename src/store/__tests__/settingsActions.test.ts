import { createDefaultState } from '../defaults';
import {
  completeOnboarding,
  resetOnboarding,
  setAlarmMethod,
  setBedtimeReminder,
  setCycleMode,
  setDefaultTargetSleep,
  setFallAsleep,
  setThemeMode,
  setUse24h,
} from '../settingsActions';

const fresh = () => createDefaultState(new Date(2026, 11, 1, 22, 0), 'ios');

describe('잠드는 데 걸리는 시간', () => {
  it('0~60분으로 제한', () => {
    const s = fresh();
    expect(setFallAsleep(s, 20).settings.fallAsleepMin).toBe(20);
    expect(setFallAsleep(s, -5).settings.fallAsleepMin).toBe(0);
    expect(setFallAsleep(s, 90).settings.fallAsleepMin).toBe(60);
  });
});

describe('기본 목표 수면 시간', () => {
  it('4~10시간, 30분 단위로 맞추고 메인 목표도 같이 바꾼다', () => {
    const s = fresh();
    const next = setDefaultTargetSleep(s, 480);
    expect(next.settings.targetSleepMin).toBe(480);
    expect(next.lastInput.targetSleepMin).toBe(480);
    expect(setDefaultTargetSleep(s, 100).settings.targetSleepMin).toBe(240);
    expect(setDefaultTargetSleep(s, 700).settings.targetSleepMin).toBe(600);
    expect(setDefaultTargetSleep(s, 470).settings.targetSleepMin).toBe(480);
  });
});

describe('켜고 끄기 · 선택', () => {
  it('수면 주기 추천, 24시간제', () => {
    const s = fresh();
    expect(setCycleMode(s, true).settings.cycleMode).toBe(true);
    expect(setUse24h(s, true).settings.use24h).toBe(true);
  });

  it('취침 알림은 끄기(null) / 0 / 10 / 30분 전만', () => {
    const s = fresh();
    expect(setBedtimeReminder(s, 10).settings.bedtimeReminderMin).toBe(10);
    expect(setBedtimeReminder(s, null).settings.bedtimeReminderMin).toBeNull();
    // @ts-expect-error 허용하지 않는 값
    expect(setBedtimeReminder(s, 15)).toBe(s);
  });

  it('테마', () => {
    const s = fresh();
    expect(setThemeMode(s, 'light').settings.themeMode).toBe('light');
    expect(setThemeMode(s, 'system').settings.themeMode).toBe('system');
  });

  it('알람 방식', () => {
    expect(setAlarmMethod(fresh(), 'localNotification').settings.alarmMethod).toBe('localNotification');
  });
});

describe('온보딩', () => {
  it('완료 / 다시 보기', () => {
    const done = completeOnboarding(fresh());
    expect(done.settings.onboardingDone).toBe(true);
    expect(resetOnboarding(done).settings.onboardingDone).toBe(false);
  });
});
