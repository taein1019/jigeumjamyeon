/**
 * 접근성 점검 — 모든 화면에서 누르거나 조절하는 요소는 스크린리더가 읽을 이름이 있어야 한다.
 * (이름 없는 아이콘 버튼 금지, 숫자는 문장으로 읽힘)
 */
import { render, screen } from '@testing-library/react-native';
import { useLocalSearchParams } from 'expo-router';
import type { ReactElement } from 'react';

import ChooseSheet from '@/app/choose';
import DepartTimeSheet from '@/app/depart-time';
import MainScreen from '@/app/index';
import OnboardingScreen from '@/app/onboarding';
import PresetsSheet from '@/app/presets';
import RoutineScreen from '@/app/routine';
import SettingsScreen from '@/app/settings';
import TargetSleepSheet from '@/app/target-sleep';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
    Redirect: ({ href }: { href: string }) => <Text>redirect:{href}</Text>,
    useLocalSearchParams: jest.fn(() => ({})),
  };
});
jest.mock('@/features/reminder/ensurePermission', () => ({ ensureReminderPermission: jest.fn() }));
jest.mock('@/features/alarm/wakeAlarm', () => ({
  setWakeAlarm: jest.fn(),
  cancelWakeAlarm: jest.fn(),
  canCancelAlarm: () => true,
}));
jest.mock('@/features/alarm/useAlarmPermission', () => ({
  useAlarmPermission: () => 'ok',
  requestAlarmPermission: jest.fn(),
}));
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: (props: { testID?: string }) => <View {...props} />,
    DateTimePickerAndroid: { open: jest.fn() },
  };
});

const ROLES = ['button', 'radio', 'adjustable', 'switch', 'checkbox'] as const;
const initial = useAppStore.getState();

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 1, 22, 0) });
  useAppStore.setState(initial, true);
  useAppStore.getState().completeOnboarding();
  useAppStore.getState().setCycleMode(true);
  (useLocalSearchParams as jest.Mock).mockReturnValue({});
});

afterEach(() => jest.useRealTimers());

const SCREENS: [string, () => ReactElement][] = [
  ['메인', () => <MainScreen />],
  ['준비 루틴', () => <RoutineScreen />],
  ['루틴 바꾸기', () => <PresetsSheet />],
  ['설정', () => <SettingsScreen />],
  ['첫 실행 안내', () => <OnboardingScreen />],
  ['출발 시간 시트', () => <DepartTimeSheet />],
  ['목표 수면 시트', () => <TargetSleepSheet />],
  ['고르기 시트', () => <ChooseSheet />],
];

describe.each(SCREENS)('%s', (_name, element) => {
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
  expect(screen.queryAllByRole('button').length).toBeGreaterThanOrEqual(5);
  (useLocalSearchParams as jest.Mock).mockReturnValue({ field: 'theme' });
  await render(<ChooseSheet />);
  expect(screen.queryAllByRole('radio')).toHaveLength(3);
  await render(<RoutineScreen />);
  expect(screen.queryAllByRole('adjustable').length).toBeGreaterThanOrEqual(5);
});

it('메인: 히어로와 목록이 문장으로 읽힌다', async () => {
  await render(<MainScreen />);
  expect(screen.getByLabelText(/^지금 자면 \d+시간( \d+분)? 잘 수 있어요\. /)).toBeTruthy();
  expect(screen.getByLabelText('일어날 시간, 오전 7시 55분')).toBeTruthy();
  expect(screen.getByLabelText('7시간 30분 자려면, 밤 12시 10분까지 누워요')).toBeTruthy();
  expect(screen.getByLabelText('나가는 시간, 내일 오전 9시')).toBeTruthy();
});
