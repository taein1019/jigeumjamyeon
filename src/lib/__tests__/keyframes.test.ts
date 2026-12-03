import { kf } from '../keyframes';

describe('kf — 반복 진행값(0~1)에서 키프레임 값 읽기', () => {
  const t = [0, 0.5, 1];
  const v = [0, 10, 0];

  it('키프레임 시점에서는 그 값', () => {
    expect(kf(0, t, v)).toBe(0);
    expect(kf(0.5, t, v)).toBe(10);
    expect(kf(1, t, v)).toBe(0);
  });

  it('구간 가운데는 절반 (부드럽게 가속·감속)', () => {
    expect(kf(0.25, t, v)).toBeCloseTo(5);
    expect(kf(0.75, t, v)).toBeCloseTo(5);
  });

  it('구간 시작 근처는 천천히 움직인다', () => {
    expect(kf(0.05, t, v)).toBeLessThan(1);
  });

  it('범위 밖은 끝 값으로 고정', () => {
    expect(kf(-0.2, t, v)).toBe(0);
    expect(kf(1.3, [0, 1], [3, 7])).toBe(7);
  });

  it('같은 시점이 겹치면 뒤 값으로 바로 넘어간다', () => {
    expect(kf(0.5, [0, 0.5, 0.5, 1], [0, 0, 4, 4])).toBe(0);
    expect(kf(0.6, [0, 0.5, 0.5, 1], [0, 0, 4, 4])).toBe(4);
  });
});
