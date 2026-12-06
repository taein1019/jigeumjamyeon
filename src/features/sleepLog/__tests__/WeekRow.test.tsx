import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import { WeekRow } from '../WeekRow';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const initial = useAppStore.getState();
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m);
const iso = (d: Date) => d.toISOString();

beforeEach(() => {
  jest.useFakeTimers({ now: at(4, 9, 0) }); // 금요일
  useAppStore.setState(initial, true);
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

describe('이번 주 기록 줄', () => {
  it('기록이 없으면 라벨만 보인다', async () => {
    await render(<WeekRow />);
    expect(screen.getByText('이번 주 수면 기록')).toBeTruthy();
    expect(screen.queryByText('이번 주 평균')).toBeNull();
    expect(screen.getByTestId('icon-ChevronRight')).toBeTruthy();
  });

  it('기록이 있으면 이번 주 평균을 보여 준다', async () => {
    useAppStore.setState({
      sleepLogs: [
        { date: '2026-12-02', sleptAt: iso(new Date(2026, 11, 1, 23, 50)), wokeAt: iso(at(2, 6, 0)), source: 'edited' }, // 370
        { date: '2026-11-30', sleptAt: iso(new Date(2026, 10, 29, 23, 0)), wokeAt: iso(new Date(2026, 10, 30, 6, 40)), source: 'confirmed' }, // 460
      ],
    });
    await render(<WeekRow />);
    expect(screen.getByText('이번 주 평균')).toBeTruthy();
    expect(screen.getByText('6시간 55분')).toBeTruthy();
  });

  it('누르면 주간 시트를 연다', async () => {
    await render(<WeekRow />);
    await fireEvent.press(screen.getByTestId('week-row'));
    expect(router.push).toHaveBeenCalledWith('/sleep-log');
  });
});
