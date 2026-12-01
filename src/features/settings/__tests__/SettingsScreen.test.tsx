import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import SettingsScreen from '@/app/settings';
import { ensureReminderPermission } from '@/features/reminder/ensurePermission';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() } }));
jest.mock('@/features/reminder/ensurePermission', () => ({ ensureReminderPermission: jest.fn() }));

const ensure = ensureReminderPermission as jest.MockedFunction<typeof ensureReminderPermission>;

const initial = useAppStore.getState();
const settings = () => useAppStore.getState().settings;
const increment = { nativeEvent: { actionName: 'increment' } };

beforeEach(() => {
  useAppStore.setState(initial, true);
  jest.clearAllMocks();
});

it('잠드는 데 걸리는 시간은 5분 단위', async () => {
  await render(<SettingsScreen />);
  await fireEvent(screen.getByTestId('fall-asleep'), 'accessibilityAction', increment);
  expect(settings().fallAsleepMin).toBe(20);
});

it('기본 목표 수면을 바꾸면 메인 목표도 같이 바뀐다', async () => {
  await render(<SettingsScreen />);
  await fireEvent(screen.getByTestId('target-default'), 'accessibilityAction', increment);
  expect(settings().targetSleepMin).toBe(480);
  expect(useAppStore.getState().lastInput.targetSleepMin).toBe(480);
});

it('토글: 수면 주기 추천, 24시간제', async () => {
  await render(<SettingsScreen />);
  await fireEvent(screen.getByLabelText('수면 주기 추천'), 'valueChange', true);
  await fireEvent(screen.getByLabelText('24시간제'), 'valueChange', true);
  expect(settings()).toMatchObject({ cycleMode: true, use24h: true });
});

it('취침 알림·테마는 하나만 고른다 (알림은 권한 확인 후)', async () => {
  ensure.mockResolvedValue(true);
  await render(<SettingsScreen />);
  expect(screen.getByRole('radio', { name: '취침 알림 끄기', checked: true })).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: '10분 전' }));
  await waitFor(() => expect(settings().bedtimeReminderMin).toBe(10));
  await fireEvent.press(screen.getByRole('radio', { name: '라이트' }));
  expect(settings().themeMode).toBe('light');
  expect(screen.getByRole('radio', { name: '10분 전', checked: true })).toBeTruthy();
});

it('취침 알림을 켜면 오늘 밤 알릴 시각을 보여준다', async () => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 22, 0) });
  useAppStore.getState().setBedtimeReminder(10);
  await render(<SettingsScreen />);
  expect(screen.getByText('새벽 12:00에 알려드려요')).toBeTruthy();
  jest.useRealTimers();
});

it('알림 권한이 없으면 취침 알림이 켜지지 않는다', async () => {
  ensure.mockResolvedValue(false);
  await render(<SettingsScreen />);
  await fireEvent.press(screen.getByRole('radio', { name: '30분 전' }));
  await waitFor(() => expect(ensure).toHaveBeenCalled());
  expect(settings().bedtimeReminderMin).toBeNull();
});

it('취침 알림 끄기는 권한을 묻지 않는다', async () => {
  useAppStore.getState().setBedtimeReminder(10);
  await render(<SettingsScreen />);
  await fireEvent.press(screen.getByRole('radio', { name: '취침 알림 끄기' }));
  await waitFor(() => expect(settings().bedtimeReminderMin).toBeNull());
  expect(ensure).not.toHaveBeenCalled();
});

it('iOS 알람 방식: 시스템 알람 / 알림', async () => {
  await render(<SettingsScreen />);
  expect(screen.getByRole('radio', { name: '시스템 알람', checked: true })).toBeTruthy();
  expect(screen.getByText('무음 모드에서도 울려요 (iOS 26 이상)')).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: '알림' }));
  expect(settings().alarmMethod).toBe('localNotification');
  expect(screen.getByText('무음·집중 모드에서는 소리가 나지 않을 수 있어요')).toBeTruthy();
});

it('처음 안내 다시 보기', async () => {
  useAppStore.getState().completeOnboarding();
  await render(<SettingsScreen />);
  await fireEvent.press(screen.getByRole('button', { name: '처음 안내 다시 보기' }));
  expect(settings().onboardingDone).toBe(false);
  expect(router.replace).toHaveBeenCalledWith('/onboarding');
});

it('기기에만 저장된다는 안내', async () => {
  await render(<SettingsScreen />);
  expect(screen.getByText('모든 기록은 이 기기에만 저장돼요. 앱을 지우면 함께 지워져요.')).toBeTruthy();
});
