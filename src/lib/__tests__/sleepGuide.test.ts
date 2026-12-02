import { RECOMMENDED_SLEEP, targetSleepOptions } from '../sleepGuide';

describe('목표 수면 권장 안내', () => {
  const options = targetSleepOptions();
  const by = (m: number) => options.find((o) => o.minutes === m)!;

  it('6~9시간, 30분 단위 7개', () => {
    expect(options.map((o) => o.minutes)).toEqual([360, 390, 420, 450, 480, 510, 540]);
  });

  it('성인 권장은 7~9시간', () => {
    expect(RECOMMENDED_SLEEP).toEqual({ min: 420, max: 540 });
    expect(options.filter((o) => o.recommended).map((o) => o.minutes)).toEqual([420, 450, 480, 510, 540]);
  });

  it('90분 주기에 맞는 시간은 주기 수를 알려준다', () => {
    expect(by(360).cycles).toBe(4);
    expect(by(450).cycles).toBe(5);
    expect(by(540).cycles).toBe(6);
    expect(by(390).cycles).toBeNull();
  });

  it('권장 범위이면서 주기에 맞는 7시간 30분이 추천', () => {
    expect(options.filter((o) => o.best).map((o) => o.minutes)).toEqual([450]);
  });

  it('표시 문구', () => {
    expect(by(360).tag).toBe('깨기 편해요');
    expect(by(390).tag).toBe('');
    expect(by(420).tag).toBe('권장');
    expect(by(450).tag).toBe('추천 · 깨기 편해요');
    expect(by(540).tag).toBe('권장 · 깨기 편해요');
  });
});
