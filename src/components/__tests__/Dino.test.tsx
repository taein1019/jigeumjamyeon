import { render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { Dino } from '../dino/Dino';

const hidden = { includeHiddenElements: true };

// 동작 줄이기 켜짐 여부를 테스트마다 바꾼다 (나머지 reanimated는 그대로)
let mockReduce = false;
jest.mock('react-native-reanimated', () =>
  Object.create(jest.requireActual('react-native-reanimated'), {
    useReducedMotion: { value: () => mockReduce },
  }),
);

describe('Dino', () => {
  it('상태에 맞는 그림을 보여준다', async () => {
    await render(<Dino mood="sleepy" height={140} />);
    expect(screen.getByTestId('dino-sleepy', hidden)).toBeTruthy();
    expect(screen.queryByTestId('dino-awake', hidden)).toBeNull();
  });

  it('상태가 바뀌면 이전 그림이 사라진다', async () => {
    const r = await render(<Dino mood="awake" height={140} />);
    await r.rerender(<Dino mood="angry" height={140} />);
    expect(screen.getByTestId('dino-angry', hidden)).toBeTruthy();
    expect(screen.queryByTestId('dino-awake', hidden)).toBeNull();
  });

  it('sleepy는 Z 3개, angry는 화난 표시, tired는 폰 불빛을 덧그린다', async () => {
    const r = await render(<Dino mood="sleepy" height={140} />);
    expect(screen.getAllByTestId('dino-z', hidden)).toHaveLength(3);
    expect(screen.queryByTestId('dino-anger', hidden)).toBeNull();
    await r.rerender(<Dino mood="angry" height={140} />);
    expect(screen.getByTestId('dino-anger', hidden)).toBeTruthy();
    expect(screen.queryByTestId('dino-z', hidden)).toBeNull();
    await r.rerender(<Dino mood="tired" height={140} />);
    expect(screen.getByTestId('dino-glow', hidden)).toBeTruthy();
  });

  it('눈 뜬 상태는 눈꺼풀이 두 눈에, 감은 상태(sleepy)는 없음', async () => {
    const r = await render(<Dino mood="awake" height={140} />);
    expect(screen.getAllByTestId('dino-lid', hidden)).toHaveLength(2);
    await r.rerender(<Dino mood="sleepy" height={140} />);
    expect(screen.queryByTestId('dino-lid', hidden)).toBeNull();
  });

  it('화난 상태는 머리에서 김이 두 줄기 난다', async () => {
    await render(<Dino mood="angry" height={140} />);
    expect(screen.getAllByTestId('dino-steam', hidden)).toHaveLength(2);
  });

  it('breathing은 Z 없이, asleep은 Z 3개와 함께 그려진다 (둘 다 눈 감은 그림)', async () => {
    const r = await render(<Dino mood="breathing" height={180} />);
    expect(screen.getByTestId('dino-breathing', hidden)).toBeTruthy();
    expect(screen.queryByTestId('dino-z', hidden)).toBeNull();
    expect(screen.queryByTestId('dino-lid', hidden)).toBeNull();
    await r.rerender(<Dino mood="asleep" height={180} />);
    expect(screen.getByTestId('dino-asleep', hidden)).toBeTruthy();
    expect(screen.getAllByTestId('dino-z', hidden)).toHaveLength(3);
  });

  it('breathing·asleep도 동작 줄이기에서 그려진다', async () => {
    mockReduce = true;
    const r = await render(<Dino mood="breathing" height={180} />);
    expect(screen.getByTestId('dino-breathing', hidden)).toBeTruthy();
    await r.rerender(<Dino mood="asleep" height={180} />);
    expect(screen.getByTestId('dino-asleep', hidden)).toBeTruthy();
    expect(screen.getAllByTestId('dino-z', hidden)).toHaveLength(3);
    mockReduce = false;
  });

  it('VoiceOver에서 숨긴다', async () => {
    await render(<Dino mood="tired" height={140} />);
    const root = screen.getByTestId('dino', hidden);
    expect(root.props.accessibilityElementsHidden).toBe(true);
    expect(root.props.importantForAccessibility).toBe('no-hide-descendants');
    expect(screen.queryByTestId('dino')).toBeNull();
  });

  it('높이를 그대로 쓰고 가로는 그림 비율(416:490)을 따른다', async () => {
    await render(<Dino mood="awake" height={98} />);
    const style = StyleSheet.flatten(screen.getByTestId('dino', hidden).props.style);
    expect(style.height).toBe(98);
    expect(style.width).toBeCloseTo(98 * (416 / 490));
  });
});
