import { contrastRatio } from '../contrast';
import { colors, type ThemeName } from '../tokens';

const AA_TEXT = 4.5;
const AA_LARGE = 3; // 24px 이상 또는 18.66px 굵은 글씨 (상태 색 숫자)

describe('contrastRatio', () => {
  it('흑백은 21:1', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
  });
  it('같은 색은 1:1', () => {
    expect(contrastRatio('#22273D', '#22273D')).toBeCloseTo(1, 5);
  });
});

describe.each<ThemeName>(['dark', 'light'])('%s 토큰 대비', (name) => {
  const c = colors[name];

  it.each([
    ['text', 'bg'],
    ['text', 'surface'],
    ['text', 'surface2'],
    ['muted', 'bg'],
    ['muted', 'surface'],
    ['muted', 'surface2'],
    ['onAccent', 'accent'],
    ['accent', 'surface'],
    ['accent', 'surface2'], // 선택된 칩
  ] as const)('%s / %s ≥ 4.5:1', (fg, bg) => {
    expect(contrastRatio(c[fg], c[bg])).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it.each(['good', 'warn', 'danger'] as const)('%s 숫자 / surface ≥ 4.5:1', (k) => {
    // 상태 색은 큰 숫자뿐 아니라 작은 안내 문구에도 쓰일 수 있어 4.5 기준으로 검증
    expect(contrastRatio(c[k], c.surface)).toBeGreaterThanOrEqual(AA_TEXT);
  });

  it('주 버튼 배경(accent) / bg 구분 ≥ 3:1', () => {
    expect(contrastRatio(c.accent, c.bg)).toBeGreaterThanOrEqual(AA_LARGE);
  });
});
