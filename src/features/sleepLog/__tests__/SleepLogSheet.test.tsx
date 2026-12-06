import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import SleepLogSheet from '@/app/sleep-log';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const initial = useAppStore.getState();
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m);
const iso = (d: Date) => d.toISOString();
const monSlept = new Date(2026, 10, 29, 23, 0);
const monWoke = new Date(2026, 10, 30, 6, 40);

beforeEach(() => {
  jest.useFakeTimers({ now: at(4, 9, 0) }); // 12/4 금
  useAppStore.setState(initial, true);
  useAppStore.setState({
    settings: { ...initial.settings, targetSleepMin: 450 },
    sleepLogs: [
      { date: '2026-11-30', sleptAt: iso(monSlept), wokeAt: iso(monWoke), source: 'confirmed' }, // 월 460
      { date: '2026-12-02', sleptAt: iso(new Date(2026, 11, 1, 23, 50)), wokeAt: iso(at(2, 6, 0)), source: 'edited' }, // 수 370
      { date: '2026-12-03', skipped: true },
    ],
  });
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

describe('주간 기록 시트', () => {
  it('제목과 평균 문구', async () => {
    await render(<SleepLogSheet />);
    expect(screen.getByText('이번 주 (11월 30일~12월 6일)')).toBeTruthy();
    expect(screen.getByText('평균 6시간 55분 · 목표보다 35분 짧아요')).toBeTruthy();
  });

  it('요일 줄 접근성 라벨', async () => {
    await render(<SleepLogSheet />);
    expect(screen.getByTestId('week-day-0').props.accessibilityLabel).toBe('월요일, 7시간 40분 잤어요');
    expect(screen.getByTestId('week-day-1').props.accessibilityLabel).toBe('화요일, 기록 없음');
    expect(screen.getByTestId('week-day-3').props.accessibilityLabel).toBe('목요일, 기록 없음'); // 건너뛰기
    expect(screen.getByTestId('week-day-6').props.accessibilityLabel).toBe('일요일, 기록 없음');
  });

  it('미래 줄은 눌러도 열리지 않는다', async () => {
    await render(<SleepLogSheet />);
    expect(screen.getByTestId('week-day-5').props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByTestId('week-day-5'));
    await fireEvent.press(screen.getByTestId('week-day-6'));
    expect(router.push).not.toHaveBeenCalled();
  });

  it('기록 있는 날을 누르면 값을 채워 고치기 시트를 연다', async () => {
    await render(<SleepLogSheet />);
    await fireEvent.press(screen.getByTestId('week-day-0'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/sleep-log-edit',
      params: { date: '2026-11-30', slept: iso(monSlept), woke: iso(monWoke), source: 'edited' },
    });
  });

  it('기록 없는 날과 건너뛴 날은 manual로 연다', async () => {
    await render(<SleepLogSheet />);
    await fireEvent.press(screen.getByTestId('week-day-1'));
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/sleep-log-edit',
      params: { date: '2026-12-01', source: 'manual' },
    });
    await fireEvent.press(screen.getByTestId('week-day-3'));
    expect(router.push).toHaveBeenLastCalledWith({
      pathname: '/sleep-log-edit',
      params: { date: '2026-12-03', source: 'manual' },
    });
  });

  it('오늘 줄은 누를 수 있다', async () => {
    await render(<SleepLogSheet />);
    await fireEvent.press(screen.getByTestId('week-day-4'));
    expect(router.push).toHaveBeenCalledTimes(1);
  });

  it('이번 주에는 다음 주 버튼이 막혀 있다', async () => {
    await render(<SleepLogSheet />);
    expect(screen.getByTestId('week-next').props.accessibilityState).toMatchObject({ disabled: true });
    expect(screen.getByText('다음 주 ›')).toBeTruthy();
  });

  it('지난주로 가면 제목이 바뀌고, 8주 전까지만 간다', async () => {
    await render(<SleepLogSheet />);
    await fireEvent.press(screen.getByTestId('week-prev'));
    expect(screen.getByText('11월 23일~29일')).toBeTruthy();
    expect(screen.getByText('이 주에는 기록이 없어요')).toBeTruthy();
    expect(screen.getByTestId('week-next').props.accessibilityState?.disabled).toBeFalsy();
    for (let i = 0; i < 7; i++) await fireEvent.press(screen.getByTestId('week-prev'));
    expect(screen.getByTestId('week-prev').props.accessibilityState).toMatchObject({ disabled: true });
    await fireEvent.press(screen.getByTestId('week-prev'));
    expect(screen.getByText('10월 5일~11일')).toBeTruthy();
  });

  it('기록 없는 주는 안내 문구', async () => {
    useAppStore.setState({ sleepLogs: [] });
    await render(<SleepLogSheet />);
    expect(screen.getByText('이 주에는 기록이 없어요')).toBeTruthy();
  });
});
