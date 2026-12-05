import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import RoutineScreen from '@/app/routine';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const initial = useAppStore.getState();
const items = () => useAppStore.getState().presets[0].items;

beforeEach(() => {
  useAppStore.setState(initial, true);
  jest.clearAllMocks();
});

it('제목은 루틴 이름, 누르면 루틴 바꾸기 시트', async () => {
  await render(<RoutineScreen />);
  await fireEvent.press(screen.getByRole('button', { name: '준비 루틴, 평일 출근' }));
  expect(router.push).toHaveBeenCalledWith('/presets');
});

it('요약 카드: "준비에 1시간 5분 걸려요"', async () => {
  await render(<RoutineScreen />);
  expect(screen.getByText('준비에 1시간 5분 걸려요')).toBeTruthy();
});

it('항목 줄: 시간 −/+ 5분, 켜고 끄면 합계가 바뀐다', async () => {
  await render(<RoutineScreen />);
  await fireEvent(screen.getByLabelText('씻기 시간'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(items()[0].minutes).toBe(35);
  await fireEvent(screen.getByLabelText('화장/머리 포함'), 'valueChange', true);
  expect(screen.getByText('준비에 1시간 25분 걸려요')).toBeTruthy();
});

it('삭제 버튼은 편집 모드에서만 보이고, 확인 후 지운다', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  await render(<RoutineScreen />);
  expect(screen.queryByRole('button', { name: '밥 먹기 삭제' })).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: '편집' }));
  await fireEvent.press(screen.getByRole('button', { name: '밥 먹기 삭제' }));
  alert.mock.calls[0][2]!.find((b) => b.style === 'destructive')!.onPress!();
  expect(items().map((i) => i.name)).not.toContain('밥 먹기');
  alert.mockRestore();
});

it('편집 모드에서 항목 이름·루틴 이름을 고친다 (입력을 마쳤을 때 저장)', async () => {
  await render(<RoutineScreen />);
  await fireEvent.press(screen.getByRole('button', { name: '편집' }));
  const field = screen.getByLabelText('항목 이름, 씻기');
  await fireEvent(field, 'focus');
  await fireEvent.changeText(field, '샤워 ');
  expect(items()[0].name).toBe('씻기');
  await fireEvent(field, 'blur');
  expect(items()[0].name).toBe('샤워');

  const name = screen.getByTestId('preset-name');
  await fireEvent(name, 'focus');
  await fireEvent.changeText(name, '시험날');
  await fireEvent(name, 'blur');
  expect(useAppStore.getState().presets[0].name).toBe('시험날');
});

it('준비 항목 추가 → 편집 모드로 새 항목', async () => {
  await render(<RoutineScreen />);
  await fireEvent.press(screen.getByRole('button', { name: '준비 항목 추가' }));
  expect(items()).toHaveLength(6);
  expect(screen.getByRole('button', { name: '완료' })).toBeTruthy();
});

it('스크린리더로 순서 바꾸기', async () => {
  await render(<RoutineScreen />);
  await fireEvent(screen.getByLabelText('씻기 순서'), 'accessibilityAction', {
    nativeEvent: { actionName: 'increment' },
  });
  expect(items().map((i) => i.name).slice(0, 2)).toEqual(['밥 먹기', '씻기']);
});

it('여유 시간·평소 나가는 시간', async () => {
  await render(<RoutineScreen />);
  await fireEvent(screen.getByTestId('buffer'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  expect(screen.getByText('여유 5분 포함')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '평소 나가는 시간, 오전 9시' }));
  expect(router.push).toHaveBeenCalledWith(
    expect.objectContaining({ pathname: '/depart-time', params: expect.objectContaining({ presetId: expect.any(String) }) }),
  );
});

describe('요일 정하기', () => {
  const setWeek = (ids: (string | null)[]) =>
    useAppStore.setState((st) => ({ settings: { ...st.settings, weekSchedule: ids } }));

  it('요일 줄이 보이고 월~금이 켜져 있다', async () => {
    const id = useAppStore.getState().presets[0].id;
    setWeek([null, id, id, id, id, id, null]);
    await render(<RoutineScreen />);
    expect(screen.getByText('요일')).toBeTruthy();
    for (const d of ['월', '화', '수', '목', '금'])
      expect(screen.getByRole('checkbox', { name: `${d}요일` }).props.accessibilityState.checked).toBe(true);
    for (const d of ['토', '일'])
      expect(screen.getByRole('checkbox', { name: `${d}요일` }).props.accessibilityState.checked).toBe(false);
  });

  it('꺼진 토를 누르면 이 루틴으로, 켜진 월을 누르면 비운다', async () => {
    const id = useAppStore.getState().presets[0].id;
    setWeek([null, id, id, id, id, id, null]);
    const setWeekday = jest.spyOn(useAppStore.getState(), 'setWeekday');
    await render(<RoutineScreen />);
    await fireEvent.press(screen.getByRole('checkbox', { name: '토요일' }));
    expect(setWeekday).toHaveBeenCalledWith(6, id);
    await fireEvent.press(screen.getByRole('checkbox', { name: '월요일' }));
    expect(setWeekday).toHaveBeenCalledWith(1, null);
    setWeekday.mockRestore();
  });

  it('다른 루틴의 요일 칩은 힌트로 알려 준다', async () => {
    const st = useAppStore.getState();
    const copyId = st.duplicatePreset(st.presets[0].id);
    st.selectPreset(st.presets[0].id);
    useAppStore.getState().setWeekday(6, copyId);
    await render(<RoutineScreen />);
    expect(screen.getByRole('checkbox', { name: '토요일' }).props.accessibilityHint).toBe(
      "지금은 '평일 출근 복사본' 루틴이에요. 누르면 이 루틴으로 옮겨요",
    );
  });
});
