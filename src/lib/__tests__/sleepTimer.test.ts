import { isSleepOverAt, SLEEP_ALARM_GAP_MS, SLEEP_FADE_MS, sleepEndAt, sleepVolumeAt } from '../sleepTimer';

const MIN = 60000;
const START = Date.UTC(2026, 11, 5, 13, 0); // 아무 시각이나

describe('sleepEndAt', () => {
  it('알람이 없으면 시작 + 타이머', () => {
    expect(sleepEndAt(START, 30)).toBe(START + 30 * MIN);
    expect(sleepEndAt(START, 60, null)).toBe(START + 60 * MIN);
  });

  it('알람이 타이머보다 멀면 타이머대로', () => {
    expect(sleepEndAt(START, 30, START + 8 * 60 * MIN)).toBe(START + 30 * MIN);
  });

  it('알람이 타이머 끝보다 가까우면 알람 1분 전에 끝난다', () => {
    expect(SLEEP_ALARM_GAP_MS).toBe(60000);
    expect(sleepEndAt(START, 60, START + 40 * MIN)).toBe(START + 39 * MIN);
  });

  it('알람 1분 전이 이미 지났으면 끝 시각도 지나 있다', () => {
    expect(sleepEndAt(START, 30, START + 30_000)).toBe(START - 30_000);
  });
});

describe('sleepVolumeAt', () => {
  it('페이드 길이', () => {
    expect(SLEEP_FADE_MS).toBe(60000);
  });

  it('끝 60초 전까지 1', () => {
    const end = sleepEndAt(START, 30);
    expect(sleepVolumeAt(START, end)).toBe(1);
    expect(sleepVolumeAt(START + 29 * MIN, end)).toBe(1);
  });

  it('마지막 60초에 선형으로 줄어든다', () => {
    expect(sleepVolumeAt(START + 29.5 * MIN, sleepEndAt(START, 30))).toBeCloseTo(0.5);
  });

  it('끝과 그 이후는 0', () => {
    const end = sleepEndAt(START, 30);
    expect(sleepVolumeAt(START + 30 * MIN, end)).toBe(0);
    expect(sleepVolumeAt(START + 31 * MIN, end)).toBe(0);
  });

  it('알람으로 당겨진 끝이 60초 안이면 시작부터 줄인 크기', () => {
    // 알람 90초 전에 시작 → 끝은 30초 뒤 → 지금 크기 0.5
    const end = sleepEndAt(START, 30, START + 90_000);
    expect(sleepVolumeAt(START, end)).toBeCloseTo(0.5);
    expect(sleepVolumeAt(START + 30_000, end)).toBe(0);
  });
});

describe('isSleepOverAt', () => {
  it('끝 시각 경계', () => {
    const end = sleepEndAt(START, 15);
    expect(isSleepOverAt(START + 15 * MIN, end)).toBe(true);
    expect(isSleepOverAt(START + 15 * MIN - 1, end)).toBe(false);
  });

  it('알람 1분 전이 이미 지났으면 바로 끝', () => {
    expect(isSleepOverAt(START, sleepEndAt(START, 30, START + 30_000))).toBe(true);
    expect(isSleepOverAt(START, sleepEndAt(START, 30, START + 60_000))).toBe(true);
  });
});
