import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';

import OnboardingScreen from '@/app/onboarding';
import { requestAlarmPermission } from '@/features/alarm/useAlarmPermission';
import { requestNotificationPermission } from '@/features/notifications/permission';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() } }));
jest.mock('@/features/notifications/permission', () => ({ requestNotificationPermission: jest.fn() }));
jest.mock('@/features/alarm/useAlarmPermission', () => ({ requestAlarmPermission: jest.fn() }));
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: (props: { testID?: string }) => <View {...props} />,
    DateTimePickerAndroid: { open: jest.fn() },
  };
});

const notif = requestNotificationPermission as jest.Mock;
const alarm = requestAlarmPermission as jest.Mock;
const initial = useAppStore.getState();

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 22, 0) });
  useAppStore.setState(initial, true);
  jest.clearAllMocks();
  notif.mockResolvedValue('granted');
  alarm.mockResolvedValue(undefined);
});
afterEach(() => jest.useRealTimers());

async function next() {
  await fireEvent.press(screen.getByRole('button', { name: '다음' }));
}

it('1장: 제목·설명·휠, 휠을 돌리면 나가는 시간이 바뀐다', async () => {
  await render(<OnboardingScreen />);
  expect(screen.getByLabelText('3단계 중 1단계')).toBeTruthy();
  expect(screen.getByText('내일 몇 시에 나가요?')).toBeTruthy();
  expect(screen.getByText('이 시간만 알면 언제 일어나고 언제 자야 할지 계산해 드려요')).toBeTruthy();
  expect(screen.queryByRole('button', { name: '이전' })).toBeNull();
  await fireEvent(screen.getByTestId('onboarding-picker'), 'valueChange', {}, new Date(2026, 11, 1, 8, 0));
  // 온보딩의 나가는 시간 = 루틴의 평소 나가는 시간 (그 밤 예외가 아님)
  expect(useAppStore.getState().presets[0].defaultDepartTime).toBe('08:00');
  expect(useAppStore.getState().lastInput.nightOverride).toBeUndefined();
  expect(screen.getByTestId('onboarding-picker').props.value).toEqual(new Date(2026, 11, 1, 8, 0));
});

it('2장: 체크 줄로 고르면 합계가 바뀌고, "이전"으로 돌아갈 수 있다', async () => {
  await render(<OnboardingScreen />);
  await next();
  expect(screen.getByText('나가기 전에 뭘 하나요?')).toBeTruthy();
  expect(screen.getByText('준비에 1시간 5분 걸려요')).toBeTruthy();
  await fireEvent.press(screen.getByRole('checkbox', { name: '화장/머리, 15분' }));
  expect(screen.getByText('준비에 1시간 20분 걸려요')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '이전' }));
  expect(screen.getByLabelText('3단계 중 1단계')).toBeTruthy();
});

it('3장: 허락하기 → 알림·알람 권한을 묻고 메인으로', async () => {
  await render(<OnboardingScreen />);
  await next();
  await next();
  expect(screen.getByText('알람과 알림을 허락해 주세요')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '허락하기' }));
  await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  expect(notif).toHaveBeenCalled();
  expect(alarm).toHaveBeenCalledWith('iosAlarmKit');
  expect(useAppStore.getState().settings.onboardingDone).toBe(true);
});

it('3장: 거절해도 시작할 수 있다 (메인에서 다시 안내)', async () => {
  notif.mockResolvedValue('denied');
  await render(<OnboardingScreen />);
  await next();
  await next();
  await fireEvent.press(screen.getByRole('button', { name: '허락하기' }));
  await waitFor(() => expect(useAppStore.getState().settings.onboardingDone).toBe(true));
});

it('3장: 나중에 할게요', async () => {
  await render(<OnboardingScreen />);
  await next();
  await next();
  await fireEvent.press(screen.getByRole('button', { name: '나중에 할게요' }));
  expect(notif).not.toHaveBeenCalled();
  expect(router.replace).toHaveBeenCalledWith('/');
});
