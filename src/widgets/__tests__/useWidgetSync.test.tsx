import { act, renderHook } from '@testing-library/react-native';
import { AppState, Platform } from 'react-native';

import { useAppStore } from '@/store/useAppStore';

import { pushSnapshot, pushTimeline, reportWidgetError } from '..';
import { ensureWidgetDinoImages } from '../dinoImages';
import { resetWidgetDinoState, useWidgetSync } from '../useWidgetSync';

jest.mock('..', () => ({ pushTimeline: jest.fn(), pushSnapshot: jest.fn(), reportWidgetError: jest.fn() }));
jest.mock('../dinoImages', () => ({ ensureWidgetDinoImages: jest.fn(async () => '') }));
let mockHydrated = true;
jest.mock('@/store/useAppStore', () => ({
  ...jest.requireActual('@/store/useAppStore'),
  useStoreHydrated: () => mockHydrated,
}));

const timeline = pushTimeline as jest.Mock;
const snapshot = pushSnapshot as jest.Mock;
const reported = reportWidgetError as jest.Mock;
const ensure = ensureWidgetDinoImages as jest.Mock;
const initial = useAppStore.getState();
const originalOS = Platform.OS;

let appStateHandler: ((s: string) => void) | null = null;
const removeListener = jest.fn();

function setOS(os: string) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}
async function patchSettings(patch: object) {
  await act(async () => {
    useAppStore.setState((s) => ({ settings: { ...s.settings, ...patch } }));
  });
}

beforeEach(() => {
  jest.useFakeTimers({ now: new Date(2026, 11, 2, 22, 0), doNotFake: ['nextTick', 'setImmediate'] });
  jest.clearAllMocks();
  ensure.mockImplementation(async () => '');
  resetWidgetDinoState();
  useAppStore.setState(initial, true);
  useAppStore.getState().completeOnboarding();
  mockHydrated = true;
  appStateHandler = null;
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, h: (s: string) => void) => {
    appStateHandler = h;
    return { remove: removeListener };
  }) as never);
});
afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
  setOS(originalOS);
});

describe.each([
  ['ios', timeline, snapshot],
  ['android', snapshot, timeline],
] as const)('%s', (os, pushed, other) => {
  beforeEach(() => setOS(os));

  it('저장값을 불러오기 전에는 부르지 않고, 불러온 뒤 한 번 부른다', async () => {
    mockHydrated = false;
    const { rerender } = await renderHook(() => useWidgetSync());
    expect(pushed).not.toHaveBeenCalled();
    mockHydrated = true;
    await rerender({});
    expect(pushed).toHaveBeenCalledTimes(1);
    expect(other).not.toHaveBeenCalled();
  });

  it('앱이 active로 돌아오면 다시 부른다 (background는 무시)', async () => {
    await renderHook(() => useWidgetSync());
    expect(pushed).toHaveBeenCalledTimes(1);
    await act(async () => appStateHandler?.('background'));
    expect(pushed).toHaveBeenCalledTimes(1);
    await act(async () => appStateHandler?.('active'));
    expect(pushed).toHaveBeenCalledTimes(2);
  });

  it('계산에 쓰는 값이 바뀌면 1초 디바운스 뒤 한 번 부른다', async () => {
    await renderHook(() => useWidgetSync());
    pushed.mockClear();
    await patchSettings({ use24h: !useAppStore.getState().settings.use24h });
    await patchSettings({ fallAsleepMin: 25 });
    await act(async () => {
      jest.advanceTimersByTime(900);
    });
    expect(pushed).not.toHaveBeenCalled();
    await act(async () => {
      jest.advanceTimersByTime(200);
    });
    expect(pushed).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['presets', () => useAppStore.setState((s) => ({ presets: [...s.presets] }))],
    ['weekSchedule', () => useAppStore.setState((s) => ({ settings: { ...s.settings, weekSchedule: { ...s.settings.weekSchedule } } }))],
    ['nightOverride', () => useAppStore.setState((s) => ({ lastInput: { ...s.lastInput, nightOverride: { date: '2026-12-03', kind: 'rest' } as never } }))],
    ['targetSleepMin', () => useAppStore.setState((s) => ({ lastInput: { ...s.lastInput, targetSleepMin: s.lastInput.targetSleepMin + 30 } }))],
    ['fallAsleepMin', () => useAppStore.setState((s) => ({ settings: { ...s.settings, fallAsleepMin: s.settings.fallAsleepMin + 5 } }))],
    ['use24h', () => useAppStore.setState((s) => ({ settings: { ...s.settings, use24h: !s.settings.use24h } }))],
    ['cycleMode', () => useAppStore.setState((s) => ({ settings: { ...s.settings, cycleMode: !s.settings.cycleMode } }))],
    ['onboardingDone', () => useAppStore.setState((s) => ({ settings: { ...s.settings, onboardingDone: !s.settings.onboardingDone } }))],
    // 그날 아침 기록이 생기면 위젯도 다음 밤으로 넘어간다
    ['sleepLogs', () => useAppStore.setState((s) => ({ sleepLogs: [...s.sleepLogs] }))],
  ])('%s가 바뀌면 부른다', async (_name, change) => {
    await renderHook(() => useWidgetSync());
    pushed.mockClear();
    await act(async () => {
      change();
      jest.advanceTimersByTime(1100);
    });
    expect(pushed).toHaveBeenCalledTimes(1);
  });

  it('계산이 오류를 던져도 앱으로 번지지 않고 보내지 않는다 (불러올 때·active·값 바뀜)', async () => {
    // 잠들기까지 걸리는 시간이 음수면 computeSleep이 던진다 (수요일 22:00 → 목요일 출근 밤)
    useAppStore.setState((s) => ({ settings: { ...s.settings, fallAsleepMin: -1 } }));
    await renderHook(() => useWidgetSync());
    expect(pushed).not.toHaveBeenCalled();
    expect(reported).toHaveBeenCalled();
    await act(async () => appStateHandler?.('active'));
    await act(async () => {
      useAppStore.setState((s) => ({ settings: { ...s.settings, use24h: !s.settings.use24h } }));
      jest.advanceTimersByTime(1100);
    });
    expect(pushed).not.toHaveBeenCalled();
    expect(other).not.toHaveBeenCalled();
    expect(reported).toHaveBeenCalledTimes(3);
  });

  it('관계없는 값(sleepModeOpens·alarmLogs)이 바뀌면 부르지 않는다', async () => {
    await renderHook(() => useWidgetSync());
    pushed.mockClear();
    await act(async () => {
      useAppStore.setState((s) => ({ sleepModeOpens: [...s.sleepModeOpens] }));
      useAppStore.setState((s) => ({ alarmLogs: [...s.alarmLogs] }));
      jest.advanceTimersByTime(2000);
    });
    expect(pushed).not.toHaveBeenCalled();
  });

  it('언마운트하면 타이머와 리스너를 정리한다', async () => {
    const { unmount } = await renderHook(() => useWidgetSync());
    pushed.mockClear();
    await patchSettings({ fallAsleepMin: 31 });
    await unmount();
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(pushed).not.toHaveBeenCalled();
    expect(removeListener).toHaveBeenCalled();
    await patchSettings({ fallAsleepMin: 32 });
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });
    expect(pushed).not.toHaveBeenCalled();
  });
});

describe.each([
  ['ios', timeline],
  ['android', snapshot],
] as const)('%s 위젯 그림', (os, pushed) => {
  beforeEach(() => setOS(os));

  it('복사가 끝나기 전엔 dinoImage가 비고, 끝나면 그림 경로로 한 번 더 보낸다', async () => {
    let finish: (dir: string) => void = () => {};
    ensure.mockImplementation(() => new Promise<string>((r) => (finish = r)));
    await renderHook(() => useWidgetSync());
    expect(pushed).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(pushed.mock.calls[0])).not.toContain('widget-dino-v1');
    await act(async () => finish('file:///w/'));
    expect(pushed).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(pushed.mock.calls[1])).toContain('file:///w/widget-dino-v1-');
  });

  it('복사에 실패해 빈 문자열이면 추가로 보내지 않는다', async () => {
    await renderHook(() => useWidgetSync());
    expect(pushed).toHaveBeenCalledTimes(1);
  });
});

it('web에서는 아무것도 부르지 않는다', async () => {
  setOS('web');
  await renderHook(() => useWidgetSync());
  await patchSettings({ fallAsleepMin: 33 });
  await act(async () => {
    jest.advanceTimersByTime(2000);
    appStateHandler?.('active');
  });
  expect(timeline).not.toHaveBeenCalled();
  expect(snapshot).not.toHaveBeenCalled();
});
