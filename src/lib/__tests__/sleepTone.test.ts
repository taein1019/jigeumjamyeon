import { getSleepTone, toneColor } from '../sleepTone';

describe('getSleepTone — 목표 수면 기준', () => {
  it.each([
    [580, 450, 'good'],
    [450, 450, 'good'],
    [449, 450, 'warn'],
    [300, 450, 'warn'],
    [299, 450, 'danger'],
    [0, 450, 'danger'],
    [420, 360, 'good'], // 목표 6시간이면 7시간은 충분
    [500, 540, 'warn'], // 목표 9시간이면 8시간 20분은 부족
  ] as const)('%i분 / 목표 %i분 → %s', (sleep, target, tone) => {
    expect(getSleepTone(sleep, target, false)).toBe(tone);
  });

  it('늦었으면 수면 시간과 관계없이 late', () => {
    expect(getSleepTone(600, 450, true)).toBe('late');
  });
});

describe('toneColor', () => {
  it('late는 위험색', () => {
    expect(toneColor('late')).toBe('danger');
    expect(toneColor('good')).toBe('good');
  });
});
