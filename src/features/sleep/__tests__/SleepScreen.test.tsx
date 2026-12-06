import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { AccessibilityInfo, AppState, BackHandler, StyleSheet, type AppStateStatus } from 'react-native';

import SleepScreen from '@/app/sleep';
import { ToastProvider } from '@/components';
import { setWakeAlarm } from '@/features/alarm/wakeAlarm';
import { useSleepSound } from '@/features/sleepSound/useSleepSound';
import { useAppStore } from '@/store/useAppStore';
import { opacity } from '@/theme/tokens';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('expo-keep-awake', () => ({
  activateKeepAwakeAsync: jest.fn(() => Promise.resolve()),
  deactivateKeepAwake: jest.fn(() => Promise.resolve()),
}));
jest.mock('@/features/alarm/wakeAlarm', () => ({
  setWakeAlarm: jest.fn(),
  cancelWakeAlarm: jest.fn(),
  canCancelAlarm: (m: string) => m !== 'androidClock',
}));
jest.mock('@/features/alarm/useAlarmPermission', () => ({
  useAlarmPermission: () => 'ok',
  requestAlarmPermission: jest.fn(),
}));
let mockPlaying = true;
const mockRestart = jest.fn();
const mockStop = jest.fn();
jest.mock('@/features/sleepSound/useSleepSound', () => ({
  useSleepSound: jest.fn(() => ({ playing: mockPlaying, restart: mockRestart, stop: mockStop })),
}));

const activate = activateKeepAwakeAsync as jest.MockedFunction<typeof activateKeepAwakeAsync>;
const deactivate = deactivateKeepAwake as jest.MockedFunction<typeof deactivateKeepAwake>;
const set = setWakeAlarm as jest.MockedFunction<typeof setWakeAlarm>;
const sound = useSleepSound as jest.MockedFunction<typeof useSleepSound>;
const initial = useAppStore.getState();
const TAG = 'sleep-breathing';

function at(h: number, m: number, day = 1) {
  return new Date(2026, 11, day, h, m);
}

let appStateListeners: ((s: AppStateStatus) => void)[] = [];
type BackListener = Parameters<typeof BackHandler.addEventListener>[1];
let backListeners: BackListener[] = [];

beforeEach(() => {
  jest.useFakeTimers({ now: at(22, 0) });
  useAppStore.setState(initial, true);
  useAppStore.getState().completeOnboarding();
  jest.clearAllMocks();
  mockPlaying = true;
  appStateListeners = [];
  backListeners = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListeners.push(listener);
    return { remove: () => (appStateListeners = appStateListeners.filter((l) => l !== listener)) };
  });
  jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_type, listener) => {
    backListeners.push(listener);
    return { remove: () => (backListeners = backListeners.filter((l) => l !== listener)) };
  });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const advance = (ms: number) =>
  act(async () => {
    jest.advanceTimersByTime(ms);
  });
const dino = (pose: string) => screen.queryByTestId(`dino-${pose}`, { includeHiddenElements: true });
const button = (name: string) => screen.getByRole('button', { name });

describe('숨쉬기', () => {
  // 60초를 가짜 타이머로 돌리면서 애니메이션 프레임을 하나하나 처리해서, 전체 테스트를 함께 돌릴 때 5초를 넘긴다
  it('들어오면 들이쉬어요·6번 남았어요, 60초 뒤 잘 자요와 한 번 더', async () => {
    await render(<SleepScreen />);
    expect(screen.getByRole('header', { name: '잠들기 모드. 공룡과 함께 천천히 숨쉬어요' })).toBeTruthy();
    expect(screen.getByText('들이쉬어요')).toBeTruthy();
    expect(screen.getByText('6번 남았어요')).toBeTruthy();
    expect(dino('breathing')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '한 번 더' })).toBeNull();

    await advance(4000);
    expect(screen.getByText('내쉬어요')).toBeTruthy();
    expect(screen.getByText('6번 남았어요')).toBeTruthy();

    await advance(6000);
    expect(screen.getByText('들이쉬어요')).toBeTruthy();
    expect(screen.getByText('5번 남았어요')).toBeTruthy();

    await advance(50_000);
    expect(screen.getByText('잘 자요')).toBeTruthy();
    expect(screen.queryByText('들이쉬어요')).toBeNull();
    expect(screen.queryByText(/번 남았어요/)).toBeNull();
    expect(dino('asleep')).toBeTruthy();
    expect(dino('breathing')).toBeNull();

    await fireEvent.press(button('한 번 더'));
    expect(screen.getByText('들이쉬어요')).toBeTruthy();
    expect(screen.getByText('6번 남았어요')).toBeTruthy();
    expect(dino('breathing')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '한 번 더' })).toBeNull();
  }, 20_000);

  it('숨쉬는 동안만 화면을 켜 둔다', async () => {
    await render(<SleepScreen />);
    expect(activate).toHaveBeenCalledTimes(1);
    expect(activate).toHaveBeenCalledWith(TAG);
    expect(deactivate).not.toHaveBeenCalled();

    await advance(60_000);
    expect(deactivate).toHaveBeenCalledWith(TAG);

    await fireEvent.press(button('한 번 더'));
    expect(activate).toHaveBeenCalledTimes(2);
  }, 20_000); // 위 테스트처럼 60초를 가짜 타이머로 돌려서 전체 실행 때 5초를 넘긴다

  it('unmount하면 화면 켜 두기를 푼다', async () => {
    const { unmount } = await render(<SleepScreen />);
    expect(deactivate).not.toHaveBeenCalled();
    await act(async () => unmount());
    expect(deactivate).toHaveBeenCalledWith(TAG);
  });

  it('공룡은 숨쉬는 동안에도 잘 자요 뒤에도 낮은 밝기', async () => {
    await render(<SleepScreen />);
    const dinoOpacity = () =>
      StyleSheet.flatten(screen.getByTestId('sleep-dino', { includeHiddenElements: true }).props.style).opacity;
    expect(dinoOpacity()).toBe(opacity.sleepDino);
    expect(StyleSheet.flatten(screen.getByTestId('sleep-dim').props.style).opacity).toBe(1);

    await advance(60_000);
    expect(dinoOpacity()).toBe(opacity.sleepDino);
    expect(StyleSheet.flatten(screen.getByTestId('sleep-dim').props.style).opacity).toBe(opacity.sleepDim);
  });

  it('잘 자요 뒤 어두워져도 아래 버튼(한 번 더·그만하기)은 어둡게 하지 않는다', async () => {
    await render(<SleepScreen />);
    await advance(60_000);
    const dimmed = within(screen.getByTestId('sleep-dim'));
    expect(dimmed.queryByRole('button', { name: '한 번 더' })).toBeNull();
    expect(dimmed.queryByRole('button', { name: '그만하기' })).toBeNull();
    expect(button('한 번 더')).toBeTruthy();
    expect(button('그만하기')).toBeTruthy();
  });

  it('AppState background면 화면 켜 두기를 푼다', async () => {
    await render(<SleepScreen />);
    await act(async () => appStateListeners.forEach((l) => l('background')));
    expect(deactivate).toHaveBeenCalledWith(TAG);

    // 숨쉬는 중에 돌아오면 다시 켜 둔다
    await act(async () => appStateListeners.forEach((l) => l('active')));
    expect(activate).toHaveBeenCalledTimes(2);
  });
});

describe('알람 줄', () => {
  it('알람 없음 → 알람이 아직 없어요 + 맞추기 누르면 setWakeAlarm 호출', async () => {
    set.mockResolvedValue({ ok: true, method: 'iosAlarmKit', fellBack: false, externalIds: ['U1'] });
    await render(<SleepScreen />);
    expect(screen.getByText('알람이 아직 없어요')).toBeTruthy();
    await fireEvent.press(button('맞추기'));
    expect(set).toHaveBeenCalledWith(expect.objectContaining({ method: 'iosAlarmKit' }));
    await waitFor(() => expect(screen.getByText('오전 7:55에 깨워 드려요')).toBeTruthy());
    expect(screen.queryByText('알람이 아직 없어요')).toBeNull();
    expect(screen.queryByRole('button', { name: '맞추기' })).toBeNull();
  });

  it('맞춰도 밝은 토스트는 띄우지 않고 스크린리더에만 알린다', async () => {
    set.mockResolvedValue({ ok: true, method: 'iosAlarmKit', fellBack: false, externalIds: ['U1'] });
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
    await render(
      <ToastProvider>
        <SleepScreen />
      </ToastProvider>,
    );
    await fireEvent.press(button('맞추기'));
    await waitFor(() => expect(screen.getByText('오전 7:55에 깨워 드려요')).toBeTruthy());
    expect(screen.queryByTestId('toast', { includeHiddenElements: true })).toBeNull();
    expect(announce).toHaveBeenCalledWith('오전 7:55에 깨워드릴게요');
  });

  it('알람이 맞춰지면 잠 소리에 기상 시각을 넘겨 그 1분 전까지 끝나게 한다', async () => {
    set.mockResolvedValue({ ok: true, method: 'localNotification', fellBack: false, externalIds: ['N1'] });
    await render(<SleepScreen />);
    expect(sound).toHaveBeenLastCalledWith(expect.objectContaining({ alarmAt: null }));
    await fireEvent.press(button('맞추기'));
    await waitFor(() => expect(screen.getByText('오전 7:55에 깨워 드려요')).toBeTruthy());
    expect(sound).toHaveBeenLastCalledWith(expect.objectContaining({ alarmAt: at(7, 55, 2).getTime() }));
  });

  it('stale → 다시 맞추기', async () => {
    set.mockResolvedValue({ ok: true, method: 'iosAlarmKit', fellBack: false, externalIds: ['U2'] });
    useAppStore.getState().addAlarmLog({
      id: 'x',
      wakeAt: at(7, 55, 2).toISOString(),
      createdAt: at(21, 0).toISOString(),
      method: 'iosAlarmKit',
    });
    useAppStore.getState().setNightDepart('09:15');
    await render(<SleepScreen />);
    expect(screen.getByText('알람을 다시 맞춰야 해요')).toBeTruthy();
    // 다시 맞추기 전에는 소리 끝을 당기지 않는다 (맞춰 둔 알람만 본다)
    expect(sound).toHaveBeenLastCalledWith(expect.objectContaining({ alarmAt: null }));
    await fireEvent.press(button('다시 맞추기'));
    expect(set).toHaveBeenCalled();
    await waitFor(() => expect(screen.getByText('오전 8:10에 깨워 드려요')).toBeTruthy());
  });
});

describe('잠 소리', () => {
  it('칩은 끄기 · 빗소리 · 파도 · 풀벌레 · 잔잔한 소음, 처음엔 빗소리 30분', async () => {
    await render(<SleepScreen />);
    for (const name of ['끄기', '빗소리', '파도', '풀벌레', '잔잔한 소음', '15분', '30분', '60분']) {
      expect(button(name)).toBeTruthy();
    }
    expect(screen.getByRole('button', { name: '빗소리', selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: '30분', selected: true })).toBeTruthy();
    expect(sound).toHaveBeenLastCalledWith({ choice: 'rain', timerMin: 30, alarmAt: null });
  });

  it('파도 칩을 누르면 settings.sleepSound가 waves', async () => {
    await render(<SleepScreen />);
    await fireEvent.press(button('파도'));
    expect(useAppStore.getState().settings.sleepSound).toBe('waves');
    expect(screen.getByRole('button', { name: '파도', selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: '빗소리', selected: false })).toBeTruthy();
    expect(sound).toHaveBeenLastCalledWith({ choice: 'waves', timerMin: 30, alarmAt: null });
  });

  it('60분 칩 → sleepTimerMin 60', async () => {
    await render(<SleepScreen />);
    await fireEvent.press(button('60분'));
    expect(useAppStore.getState().settings.sleepTimerMin).toBe(60);
    expect(screen.getByRole('button', { name: '60분', selected: true })).toBeTruthy();
    expect(sound).toHaveBeenLastCalledWith({ choice: 'rain', timerMin: 60, alarmAt: null });
  });

  it('멈춘 소리의 칩을 다시 누르면 새로 시작, 재생 중이면 그대로', async () => {
    mockPlaying = false;
    const { rerender } = await render(<SleepScreen />);
    await fireEvent.press(button('빗소리'));
    expect(mockRestart).toHaveBeenCalledTimes(1);
    expect(useAppStore.getState().settings.sleepSound).toBe('rain');

    mockPlaying = true;
    await rerender(<SleepScreen />);
    await fireEvent.press(button('빗소리'));
    expect(mockRestart).toHaveBeenCalledTimes(1);
  });
});

describe('닫기', () => {
  it('그만하기 → router.back', async () => {
    await render(<SleepScreen />);
    await fireEvent.press(button('그만하기'));
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it('Android 뒤로 가기 → router.back', async () => {
    await render(<SleepScreen />);
    let handled: ReturnType<BackListener> = false;
    await act(async () => {
      handled = backListeners[backListeners.length - 1]({} as Parameters<BackListener>[0]);
    });
    expect(handled).toBe(true);
    expect(router.back).toHaveBeenCalledTimes(1);
  });
});

describe('쉬는 날', () => {
  it('기상 시각·알람 줄이 없고, 맞춰 둔 알람 기록이 있어도 소리 상한이 없다', async () => {
    jest.setSystemTime(at(22, 0, 5)); // 토 밤 → 일요일은 쉬는 날
    useAppStore.getState().setWeekday(0, null);
    useAppStore.getState().addAlarmLog({
      id: 'x',
      wakeAt: at(7, 55, 6).toISOString(),
      createdAt: at(21, 0, 5).toISOString(),
      method: 'iosAlarmKit',
    });
    await render(<SleepScreen />);
    expect(screen.queryByTestId('sleep-alarm')).toBeNull();
    expect(screen.queryByText(/깨워 드려요|알람이 아직 없어요|알람을 다시 맞춰야 해요/)).toBeNull();
    expect(screen.getByText('잠들기 모드')).toBeTruthy();
    expect(sound).toHaveBeenLastCalledWith(expect.objectContaining({ alarmAt: null }));
  });
});

describe('열림 기록', () => {
  it('화면을 열면 지금 시각이 sleepModeOpens 맨 앞에 한 번 기록된다', async () => {
    const { rerender } = await render(
      <ToastProvider>
        <SleepScreen />
      </ToastProvider>,
    );
    expect(useAppStore.getState().sleepModeOpens).toEqual([at(22, 0).toISOString()]);
    await advance(5000);
    await rerender(
      <ToastProvider>
        <SleepScreen />
      </ToastProvider>,
    );
    expect(useAppStore.getState().sleepModeOpens).toHaveLength(1);
  });
});
