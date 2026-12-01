import { sleepTone } from '../sleepTone';

describe('sleepTone', () => {
  it.each([
    [580, 'good'],
    [420, 'good'],
    [419, 'warn'],
    [300, 'warn'],
    [299, 'danger'],
    [0, 'danger'],
  ] as const)('%i분 → %s', (min, tone) => {
    expect(sleepTone(min)).toBe(tone);
  });
});
