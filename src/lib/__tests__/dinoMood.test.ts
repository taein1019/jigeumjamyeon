import { ANGRY_AFTER_MIN, dinoMood, SLEEPY_BEFORE_MIN } from '../dinoMood';

describe('dinoMood', () => {
  it('기준값', () => {
    expect(SLEEPY_BEFORE_MIN).toBe(30);
    expect(ANGRY_AFTER_MIN).toBe(60);
  });

  it.each([
    [600, 'good', 'awake'],
    [31, 'good', 'awake'],
    [30, 'good', 'sleepy'],
    [0, 'warn', 'sleepy'],
    [-1, 'warn', 'tired'],
    [-59, 'warn', 'tired'],
    [-60, 'warn', 'angry'],
    [-300, 'warn', 'angry'],
    [-10, 'danger', 'angry'],
    [120, 'danger', 'angry'],
    [120, 'late', 'angry'],
  ] as const)('누울 시각까지 %i분, %s → %s', (until, tone, mood) => {
    expect(dinoMood(until, tone)).toBe(mood);
  });
});
