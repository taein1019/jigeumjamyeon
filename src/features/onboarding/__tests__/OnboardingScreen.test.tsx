import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import OnboardingScreen from '@/app/onboarding';
import { requestNotificationPermission } from '@/features/notifications/permission';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() } }));
jest.mock('@/features/notifications/permission', () => ({ requestNotificationPermission: jest.fn() }));

const request = requestNotificationPermission as jest.MockedFunction<typeof requestNotificationPermission>;
const initial = useAppStore.getState();

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 22, 0) });
  useAppStore.setState(initial, true);
  jest.clearAllMocks();
});

afterEach(() => jest.useRealTimers());

async function goToStep3() {
  await render(<OnboardingScreen />);
  await fireEvent.press(screen.getByRole('button', { name: '다음' }));
  await fireEvent.press(screen.getByRole('button', { name: '다음' }));
}

it('1장: 소개와 나가는 시간', async () => {
  await render(<OnboardingScreen />);
  expect(screen.getByLabelText('3단계 중 1단계')).toBeTruthy();
  expect(screen.getByText('그것만 알려주면 지금 자면 몇 시간 잘 수 있는지 알려드릴게요.')).toBeTruthy();
  expect(screen.getByLabelText('나가는 시간, 내일 오전 9시')).toBeTruthy();
});

it('2장: 준비 항목을 켜고 끄면 합계가 바뀌고, 이전으로 돌아갈 수 있다', async () => {
  await render(<OnboardingScreen />);
  await fireEvent.press(screen.getByRole('button', { name: '다음' }));
  expect(screen.getByLabelText('준비 총 1시간 5분')).toBeTruthy();
  await fireEvent(screen.getByLabelText('화장/머리 포함'), 'valueChange', true);
  expect(screen.getByLabelText('준비 총 1시간 20분')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '이전' }));
  expect(screen.getByLabelText('3단계 중 1단계')).toBeTruthy();
});

it('3장: 알림을 허용하면 끝내고 메인으로', async () => {
  request.mockResolvedValue('granted');
  await goToStep3();
  expect(screen.getByText('취침 시간과 기상 알람을 알려드리려면 알림이 필요해요.')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '알림 허용하기' }));
  expect(request).toHaveBeenCalled();
  expect(useAppStore.getState().settings.onboardingDone).toBe(true);
  expect(router.replace).toHaveBeenCalledWith('/');
});

it('3장: 거절하면 안내 후 시작하기', async () => {
  request.mockResolvedValue('denied');
  await goToStep3();
  await fireEvent.press(screen.getByRole('button', { name: '알림 허용하기' }));
  expect(screen.getByText('괜찮아요. 기기 설정에서 언제든 켤 수 있어요.')).toBeTruthy();
  expect(useAppStore.getState().settings.onboardingDone).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: '시작하기' }));
  expect(useAppStore.getState().settings.onboardingDone).toBe(true);
});

it('3장: 나중에 할게요', async () => {
  await goToStep3();
  await fireEvent.press(screen.getByRole('button', { name: '나중에 할게요' }));
  expect(request).not.toHaveBeenCalled();
  expect(useAppStore.getState().settings.onboardingDone).toBe(true);
  expect(router.replace).toHaveBeenCalledWith('/');
});
