/**
 * 접근성 점검 — 모든 화면에서 누르거나 조절하는 요소는 스크린리더가 읽을 이름이 있어야 한다.
 * (완료 기준: "숫자에 접근성 라벨", 버튼·토글·스테퍼의 이름 누락 방지)
 */
import { render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import MainScreen from '@/app/index';
import OnboardingScreen from '@/app/onboarding';
import PresetsSheet from '@/app/presets';
import RoutineScreen from '@/app/routine';
import SettingsScreen from '@/app/settings';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
    Redirect: ({ href }: { href: string }) => <Text>redirect:{href}</Text>,
    useFocusEffect: (effect: () => void) => {
      const { useEffect } = jest.requireActual('react');
      useEffect(effect, [effect]);
    },
    useLocalSearchParams: () => ({}),
  };
});
jest.mock('@/features/reminder/ensurePermission', () => ({ ensureReminderPermission: jest.fn() }));
jest.mock('@/features/alarm/wakeAlarm', () => ({ setWakeAlarm: jest.fn() }));

const ROLES = ['button', 'radio', 'adjustable', 'switch'] as const;
const initial = useAppStore.getState();

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 22, 0) });
  useAppStore.setState(initial, true);
  useAppStore.getState().completeOnboarding();
  useAppStore.getState().setCycleMode(true); // 수면 주기 칩까지 그려지게
});

afterEach(() => jest.useRealTimers());

const SCREENS: [string, () => ReactElement][] = [
  ['메인', () => <MainScreen />],
  ['준비 루틴', () => <RoutineScreen />],
  ['루틴 바꾸기', () => <PresetsSheet />],
  ['설정', () => <SettingsScreen />],
  ['온보딩', () => <OnboardingScreen />],
];

describe.each(SCREENS)('%s 화면', (_name, element) => {
  it.each(ROLES)('모든 %s 요소에 이름이 있다', async (role) => {
    await render(element());
    const all = screen.queryAllByRole(role);
    const named = screen.queryAllByRole(role, { name: /\S/ });
    expect(named.length).toBe(all.length);
  });
});

it('점검이 실제로 요소를 찾고 있다 (빈 목록으로 통과하지 않게)', async () => {
  await render(<SettingsScreen />);
  expect(screen.queryAllByRole('switch').length).toBeGreaterThanOrEqual(2);
  expect(screen.queryAllByRole('radio').length).toBeGreaterThanOrEqual(5);
  expect(screen.queryAllByRole('adjustable').length).toBeGreaterThanOrEqual(2);
  expect(screen.queryAllByRole('button').length).toBeGreaterThanOrEqual(2);
});

it('메인: 큰 숫자들은 문장으로 읽힌다', async () => {
  await render(<MainScreen />);
  expect(screen.getByLabelText(/^지금 자면 \d+시간( \d+분)? 잘 수 있어요/)).toBeTruthy();
  expect(screen.getByLabelText(/^일어날 시간 오전 7시 55분/)).toBeTruthy();
  expect(screen.getByLabelText(/^7시간 30분 자려면 새벽 12시 10분까지 누워야 해요/)).toBeTruthy();
  expect(screen.getByLabelText(/^나가는 시간, 내일 오전 9시/)).toBeTruthy();
});

it('메인: 수면 주기 칩도 시각과 길이를 문장으로 읽는다', async () => {
  await render(<MainScreen />);
  expect(screen.getByRole('button', { name: '새벽 12시 10분에 누우면 5주기, 7시간 30분' })).toBeTruthy();
});
