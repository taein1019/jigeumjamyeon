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

describe('목표 수면 시트', () => {
  it('30분 단위, "이 시간으로 정하기"를 눌러야 저장', async () => {
    await render(<TargetSleepSheet />);
    await fireEvent.press(screen.getByTestId('target-inc'));
    expect(screen.getByText('8시간')).toBeTruthy();
    expect(useAppStore.getState().settings.targetSleepMin).toBe(450);
    await fireEvent.press(screen.getByRole('button', { name: '이 시간으로 정하기' }));
    expect(useAppStore.getState().settings.targetSleepMin).toBe(480);
    expect(useAppStore.getState().lastInput.targetSleepMin).toBe(480);
  });

  it('6~9시간 범위', async () => {
    await render(<TargetSleepSheet />);
    for (let i = 0; i < 10; i++) await fireEvent.press(screen.getByTestId('target-dec'));
    expect(screen.getByText('6시간')).toBeTruthy();
    for (let i = 0; i < 10; i++) await fireEvent.press(screen.getByTestId('target-inc'));
    expect(screen.getByText('9시간')).toBeTruthy();
  });
});
