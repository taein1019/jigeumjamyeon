import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Platform } from 'react-native';

import SleepLogEditSheet from '@/app/sleep-log-edit';
import { ToastProvider } from '@/components';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({ router: { back: jest.fn() }, useLocalSearchParams: jest.fn() }));
jest.mock('@react-native-community/datetimepicker', () => {
  const { View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: (props: { testID?: string }) => <View {...props} />,
    DateTimePickerAndroid: { open: jest.fn() },
  };
});

const params = useLocalSearchParams as jest.Mock;
const initial = useAppStore.getState();
const at = (day: number, h: number, m = 0) => new Date(2026, 11, day, h, m);
const slept = at(5, 23, 40);
const woke = at(6, 7, 55);

function renderSheet() {
  return render(
    <ToastProvider>
      <SleepLogEditSheet />
    </ToastProvider>,
  );
}
const pickFrom = async (which: 'slept' | 'woke', date: Date) => {
  await fireEvent.press(screen.getByTestId(`log-edit-${which}`));
  await fireEvent(screen.getByTestId('log-edit-picker'), 'valueChange', {}, date);
};

beforeEach(() => {
  jest.useFakeTimers({ now: at(6, 8, 0) });
  useAppStore.setState(initial, true);
  params.mockReturnValue({
    date: '2026-12-06',
    slept: slept.toISOString(),
    woke: woke.toISOString(),
    source: 'edited',
  });
  jest.clearAllMocks();
});
afterEach(() => jest.useRealTimers());

describe('하루 고치기 시트', () => {
  it('제목과 미리 채운 값의 잔 시간', async () => {
    await renderSheet();
    expect(screen.getByText('12월 6일 아침까지 잔 시간')).toBeTruthy();
    expect(screen.getByText('오후 11:40')).toBeTruthy();
    expect(screen.getByText('오전 7:55')).toBeTruthy();
    expect(screen.getByText('8시간 15분 잤어요')).toBeTruthy();
  });

  it('기록은 분 단위로 고른다: 휠 간격 1분 (미리 채운 11:42가 그대로)', async () => {
    params.mockReturnValue({ date: '2026-12-06', slept: at(5, 23, 42).toISOString(), woke: woke.toISOString(), source: 'edited' });
    await renderSheet();
    expect(screen.getByText('오후 11:42')).toBeTruthy();
    expect(screen.getByTestId('log-edit-picker').props.minuteInterval).toBe(1);
  });

  it('Android 시간 대화상자도 1분 간격', async () => {
    const original = Platform.OS;
    Object.defineProperty(Platform, 'OS', { configurable: true, get: () => 'android' });
    try {
      await renderSheet();
      await fireEvent.press(screen.getByTestId('log-edit-slept'));
      expect(DateTimePickerAndroid.open).toHaveBeenCalledWith(expect.objectContaining({ minuteInterval: 1 }));
    } finally {
      Object.defineProperty(Platform, 'OS', { configurable: true, get: () => original });
    }
  });

  it('값이 없으면 전날 23:00 → 그날 07:00에서 시작한다', async () => {
    params.mockReturnValue({ date: '2026-12-06', source: 'manual' });
    await renderSheet();
    expect(screen.getByText('오후 11:00')).toBeTruthy();
    expect(screen.getByText('오전 7:00')).toBeTruthy();
    expect(screen.getByText('8시간 잤어요')).toBeTruthy();
  });

  it('깬 시각을 잠든 시각보다 앞으로 바꾸면 안내하고 저장을 막는다', async () => {
    await renderSheet();
    await pickFrom('woke', at(6, 0, 0));
    await pickFrom('slept', at(6, 1, 0)); // 잠든 12/6 01:00 > 깬 12/6 00:00
    expect(screen.getByText('깬 시각이 잠든 시각보다 늦어야 해요')).toBeTruthy();
    expect(screen.getByRole('button', { name: '저장하기' }).props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByTestId('log-edit-save'));
    expect(useAppStore.getState().sleepLogs).toEqual([]);
  });

  it('30분짜리면 시간 범위 안내', async () => {
    await renderSheet();
    await pickFrom('slept', at(6, 7, 25));
    expect(screen.getByText('1시간에서 16시간 사이로 정해 주세요')).toBeTruthy();
    expect(screen.getByRole('button', { name: '저장하기' }).props.accessibilityState.disabled).toBe(true);
  });

  it('잠든 시각은 12시 이후면 전날, 아니면 당일로 붙는다', async () => {
    await renderSheet();
    await pickFrom('woke', at(1, 3, 0));
    await pickFrom('slept', at(1, 12, 0));
    await fireEvent.press(screen.getByTestId('log-edit-save'));
    expect(useAppStore.getState().sleepLogs[0]).toMatchObject({ sleptAt: at(5, 12, 0).toISOString() });
    await pickFrom('slept', at(1, 1, 30));
    await fireEvent.press(screen.getByTestId('log-edit-save'));
    expect(useAppStore.getState().sleepLogs[0]).toMatchObject({ sleptAt: at(6, 1, 30).toISOString() });
  });

  it('저장하기: 저장하고 닫고 토스트', async () => {
    await renderSheet();
    await pickFrom('slept', at(1, 23, 30));
    await fireEvent.press(screen.getByTestId('log-edit-save'));
    expect(useAppStore.getState().sleepLogs).toEqual([
      { date: '2026-12-06', sleptAt: at(5, 23, 30).toISOString(), wokeAt: woke.toISOString(), source: 'edited' },
    ]);
    expect(router.back).toHaveBeenCalled();
    expect(await screen.findByText('기록했어요', { includeHiddenElements: true })).toBeTruthy();
  });

  it('source=manual이면 manual로 저장한다', async () => {
    params.mockReturnValue({ date: '2026-12-06', source: 'manual' });
    await renderSheet();
    await fireEvent.press(screen.getByTestId('log-edit-save'));
    expect(useAppStore.getState().sleepLogs[0]).toMatchObject({ source: 'manual' });
  });

  it('기록이 없으면 지우기 버튼이 없다', async () => {
    await renderSheet();
    expect(screen.queryByTestId('log-edit-delete')).toBeNull();
  });

  it('기록이 있으면 기록 지우기로 지우고 닫는다', async () => {
    useAppStore.getState().saveSleepLog('2026-12-06', slept, woke, 'confirmed');
    await renderSheet();
    await fireEvent.press(screen.getByRole('button', { name: '기록 지우기' }));
    expect(useAppStore.getState().sleepLogs).toEqual([]);
    expect(router.back).toHaveBeenCalled();
  });

  it('건너뛰기 표시만 있으면 지우기 버튼이 없다', async () => {
    useAppStore.getState().skipSleepLog('2026-12-06');
    await renderSheet();
    expect(screen.queryByTestId('log-edit-delete')).toBeNull();
  });
});
