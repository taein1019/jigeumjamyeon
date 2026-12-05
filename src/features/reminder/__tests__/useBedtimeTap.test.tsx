import { act, renderHook } from '@testing-library/react-native';
import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
} from 'expo-notifications';
import { router } from 'expo-router';

import { useAppStore } from '@/store/useAppStore';

import { useBedtimeTap } from '../useBedtimeTap';

jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponse: jest.fn(),
  clearLastNotificationResponse: jest.fn(),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  usePathname: () => '/',
  useRootNavigationState: () => ({ key: 'root' }),
}));
let mockHydrated = false;
jest.mock('@/store/useAppStore', () => ({
  ...jest.requireActual('@/store/useAppStore'),
  useStoreHydrated: () => mockHydrated,
}));
jest.mock('../scheduler', () => ({ BEDTIME_ID: 'bedtime-reminder' }));

const wakeAt = new Date(2026, 11, 2, 7, 55);
let nextDate = 1000;
let response = makeResponse();
function makeResponse() {
  return {
  actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
  notification: {
    date: nextDate++,
    request: { identifier: 'bedtime-reminder', content: { data: { url: '/sleep', wakeAt: wakeAt.toISOString() } } },
  },
  };
}
const getLast = getLastNotificationResponse as jest.Mock;
const addListener = addNotificationResponseReceivedListener as jest.Mock;
const initial = useAppStore.getState();

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 2, 0, 5), doNotFake: ['nextTick', 'setImmediate'] });
  jest.clearAllMocks();
  useAppStore.setState(initial, true);
  useAppStore.getState().completeOnboarding();
  mockHydrated = false;
  response = makeResponse();
  getLast.mockReturnValue(response);
});
afterEach(() => jest.useRealTimers());

it('저장값을 불러오기 전에는 이동하지 않고, 불러온 뒤 한 번만 이동하고 마지막 응답을 지운다', async () => {
  const { rerender } = await renderHook(() => useBedtimeTap());
  await act(async () => {});
  expect(router.push).not.toHaveBeenCalled();

  mockHydrated = true;
  await rerender({});
  await act(async () => {});
  expect(router.push).toHaveBeenCalledTimes(1);
  expect(router.push).toHaveBeenCalledWith('/sleep');
  expect(clearLastNotificationResponse).toHaveBeenCalledTimes(1);
});

it('콜드 스타트 처리 뒤 리스너로 같은 응답이 와도 다시 이동하지 않는다', async () => {
  mockHydrated = true;
  await renderHook(() => useBedtimeTap());
  await act(async () => {});
  expect(router.push).toHaveBeenCalledTimes(1);

  const listener = addListener.mock.calls[0][0];
  await act(async () => listener(response));
  expect(router.push).toHaveBeenCalledTimes(1);
});

it('리스너가 먼저 받은 응답을 마지막 응답 조회가 다시 처리하지 않는다', async () => {
  mockHydrated = true;
  getLast.mockImplementation(() => {
    addListener.mock.calls[0][0](response);
    return response;
  });
  await renderHook(() => useBedtimeTap());
  await act(async () => {});
  expect(router.push).toHaveBeenCalledTimes(1);
});

it('실행 중 리스너로 처리한 탭도 마지막 응답을 지운다', async () => {
  mockHydrated = true;
  getLast.mockReturnValue(null);
  await renderHook(() => useBedtimeTap());
  await act(async () => {});
  expect(clearLastNotificationResponse).not.toHaveBeenCalled();

  await act(async () => addListener.mock.calls[0][0](response));
  expect(router.push).toHaveBeenCalledWith('/sleep');
  expect(clearLastNotificationResponse).toHaveBeenCalledTimes(1);
});
