import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import MainScreen from '@/app/index';
import { ToastProvider } from '@/components';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    Redirect: ({ href }: { href: string }) => <Text>redirect:{href}</Text>,
  };
});
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: () => null,
  DateTimePickerAndroid: { open: jest.fn() },
}));
jest.mock('@/features/alarm/wakeAlarm', () => ({
  setWakeAlarm: jest.fn(),
  cancelWakeAlarm: jest.fn(),
  canCancelAlarm: () => true,
}));
jest.mock('@/features/alarm/useAlarmPermission', () => ({
  useAlarmPermission: () => 'ok',
  requestAlarmPermission: jest.fn(),
}));

const initial = useAppStore.getState();
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m);
const slept = at(5, 23, 40);
const woke = at(6, 7, 55);

function seedBoth() {
  useAppStore.setState({
    sleepModeOpens: [slept.toISOString()],
    alarmLogs: [
      { id: 'a1', wakeAt: woke.toISOString(), method: 'androidClock', createdAt: at(5, 22, 0).toISOString() },
    ],
  });
}

function renderMain() {
  return render(
    <ToastProvider>
      <MainScreen />
    </ToastProvider>,
  );
}

beforeEach(() => {
  jest.useFakeTimers({ now: at(6, 8, 0) });
  useAppStore.setState(initial, true);
  useAppStore.getState().completeOnboarding();
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

describe('아침 확인 카드', () => {
  it('후보가 둘 다 있으면 시각과 잔 시간을 보여 준다', async () => {
    seedBoth();
    await renderMain();
    expect(screen.getByTestId('morning-card')).toBeTruthy();
    expect(screen.getByText('어젯밤')).toBeTruthy();
    expect(screen.getByText('오후 11:40 → 오전 7:55')).toBeTruthy();
    expect(screen.getByText('8시간 15분 잤어요')).toBeTruthy();
  });

  it('맞아요: confirmed로 저장하고 토스트, 카드가 사라진다', async () => {
    seedBoth();
    await renderMain();
    await fireEvent.press(screen.getByTestId('morning-confirm'));
    expect(useAppStore.getState().sleepLogs).toEqual([
      { date: '2026-12-06', sleptAt: slept.toISOString(), wokeAt: woke.toISOString(), source: 'confirmed' },
    ]);
    expect(await screen.findByText('기록했어요', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByTestId('morning-card')).toBeNull();
  });

  it('고치기: 후보를 채워 고치기 시트로 보낸다', async () => {
    seedBoth();
    await renderMain();
    await fireEvent.press(screen.getByTestId('morning-edit'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/sleep-log-edit',
      params: { date: '2026-12-06', slept: slept.toISOString(), woke: woke.toISOString(), source: 'edited' },
    });
  });

  it('건너뛰기: 건너뛰기를 저장하고 카드가 사라진다', async () => {
    seedBoth();
    await renderMain();
    await fireEvent.press(screen.getByTestId('morning-skip'));
    expect(useAppStore.getState().sleepLogs).toEqual([{ date: '2026-12-06', skipped: true }]);
    expect(screen.queryByTestId('morning-card')).toBeNull();
  });

  it('후보가 없으면 물어보고, 적기는 manual로 시트를 연다', async () => {
    await renderMain();
    expect(screen.getByText('어젯밤 몇 시에 자고 일어났어요?')).toBeTruthy();
    expect(screen.queryByTestId('morning-confirm')).toBeNull();
    await fireEvent.press(screen.getByTestId('morning-edit'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/sleep-log-edit',
      params: { date: '2026-12-06', source: 'manual' },
    });
  });

  it('후보가 하나뿐이면 있는 것만 넘긴다', async () => {
    useAppStore.setState({ sleepModeOpens: [slept.toISOString()] });
    await renderMain();
    await fireEvent.press(screen.getByTestId('morning-edit'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/sleep-log-edit',
      params: { date: '2026-12-06', source: 'manual', slept: slept.toISOString() },
    });
  });

  it.each([
    ['03:59', at(6, 3, 59)],
    ['12:00', at(6, 12, 0)],
  ])('%s에는 카드가 없다', async (_name, now) => {
    jest.setSystemTime(now);
    await renderMain();
    expect(screen.queryByTestId('morning-card')).toBeNull();
  });

  it('04:00과 11:59에는 카드가 있다', async () => {
    jest.setSystemTime(at(6, 4, 0));
    const first = await renderMain();
    expect(screen.getByTestId('morning-card')).toBeTruthy();
    await first.unmount();
    jest.setSystemTime(at(6, 11, 59));
    await renderMain();
    expect(screen.getByTestId('morning-card')).toBeTruthy();
  });

  it('쉬는 날 화면에도 카드가 있다 (토요일 쉼)', async () => {
    useAppStore.getState().setWeekday(6, null);
    useAppStore.getState().setWeekday(0, null);
    jest.setSystemTime(at(5, 8, 0));
    await renderMain();
    expect(screen.getByTestId('rest-day')).toBeTruthy();
    expect(screen.getByTestId('morning-card')).toBeTruthy();
  });
});
