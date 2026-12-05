import { renderHook } from '@testing-library/react-native';

import { useAppStore } from '@/store/useAppStore';

import { useBedtimePlan } from '../useBedtimeReminder';

const initial = useAppStore.getState();
const at = (h: number, m: number, day: number) => new Date(2026, 11, day, h, m);

beforeEach(() => {
  jest.useFakeTimers({ now: at(10, 0, 6) });
  useAppStore.setState(initial, true);
  useAppStore.getState().completeOnboarding();
  useAppStore.getState().setBedtimeReminderOn(true);
  useAppStore.getState().setWeekday(6, null);
  useAppStore.getState().setWeekday(0, null);
});

afterEach(() => jest.useRealTimers());

// 2026-12-05 토, 12-06 일은 쉬는 날, 12-07 월은 출근 (토·일 쉼)
it('일 10:00 쉬는 날 아침: 오늘 밤(월 출근 전) 알림을 예약한다', async () => {
  const { result } = await renderHook(() => useBedtimePlan());
  expect(result.current).not.toBeNull();
  expect(result.current!.fireAt.getTime()).toBeGreaterThan(at(10, 0, 6).getTime());
  expect(result.current!.fireAt.getTime()).toBeLessThan(at(10, 0, 7).getTime());
});

it('토 10:00 (일도 쉼): 알림 없음', async () => {
  jest.setSystemTime(at(10, 0, 5));
  const { result } = await renderHook(() => useBedtimePlan());
  expect(result.current).toBeNull();
});

it('일 13:00: 기존대로 월요일 아침 기준 알림', async () => {
  jest.setSystemTime(at(13, 0, 6));
  const { result } = await renderHook(() => useBedtimePlan());
  expect(result.current).not.toBeNull();
});
