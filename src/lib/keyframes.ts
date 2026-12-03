/**
 * 반복 애니메이션용 키프레임 읽기 — 진행값 p(0~1)가 times 중 어느 구간에 있는지 찾아
 * 그 구간 안에서 부드럽게(사인 가속·감속) values 사이를 잇는다. CSS @keyframes와 같은 표기.
 * Reanimated의 useAnimatedStyle 안에서 부르므로 worklet이다.
 */
export function kf(p: number, times: readonly number[], values: readonly number[]): number {
  'worklet';
  if (p <= times[0]) return values[0];
  for (let i = 1; i < times.length; i++) {
    if (p <= times[i]) {
      const span = times[i] - times[i - 1];
      const t = span > 0 ? (p - times[i - 1]) / span : 1;
      const eased = (1 - Math.cos(Math.PI * t)) / 2;
      return values[i - 1] + (values[i] - values[i - 1]) * eased;
    }
  }
  return values[values.length - 1];
}
