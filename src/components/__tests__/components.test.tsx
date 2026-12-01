import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { Button } from '../Button';
import { Chip } from '../Chip';
import { ResultCard } from '../ResultCard';
import { Stepper, stepValue } from '../Stepper';
import { TimeCard } from '../TimeCard';
import { Toggle } from '../Toggle';

describe('stepValue', () => {
  it('step만큼 움직이고 범위를 넘지 않는다', () => {
    expect(stepValue(30, 1, 5, 0, 60)).toBe(35);
    expect(stepValue(30, -1, 5, 0, 60)).toBe(25);
    expect(stepValue(58, 1, 5, 0, 60)).toBe(60);
    expect(stepValue(3, -1, 5, 0, 60)).toBe(0);
  });
});

describe('Button', () => {
  it('누르면 onPress', async () => {
    const onPress = jest.fn();
    await render(<Button label="오전 7:55 알람 맞추기" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '오전 7:55 알람 맞추기' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('비활성이면 눌러도 반응 없음', async () => {
    const onPress = jest.fn();
    await render(<Button label="알람" disabled onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '알람' }));
    expect(onPress).not.toHaveBeenCalled();
  });
});

function StatefulStepper({ initial, max }: { initial: number; max: number }) {
  const [v, setV] = useState(initial);
  return <Stepper testID="s" label="씻기 시간" value={v} onChange={setV} max={max} />;
}

describe('Stepper', () => {
  it('+ / − 로 5분씩, 값은 "n시간 n분"으로 보인다', async () => {
    await render(<StatefulStepper initial={55} max={120} />);
    expect(screen.getByText('55분')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('s-inc'));
    expect(screen.getByText('1시간')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('s-dec'));
    await fireEvent.press(screen.getByTestId('s-dec'));
    expect(screen.getByText('50분')).toBeTruthy();
  });

  it('최댓값에서는 + 를 눌러도 그대로', async () => {
    const onChange = jest.fn();
    await render(<Stepper testID="s" label="씻기 시간" value={60} onChange={onChange} max={60} />);
    await fireEvent.press(screen.getByTestId('s-inc'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('스크린리더: 조절 가능 요소로 읽히고 increment/decrement 동작을 지원', async () => {
    await render(<StatefulStepper initial={30} max={120} />);
    const el = screen.getByTestId('s');
    expect(el.props.accessibilityRole).toBe('adjustable');
    expect(el.props.accessibilityLabel).toBe('씻기 시간');
    expect(el.props.accessibilityValue).toEqual({ text: '30분' });
    await fireEvent(el, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(screen.getByTestId('s').props.accessibilityValue).toEqual({ text: '35분' });
  });
});

describe('Toggle', () => {
  it('바꾸면 onValueChange(next)', async () => {
    const onChange = jest.fn();
    await render(<Toggle testID="t" value={false} onValueChange={onChange} accessibilityLabel="씻기 포함" />);
    await fireEvent(screen.getByTestId('t'), 'valueChange', true);
    expect(onChange).toHaveBeenCalledWith(true);
  });
});

describe('Chip', () => {
  it('선택 상태를 접근성으로 알려준다', async () => {
    await render(<Chip label="평일 출근" selected onPress={() => {}} />);
    expect(screen.getByRole('button', { name: '평일 출근', selected: true })).toBeTruthy();
  });
});

describe('TimeCard', () => {
  it('접근성 라벨로 찾고 누를 수 있다', async () => {
    const onPress = jest.fn();
    await render(
      <TimeCard
        question="내일 몇 시에 나가요?"
        time="오전 9:00"
        sub="내일 출발"
        onPress={onPress}
        accessibilityLabel="나가는 시간, 내일 오전 9시"
      />,
    );
    await fireEvent.press(screen.getByRole('button', { name: '나가는 시간, 내일 오전 9시' }));
    expect(onPress).toHaveBeenCalled();
  });
});

describe('ResultCard', () => {
  it('카드 전체가 한 문장으로 읽힌다 (조절 버튼 없을 때)', async () => {
    await render(
      <ResultCard
        testID="r"
        label="지금 자면"
        value="9시간 40분"
        size="hero"
        tone="good"
        caption="잘 수 있어요"
        accessibilityLabel="지금 자면 9시간 40분 잘 수 있어요"
      />,
    );
    const card = screen.getByTestId('r');
    expect(card.props.accessible).toBe(true);
    expect(card.props.accessibilityLabel).toBe('지금 자면 9시간 40분 잘 수 있어요');
    // 숫자 자체는 스크린리더에서 숨겨져 있어 카드 문장과 중복으로 읽히지 않는다
    expect(screen.queryByTestId('r-value')).toBeNull();
    expect(screen.getByTestId('r-value', { includeHiddenElements: true })).toHaveTextContent('9시간 40분');
  });

  it('값이 바뀌면 새 값을 보여준다', async () => {
    const { rerender } = await render(
      <ResultCard testID="r" label="지금 자면" value="9시간 40분" accessibilityLabel="a" />,
    );
    await rerender(<ResultCard testID="r" label="지금 자면" value="9시간 39분" accessibilityLabel="a" />);
    expect(screen.getByTestId('r-value', { includeHiddenElements: true })).toHaveTextContent('9시간 39분');
  });

  it('조절 버튼이 있으면 버튼에 따로 초점이 간다', async () => {
    await render(
      <ResultCard
        testID="r"
        label="7시간 30분 자려면"
        value="새벽 12:10"
        accessibilityLabel="7시간 30분 자려면 새벽 12시 10분까지 누워야 해요"
        accessory={<Stepper testID="target" label="목표 수면 시간" value={450} onChange={() => {}} step={30} />}
      />,
    );
    expect(screen.getByTestId('r').props.accessible).toBe(false);
    expect(screen.getByLabelText('7시간 30분 자려면 새벽 12시 10분까지 누워야 해요')).toBeTruthy();
    expect(screen.getByTestId('target').props.accessibilityRole).toBe('adjustable');
  });
});
