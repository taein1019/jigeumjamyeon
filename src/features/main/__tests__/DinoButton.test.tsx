import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { dinoBubbleText } from '@/lib/dinoHint';
import { useAppStore } from '@/store/useAppStore';

import { DinoButton } from '../DinoButton';

let mockHydrated = true;
jest.mock('@/store/useAppStore', () => ({
  ...jest.requireActual('@/store/useAppStore'),
  useStoreHydrated: () => mockHydrated,
}));

const initial = useAppStore.getState();

beforeEach(() => {
  mockHydrated = true;
  useAppStore.setState(initial, true);
});

const setup = async (mood: 'awake' | 'sleepy' | 'tired' | 'angry' = 'awake') => {
  const onPress = jest.fn();
  await render(<DinoButton mood={mood} height={180} onPress={onPress} />);
  return onPress;
};

describe('DinoButton', () => {
  it('처음에는 말풍선이 보이고 문구는 공룡 기분을 따른다', async () => {
    useAppStore.setState({ dinoTaps: 0 });
    await setup('tired');
    expect(screen.getByTestId('dino-bubble', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByText(dinoBubbleText('tired'), { includeHiddenElements: true })).toBeTruthy();
  });

  it('세 번 누르면 말풍선이 사라지고 횟수가 저장된다', async () => {
    useAppStore.setState({ dinoTaps: 0 });
    const onPress = await setup();
    for (let i = 0; i < 3; i++) await fireEvent.press(screen.getByTestId('sleep'));
    expect(onPress).toHaveBeenCalledTimes(3);
    expect(screen.queryByTestId('dino-bubble', { includeHiddenElements: true })).toBeNull();
    expect(useAppStore.getState().dinoTaps).toBe(3);
  });

  it('이미 세 번 눌렀으면 처음부터 없다', async () => {
    useAppStore.setState({ dinoTaps: 3 });
    await setup();
    expect(screen.queryByTestId('dino-bubble', { includeHiddenElements: true })).toBeNull();
  });

  it('저장소를 다 불러오기 전에는 횟수가 0이어도 그리지 않는다 (깜빡임 방지)', async () => {
    mockHydrated = false;
    useAppStore.setState({ dinoTaps: 0 });
    await setup();
    expect(screen.queryByTestId('dino-bubble', { includeHiddenElements: true })).toBeNull();
  });

  it('버튼 이름·힌트가 있고 말풍선 글은 글자 확대 상한을 따른다', async () => {
    useAppStore.setState({ dinoTaps: 0 });
    await setup();
    const button = screen.getByTestId('sleep');
    expect(button.props.accessibilityLabel).toBe('잠들기 모드 열기');
    expect(button.props.accessibilityHint).toBe('공룡과 숨쉬고 잠 소리를 틀어요');
    // 절대 위치 말풍선은 너비를 정해 줘야 두 줄로 줄바꿈된다
    const style = StyleSheet.flatten(screen.getByTestId('dino-bubble', { includeHiddenElements: true }).props.style);
    expect(style.width).toBeGreaterThanOrEqual(100);
    const text = screen.getByText(dinoBubbleText('awake'), { includeHiddenElements: true });
    expect(text.props.maxFontSizeMultiplier).toBeDefined();
  });
});
