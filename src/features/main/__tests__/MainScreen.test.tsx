import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import MainScreen from '@/app/index';
import { ensureReminderPermission } from '@/features/reminder/ensurePermission';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    Redirect: ({ href }: { href: string }) => <Text>redirect:{href}</Text>,
  };
});

jest.mock('@/features/reminder/ensurePermission', () => ({ ensureReminderPermission: jest.fn() }));

const initial = useAppStore.getState();

beforeEach(() => {
  // 22:00 (한국 시간)
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 22, 0) });
  useAppStore.setState(initial, true);
  useAppStore.getState().completeOnboarding();
});

afterEach(() => {
  jest.useRealTimers();
});

it('첫 실행이면 온보딩으로 보낸다', async () => {
  useAppStore.getState().resetOnboarding();
  await render(<MainScreen />);
  expect(screen.getByText('redirect:/onboarding')).toBeTruthy();
});

it('저장된 기본 루틴으로 바로 결과가 보인다 (9시간 40분 / 오전 7:55 / 새벽 12:10)', async () => {
  await render(<MainScreen />);
  expect(screen.getByLabelText('나가는 시간, 내일 오전 9시')).toBeTruthy();
  expect(screen.getByLabelText('지금 자면 9시간 40분 잘 수 있어요')).toBeTruthy();
  expect(screen.getByLabelText('일어날 시간 오전 7시 55분, 준비 1시간 5분')).toBeTruthy();
  expect(
    screen.getByLabelText('7시간 30분 자려면 새벽 12시 10분까지 누워야 해요. 2시간 10분 남았어요'),
  ).toBeTruthy();
  expect(screen.getByRole('button', { name: '오전 7:55 알람 맞추기' })).toBeTruthy();
});

it('목표 수면 +30분 → 자야 할 시각이 30분 당겨진다', async () => {
  await render(<MainScreen />);
  await fireEvent.press(screen.getByTestId('target-inc'));
  expect(useAppStore.getState().lastInput.targetSleepMin).toBe(480);
  expect(screen.getByLabelText('8시간 자려면 오후 11시 40분까지 누워야 해요. 1시간 40분 남았어요')).toBeTruthy();
});

it('출발 시간을 바꾸면 결과가 즉시 바뀐다', async () => {
  await render(<MainScreen />);
  await fireEvent(screen.getByTestId('depart'), 'press'); // 피커 열기 (iOS 시트로 이동)
  useAppStore.getState().setDepartTime('08:00');
  expect(await screen.findByLabelText('지금 자면 8시간 40분 잘 수 있어요')).toBeTruthy();
});

it('준비 시간이 출발까지 남은 시간보다 길면 경고 카드와 함께 알람 버튼을 숨긴다', async () => {
  jest.setSystemTime(new Date(2026, 11, 2, 8, 20));
  await render(<MainScreen />);
  expect(screen.getByRole('alert', { name: '지금 준비 시작해도 25분 늦어요' })).toBeTruthy();
  expect(screen.queryByTestId('alarm')).toBeNull();
});

describe('취침 알림 종 버튼', () => {
  const ensure = ensureReminderPermission as jest.MockedFunction<typeof ensureReminderPermission>;

  it('권한이 있으면 10분 전으로 켜지고, 다시 누르면 꺼진다', async () => {
    ensure.mockResolvedValue(true);
    await render(<MainScreen />);
    await fireEvent.press(screen.getByRole('button', { name: '취침 알림 받기' }));
    await waitFor(() => expect(useAppStore.getState().settings.bedtimeReminderMin).toBe(10));
    // 자야 할 시각 00:10 의 10분 전
    const on = screen.getByRole('button', { name: '취침 알림 켜짐, 새벽 12시에 알려드려요', selected: true });
    await fireEvent.press(on);
    expect(useAppStore.getState().settings.bedtimeReminderMin).toBeNull();
    expect(screen.getByRole('button', { name: '취침 알림 받기' })).toBeTruthy();
  });

  it('권한이 없으면 켜지지 않는다', async () => {
    ensure.mockResolvedValue(false);
    await render(<MainScreen />);
    await fireEvent.press(screen.getByRole('button', { name: '취침 알림 받기' }));
    await waitFor(() => expect(ensure).toHaveBeenCalled());
    expect(useAppStore.getState().settings.bedtimeReminderMin).toBeNull();
  });
});
