import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import DepartTimeSheet from '@/app/depart-time';
import TargetSleepSheet from '@/app/target-sleep';
import { useAppStore } from '@/store/useAppStore';

import { isTomorrow } from '../openDepartPicker';

jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useLocalSearchParams: jest.fn() }));
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: (props: { testID?: string }) => <View {...props} />,
    DateTimePickerAndroid: { open: jest.fn() },
  };
});

const params = useLocalSearchParams as jest.Mock;
const initial = useAppStore.getState();
const at = (h: number, m: number) => new Date(2026, 11, 1, h, m);

beforeEach(() => {
  jest.useFakeTimers({ now: at(22, 0) });
  useAppStore.setState(initial, true);
  params.mockReturnValue({});
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

describe('isTomorrow', () => {
  it('지금보다 이르거나 같은 분이면 내일', () => {
    expect(isTomorrow('09:00', at(22, 0))).toBe(true);
    expect(isTomorrow('22:00', at(22, 0))).toBe(true);
    expect(isTomorrow('23:30', at(22, 0))).toBe(false);
  });
});

describe('출발 시간 시트', () => {
  it('제목·내일 안내·"이 시간으로 정하기"', async () => {
    await render(<DepartTimeSheet />);
    expect(screen.getByText('내일 몇 시에 나가요?')).toBeTruthy();
    expect(screen.getByText('오늘이 아니라 내일 오전 9:00이에요')).toBeTruthy();
    expect(screen.getByRole('button', { name: '1분 단위로 고르기' })).toBeTruthy();
  });

  it('휠을 돌려도 바로 저장하지 않고, "이 시간으로 정하기"를 눌러야 저장', async () => {
    await render(<DepartTimeSheet />);
    await fireEvent(screen.getByTestId('depart-picker'), 'valueChange', {}, new Date(2026, 11, 1, 8, 30));
    expect(useAppStore.getState().lastInput.departTime).toBe('09:00');
    expect(screen.getByText('오늘이 아니라 내일 오전 8:30이에요')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '이 시간으로 정하기' }));
    expect(useAppStore.getState().lastInput.departTime).toBe('08:30');
    expect(router.back).toHaveBeenCalled();
  });

  it('오늘 시각을 고르면 안내가 없다', async () => {
    await render(<DepartTimeSheet />);
    await fireEvent(screen.getByTestId('depart-picker'), 'valueChange', {}, new Date(2026, 11, 1, 23, 30));
    expect(screen.queryByTestId('tomorrow-hint')).toBeNull();
  });

  it('루틴의 평소 나가는 시간 모드', async () => {
    const id = useAppStore.getState().presets[0].id;
    params.mockReturnValue({ presetId: id });
    await render(<DepartTimeSheet />);
    expect(screen.getByText('평소 몇 시에 나가요?')).toBeTruthy();
    await fireEvent(screen.getByTestId('depart-picker'), 'valueChange', {}, new Date(2026, 11, 1, 7, 0));
    await fireEvent.press(screen.getByRole('button', { name: '이 시간으로 정하기' }));
    expect(useAppStore.getState().presets[0].defaultDepartTime).toBe('07:00');
    expect(useAppStore.getState().lastInput.departTime).toBe('09:00');
  });
});

describe('일어날 시간 시트 (kind=wake)', () => {
  beforeEach(() => params.mockReturnValue({ kind: 'wake' }));

  it('지금 계산된 기상 시각에서 시작하고, 자동 값을 알려준다', async () => {
    await render(<DepartTimeSheet />);
    expect(screen.getByText('몇 시에 일어날까요?')).toBeTruthy();
    expect(screen.getByTestId('wake-auto-hint')).toHaveTextContent(
      '오전 9:00에 나가려면 준비 시간에 맞춰 오전 7:55에 일어나면 돼요',
    );
  });

  it('고른 시각을 "이 시간으로 정하기"로 저장', async () => {
    await render(<DepartTimeSheet />);
    await fireEvent(screen.getByTestId('depart-picker'), 'valueChange', {}, new Date(2026, 11, 2, 7, 30));
    expect(useAppStore.getState().lastInput.wakeTime).toBeUndefined();
    await fireEvent.press(screen.getByRole('button', { name: '이 시간으로 정하기' }));
    expect(useAppStore.getState().lastInput.wakeTime).toBe('07:30');
    expect(useAppStore.getState().lastInput.departTime).toBe('09:00');
    expect(router.back).toHaveBeenCalled();
  });

  it('자동 값과 같은 시각을 고르면 자동으로 되돌린다', async () => {
    useAppStore.getState().setWakeTime('07:30');
    await render(<DepartTimeSheet />);
    await fireEvent(screen.getByTestId('depart-picker'), 'valueChange', {}, new Date(2026, 11, 2, 7, 55));
    await fireEvent.press(screen.getByRole('button', { name: '이 시간으로 정하기' }));
    expect(useAppStore.getState().lastInput.wakeTime).toBeUndefined();
  });

  it('이미 지난 시각이면 안내하고 저장하지 않는다', async () => {
    await render(<DepartTimeSheet />);
    await fireEvent(screen.getByTestId('depart-picker'), 'valueChange', {}, new Date(2026, 11, 1, 21, 0));
    expect(screen.getByTestId('wake-problem')).toHaveTextContent('이미 지난 시간이에요. 더 늦은 시간을 골라요');
    await fireEvent.press(screen.getByRole('button', { name: '이 시간으로 정하기' }));
    expect(useAppStore.getState().lastInput.wakeTime).toBeUndefined();
    expect(router.back).not.toHaveBeenCalled();
  });
});

describe('목표 수면 시트', () => {
  it('권장·잠 주기 안내와 6~9시간 목록', async () => {
    await render(<TargetSleepSheet />);
    expect(screen.getByTestId('sleep-guide')).toHaveTextContent(/7~9시간/);
    expect(screen.getAllByRole('radio')).toHaveLength(7);
    expect(screen.getByRole('radio', { name: '7시간 30분, 추천 · 깨기 편해요' })).toBeChecked();
    expect(screen.getByRole('radio', { name: '6시간 30분' })).not.toBeChecked();
  });

  it('누르면 바로 저장하고 닫힌다', async () => {
    await render(<TargetSleepSheet />);
    await fireEvent.press(screen.getByRole('radio', { name: '8시간, 권장' }));
    expect(useAppStore.getState().settings.targetSleepMin).toBe(480);
    expect(useAppStore.getState().lastInput.targetSleepMin).toBe(480);
    expect(router.back).toHaveBeenCalled();
  });
});
