import { fireEvent, render, screen } from '@testing-library/react-native';
import { Alert } from 'react-native';

import RoutineScreen from '@/app/routine';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const initial = useAppStore.getState();
const items = () => useAppStore.getState().presets[0].items;

beforeEach(() => {
  useAppStore.setState(initial, true);
});

it('기본 루틴 합계와 항목을 보여준다', async () => {
  await render(<RoutineScreen />);
  expect(screen.getByLabelText('준비 총 1시간 5분')).toBeTruthy();
  expect(screen.getByLabelText('항목 이름, 씻기')).toBeTruthy();
  expect(screen.getByLabelText('기본 출발 시간, 오전 9시')).toBeTruthy();
});

it('항목을 켜면 합계가 바뀐다', async () => {
  await render(<RoutineScreen />);
  await fireEvent(screen.getByLabelText('화장/머리 포함'), 'valueChange', true);
  expect(screen.getByLabelText('준비 총 1시간 20분')).toBeTruthy();
});

it('항목 시간 스테퍼는 5분 단위', async () => {
  await render(<RoutineScreen />);
  await fireEvent(screen.getByLabelText('씻기 시간'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(items()[0].minutes).toBe(35);
});

it('여유 시간을 두면 합계에 포함된다', async () => {
  await render(<RoutineScreen />);
  await fireEvent(screen.getByTestId('buffer'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(screen.getByLabelText('준비 총 1시간 10분, 여유 5분 포함')).toBeTruthy();
});

it('이름은 입력을 마쳤을 때 저장된다', async () => {
  await render(<RoutineScreen />);
  const field = screen.getByLabelText('항목 이름, 씻기');
  await fireEvent(field, 'focus');
  await fireEvent.changeText(field, '샤워 ');
  expect(items()[0].name).toBe('씻기'); // 입력 중엔 그대로
  await fireEvent(field, 'blur');
  expect(items()[0].name).toBe('샤워');
});

it('항목 추가', async () => {
  await render(<RoutineScreen />);
  await fireEvent.press(screen.getByRole('button', { name: '항목 추가' }));
  expect(items()).toHaveLength(6);
  expect(items()[5]).toMatchObject({ name: '새 항목', minutes: 10, enabled: true });
});

it('스크린리더로 순서 바꾸기 (아래로 옮기기)', async () => {
  await render(<RoutineScreen />);
  await fireEvent(screen.getByLabelText('씻기 순서'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(items().map((i) => i.name).slice(0, 2)).toEqual(['밥 먹기', '씻기']);
});

it('삭제는 확인 후에만', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  await render(<RoutineScreen />);
  await fireEvent.press(screen.getByRole('button', { name: '밥 먹기 삭제' }));
  expect(items()).toHaveLength(5);
  const buttons = alert.mock.calls[0][2]!;
  buttons.find((b) => b.style === 'destructive')!.onPress!();
  expect(items().map((i) => i.name)).not.toContain('밥 먹기');
  alert.mockRestore();
});

it('루틴 이름 바꾸기', async () => {
  await render(<RoutineScreen />);
  const field = screen.getByTestId('preset-name');
  await fireEvent(field, 'focus');
  await fireEvent.changeText(field, '시험날');
  await fireEvent(field, 'blur');
  expect(useAppStore.getState().presets[0].name).toBe('시험날');
});
