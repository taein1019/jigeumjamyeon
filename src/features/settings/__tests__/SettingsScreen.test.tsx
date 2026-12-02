import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import ChooseSheet from '@/app/choose';
import SettingsScreen from '@/app/settings';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));

const params = useLocalSearchParams as jest.Mock;
const initial = useAppStore.getState();
const settings = () => useAppStore.getState().settings;

beforeEach(() => {
  useAppStore.setState(initial, true);
  jest.clearAllMocks();
});

describe('설정 화면 — 라벨 | 값 ›', () => {
  it('그룹과 값', async () => {
    await render(<SettingsScreen />);
    for (const name of [
      '목표 수면, 7시간 30분',
      '잠들기까지 걸리는 시간, 15분',
      '잠자리 알림 시간, 10분 전',
      '기상 알람 방식, 시스템 알람',
      '테마, 다크',
    ]) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    expect(screen.getByLabelText('수면 주기에 맞춰 추천')).toBeTruthy();
    expect(screen.getByLabelText('24시간제로 보기')).toBeTruthy();
  });

  it('값을 누르면 고르기 시트, 목표 수면은 목표 수면 시트', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByTestId('row-theme'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/choose', params: { field: 'theme' } });
    await fireEvent.press(screen.getByTestId('row-target'));
    expect(router.push).toHaveBeenCalledWith('/target-sleep');
  });

  it('스위치: 수면 주기 추천, 24시간제', async () => {
    await render(<SettingsScreen />);
    await fireEvent(screen.getByLabelText('수면 주기에 맞춰 추천'), 'valueChange', true);
    await fireEvent(screen.getByLabelText('24시간제로 보기'), 'valueChange', true);
    expect(settings()).toMatchObject({ cycleMode: true, use24h: true });
  });

  it('세그먼트처럼 넓은 컨트롤은 줄 안에 없다', async () => {
    await render(<SettingsScreen />);
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('처음 안내 다시 보기 · 기기 저장 안내', async () => {
    await render(<SettingsScreen />);
    await fireEvent.press(screen.getByRole('button', { name: '처음 안내 다시 보기' }));
    expect(router.replace).toHaveBeenCalledWith('/onboarding');
    expect(screen.getByText('모든 기록은 이 기기에만 저장돼요. 앱을 지우면 함께 지워져요.')).toBeTruthy();
  });
});

describe('고르기 시트', () => {
  it.each([
    ['theme', '라이트', () => settings().themeMode, 'light'],
    ['reminder', '30분 전', () => settings().bedtimeReminderMin, 30],
    ['fallAsleep', '20분', () => settings().fallAsleepMin, 20],
    ['alarmMethod', '알림', () => settings().alarmMethod, 'localNotification'],
  ] as const)('%s: "%s"를 고르면 저장하고 닫힌다', async (field, option, read, expected) => {
    params.mockReturnValue({ field });
    await render(<ChooseSheet />);
    await fireEvent.press(screen.getByRole('radio', { name: option }));
    expect(read()).toBe(expected);
    expect(router.back).toHaveBeenCalled();
  });

  it('지금 값에 체크', async () => {
    params.mockReturnValue({ field: 'theme' });
    await render(<ChooseSheet />);
    expect(screen.getByRole('radio', { name: '다크', checked: true })).toBeTruthy();
    expect(screen.getByRole('radio', { name: '시스템 따라가기', checked: false })).toBeTruthy();
  });
});
