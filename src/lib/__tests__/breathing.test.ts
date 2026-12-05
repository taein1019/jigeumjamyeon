import {
  BREATH_COUNT,
  BREATH_IN_MS,
  BREATH_OUT_MS,
  BREATH_TOTAL_MS,
  breathStep,
} from '../breathing';

describe('breathStep', () => {
  it('기준값', () => {
    expect(BREATH_IN_MS).toBe(4000);
    expect(BREATH_OUT_MS).toBe(6000);
    expect(BREATH_COUNT).toBe(6);
    expect(BREATH_TOTAL_MS).toBe(60000);
  });

  it('처음은 들이쉬기 시작', () => {
    expect(breathStep(0)).toEqual({ phase: 'in', progress: 0, breathsLeft: 6 });
  });

  it('들이쉬기 중간', () => {
    const s = breathStep(2000);
    expect(s.phase).toBe('in');
    if (s.phase === 'in') expect(s.progress).toBeCloseTo(0.5);
  });

  it('4초에 내쉬기 시작', () => {
    expect(breathStep(4000)).toEqual({ phase: 'out', progress: 0, breathsLeft: 6 });
  });

  it('10초에 두 번째 숨', () => {
    const s = breathStep(10000);
    expect(s.phase).toBe('in');
    if (s.phase === 'in') expect(s.breathsLeft).toBe(5);
  });

  it('끝 직전은 내쉬기, 60초는 끝', () => {
    expect(breathStep(59999).phase).toBe('out');
    expect(breathStep(60000)).toEqual({ phase: 'done' });
  });

  it('음수 경과는 0과 같다', () => {
    expect(breathStep(-5)).toEqual(breathStep(0));
  });
});
