import { DINO_HINT_TAPS, dinoBubbleText, showDinoBubble } from '../dinoHint';

describe('dinoHint', () => {
  it('말풍선 문구', () => {
    expect(dinoBubbleText('awake')).toBe('잘 때 저를 눌러 주세요!');
    expect(dinoBubbleText('sleepy')).toBe('잘 때 저를 눌러 주세요!');
    expect(dinoBubbleText('tired')).toBe('졸려요… 저를 눌러 주세요');
    expect(dinoBubbleText('angry')).toBe('얼른 저를 눌러 주세요!');
  });
  it('3번 누르면 숨긴다', () => {
    expect(DINO_HINT_TAPS).toBe(3);
    expect(showDinoBubble(0)).toBe(true);
    expect(showDinoBubble(2)).toBe(true);
    expect(showDinoBubble(3)).toBe(false);
    expect(showDinoBubble(4)).toBe(false);
  });
});
