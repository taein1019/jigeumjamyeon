import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { Button } from '../Button';
import { ListRow } from '../ListRow';
import { StatusPill } from '../StatusPill';
import { Stepper, stepValue } from '../Stepper';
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
    await render(<Button label="오전 7:55에 깨워주세요" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '오전 7:55에 깨워주세요' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('비활성이면 눌러도 반응 없음', async () => {
    const onPress = jest.fn();
    await render(<Button label="알람" disabled onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '알람' }));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('문구는 항상 한 줄 (넘치면 85%까지 줄임)', async () => {
    await render(<Button label="알람 켜짐 · 오전 7:55" onPress={() => {}} />);
    const text = screen.getByText('알람 켜짐 · 오전 7:55');
    expect(text.props.numberOfLines).toBe(1);
    expect(text.props.adjustsFontSizeToFit).toBe(true);
    expect(text.props.minimumFontScale).toBe(0.85);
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
  });

  it('최댓값에서는 + 를 눌러도 그대로', async () => {
    const onChange = jest.fn();
    await render(<Stepper testID="s" label="씻기 시간" value={60} onChange={onChange} max={60} />);
    await fireEvent.press(screen.getByTestId('s-inc'));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('스크린리더: 조절 가능 요소로 읽힌다', async () => {
    await render(<StatefulStepper initial={30} max={120} />);
    const el = screen.getByTestId('s');
    expect(el.props.accessibilityRole).toBe('adjustable');
    await fireEvent(el, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
    expect(screen.getByTestId('s').props.accessibilityValue).toEqual({ text: '35분' });
  });
});

describe('Toggle', () => {
  it('누르면 onValueChange(next)', async () => {
    const onChange = jest.fn();
    await render(<Toggle testID="t" value={false} onValueChange={onChange} accessibilityLabel="씻기 포함" />);
    await fireEvent.press(screen.getByTestId('t'));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('한 번 누르면 한 번만 바뀐다 — 스위치 자체는 터치를 받지 않고 둘레 하나만 받는다', async () => {
    const onChange = jest.fn();
    await render(<Toggle testID="t" value onValueChange={onChange} accessibilityLabel="씻기 포함" />);
    // 실기기에서 스위치 위를 누르면 둘레(누르기)와 시스템 스위치(값 바뀜)가 함께 반응하던 문제.
    // 시스템 스위치가 실제 터치를 못 받도록 pointerEvents="none" 안에 있어야 한다.
    const sw = screen.getByTestId('t');
    expect(sw.parent?.props.pointerEvents).toBe('none');
    await fireEvent.press(sw);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith(false);
  });
});

describe('ListRow', () => {
  it('누를 수 있는 줄은 "라벨, 값" 버튼으로 읽힌다', async () => {
    const onPress = jest.fn();
    await render(<ListRow label="준비 시간" value="1시간 5분" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: '준비 시간, 1시간 5분' }));
    expect(onPress).toHaveBeenCalled();
  });

  it('누를 수 있는 줄은 값이 없어도 › 가 붙고, 누를 수 없는 줄에는 없다', async () => {
    await render(<ListRow testID="a" label="이번 주 수면 기록" onPress={() => {}} />);
    expect(screen.getAllByTestId('icon-ChevronRight')).toHaveLength(1);
    await render(<ListRow testID="b" label="준비 시간" value="1시간 5분" onPress={() => {}} />);
    expect(screen.getAllByTestId('icon-ChevronRight')).toHaveLength(1);
    await render(<ListRow testID="c" label="일어날 시간" value="오전 7:55" />);
    expect(screen.queryByTestId('icon-ChevronRight')).toBeNull();
  });

  it('누를 수 없는 줄은 문장 하나로 읽힌다', async () => {
    await render(<ListRow testID="r" label="일어날 시간" value="오전 7:55" accessibilityLabel="일어날 시간, 오전 7시 55분" />);
    expect(screen.getByTestId('r').props.accessibilityLabel).toBe('일어날 시간, 오전 7시 55분');
  });
});

describe('StatusPill', () => {
  it('색만이 아니라 문구가 함께 보인다', async () => {
    await render(<StatusPill tone="warn" text="목표보다 30분 짧아요. 지금 누우면 좋아요" />);
    expect(screen.getByText('목표보다 30분 짧아요. 지금 누우면 좋아요')).toBeTruthy();
  });
});
