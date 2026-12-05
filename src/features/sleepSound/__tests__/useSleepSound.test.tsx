import { act, renderHook } from '@testing-library/react-native';
import * as expoAudio from 'expo-audio';
import { AppState, type AppStateStatus } from 'react-native';

import type { SleepSoundChoice, SleepTimerMin } from '@/store/types';

import { SLEEP_SOUNDS } from '../catalog';
import { useSleepSound } from '../useSleepSound';

// jest.config.js가 expo-audio를 jest/expo-audio.js 목으로 바꿔 둔다
interface MockPlayer {
  source: unknown;
  volume: number;
  loop: boolean;
  play: jest.Mock;
  pause: jest.Mock;
  remove: jest.Mock;
  setActiveForLockScreen: jest.Mock;
  clearLockScreenControls: jest.Mock;
  __emit: (event: string, payload: unknown) => void;
}
const audio = expoAudio as unknown as {
  setAudioModeAsync: jest.Mock;
  createAudioPlayer: jest.Mock;
  players: MockPlayer[];
  lastPlayer: () => MockPlayer;
  resetPlayers: () => void;
};

const MIN = 60_000;
type Props = { choice: SleepSoundChoice; timerMin: SleepTimerMin; alarmAt?: number | null };

let appStateListeners: ((s: AppStateStatus) => void)[] = [];

beforeEach(() => {
  jest.useFakeTimers();
  audio.resetPlayers();
  audio.createAudioPlayer.mockClear();
  audio.setAudioModeAsync.mockClear();
  appStateListeners = [];
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, listener) => {
    appStateListeners.push(listener);
    return { remove: () => (appStateListeners = appStateListeners.filter((l) => l !== listener)) };
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

// 소리 설정(setAudioModeAsync)을 기다린 뒤 재생을 시작하므로 약속을 흘려보낸다
const flush = () => act(async () => {});

async function setup(initialProps: Props) {
  const hook = await renderHook((p: Props) => useSleepSound(p), { initialProps });
  await flush();
  return hook;
}

describe('useSleepSound', () => {
  it('rain/30분: 시작하면 재생, 29분 30초엔 음량 0.5 근처, 30분엔 멈춘다', async () => {
    const { result } = await setup({ choice: 'rain', timerMin: 30 });
    const player = audio.lastPlayer();

    expect(audio.setAudioModeAsync).toHaveBeenCalledWith({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
    });
    expect(audio.createAudioPlayer).toHaveBeenCalledWith(SLEEP_SOUNDS[0].source);
    expect(player.loop).toBe(true);
    expect(player.setActiveForLockScreen).toHaveBeenCalledWith(true, {
      title: '지금 자면',
      artist: '빗소리',
    });
    expect(player.play).toHaveBeenCalled();
    expect(result.current.playing).toBe(true);

    await act(async () => {
      jest.advanceTimersByTime(29 * MIN + 30_000);
    });
    expect(player.volume).toBeCloseTo(0.5, 1);
    expect(player.remove).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(30_000);
    });
    expect(player.pause).toHaveBeenCalled();
    expect(player.remove).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(false);
  });

  it('off면 재생하지 않는다', async () => {
    const { result } = await setup({ choice: 'off', timerMin: 30 });
    expect(audio.createAudioPlayer).not.toHaveBeenCalled();
    expect(result.current.playing).toBe(false);
  });

  it('잠금 화면 일시정지 → playing false, remove 호출', async () => {
    const { result } = await setup({ choice: 'waves', timerMin: 15 });
    const player = audio.lastPlayer();
    const status = { isLoaded: true, isBuffering: false };

    // 불러오는 중(playing false지만 아직 로드 전)은 외부 일시정지가 아니다
    await act(async () => {
      player.__emit('playbackStatusUpdate', { isLoaded: false, isBuffering: true, playing: false });
      player.__emit('playbackStatusUpdate', { ...status, playing: true });
    });
    expect(result.current.playing).toBe(true);
    expect(player.remove).not.toHaveBeenCalled();

    await act(async () => {
      player.__emit('playbackStatusUpdate', { ...status, playing: false });
    });
    expect(result.current.playing).toBe(false);
    expect(player.clearLockScreenControls).toHaveBeenCalled();
    expect(player.remove).toHaveBeenCalledTimes(1);
  });

  it('unmount하면 stop', async () => {
    const { unmount } = await setup({ choice: 'crickets', timerMin: 60 });
    const player = audio.lastPlayer();
    await unmount();
    expect(player.pause).toHaveBeenCalled();
    expect(player.clearLockScreenControls).toHaveBeenCalled();
    expect(player.remove).toHaveBeenCalledTimes(1);
  });

  it('백그라운드에서 타이머가 안 돌아도, active로 돌아왔을 때 끝 시각이 지났으면 바로 멈춘다', async () => {
    const { result } = await setup({ choice: 'brown', timerMin: 30 });
    const player = audio.lastPlayer();

    // 타이머는 돌리지 않고 시계만 31분 앞으로
    jest.setSystemTime(Date.now() + 31 * MIN);
    await act(async () => {
      appStateListeners.forEach((l) => l('active'));
    });
    expect(player.remove).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(false);
  });

  it('소리를 바꾸면 이전 플레이어 remove 후 새 플레이어', async () => {
    const { result, rerender } = await setup({ choice: 'rain', timerMin: 30 });
    const first = audio.lastPlayer();

    await rerender({ choice: 'waves', timerMin: 30 });
    await flush();
    const second = audio.lastPlayer();

    expect(first.remove).toHaveBeenCalledTimes(1);
    expect(second).not.toBe(first);
    expect(second.source).toBe(SLEEP_SOUNDS[1].source);
    expect(second.remove).not.toHaveBeenCalled();
    expect(result.current.playing).toBe(true);
  });

  it('멈춘 뒤 restart하면 같은 소리로 새로 시작하고 타이머도 새로', async () => {
    const { result } = await setup({ choice: 'rain', timerMin: 15 });
    const first = audio.lastPlayer();

    await act(async () => {
      result.current.stop();
    });
    expect(first.remove).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(false);

    await act(async () => {
      jest.advanceTimersByTime(14 * MIN);
      result.current.restart();
    });
    await flush();
    const second = audio.lastPlayer();
    expect(second).not.toBe(first);
    expect(second.source).toBe(SLEEP_SOUNDS[0].source);
    expect(result.current.playing).toBe(true);

    // 새 타이머 기준 14분이 지나도 아직 끝나지 않는다
    await act(async () => {
      jest.advanceTimersByTime(14 * MIN);
    });
    expect(second.remove).not.toHaveBeenCalled();
    expect(second.volume).toBe(1);
  });
});

describe('useSleepSound — 잠금 화면 (JS 타이머가 멈춘 Android)', () => {
  const playingStatus = { isLoaded: true, isBuffering: false, playing: true };

  it('타이머가 안 돌아도 재생 상태 보고만으로 끝 시각이 지났으면 멈춘다', async () => {
    const { result } = await setup({ choice: 'rain', timerMin: 30 });
    const player = audio.lastPlayer();

    // 타이머는 돌리지 않고 시계만 31분 앞으로, 상태 보고만 온다
    jest.setSystemTime(Date.now() + 31 * MIN);
    await act(async () => {
      player.__emit('playbackStatusUpdate', playingStatus);
    });
    expect(player.remove).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(false);
  });

  it('페이드 중 상태 보고가 오면 벽시계 기준으로 소리 크기를 맞춘다', async () => {
    await setup({ choice: 'rain', timerMin: 30 });
    const player = audio.lastPlayer();

    jest.setSystemTime(Date.now() + 29 * MIN + 30_000);
    await act(async () => {
      player.__emit('playbackStatusUpdate', playingStatus);
    });
    expect(player.volume).toBeCloseTo(0.5, 2);

    jest.setSystemTime(Date.now() + 15_000);
    await act(async () => {
      player.__emit('playbackStatusUpdate', playingStatus);
    });
    expect(player.volume).toBeCloseTo(0.25, 2);
    expect(player.remove).not.toHaveBeenCalled();
  });
});

describe('useSleepSound — 알람 1분 전까지', () => {
  it('알람이 타이머보다 가까우면 알람 1분 전에 끝난다', async () => {
    // 60분 타이머지만 알람이 40분 뒤 → 39분에 끝, 38분 30초엔 0.5
    const { result } = await setup({ choice: 'rain', timerMin: 60, alarmAt: Date.now() + 40 * MIN });
    const player = audio.lastPlayer();

    await act(async () => {
      jest.advanceTimersByTime(38 * MIN + 30_000);
    });
    expect(player.volume).toBeCloseTo(0.5, 1);
    expect(player.remove).not.toHaveBeenCalled();

    await act(async () => {
      jest.advanceTimersByTime(30_000);
    });
    expect(player.remove).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(false);
  });

  it('알람이 없으면 타이머대로 (39분엔 아직 재생)', async () => {
    const { result } = await setup({ choice: 'rain', timerMin: 60, alarmAt: null });
    const player = audio.lastPlayer();
    await act(async () => {
      jest.advanceTimersByTime(39 * MIN);
    });
    expect(player.remove).not.toHaveBeenCalled();
    expect(player.volume).toBe(1);
    expect(result.current.playing).toBe(true);
  });

  it('알람 1분 전이 60초 안이면 시작부터 줄인 크기로 튼다', async () => {
    await setup({ choice: 'waves', timerMin: 30, alarmAt: Date.now() + 90_000 });
    const player = audio.lastPlayer();
    expect(player.volume).toBeCloseTo(0.5, 2);
  });

  it('알람 1분 전이 이미 지났으면 틀지 않는다', async () => {
    const { result } = await setup({ choice: 'waves', timerMin: 30, alarmAt: Date.now() + 30_000 });
    expect(audio.createAudioPlayer).not.toHaveBeenCalled();
    expect(result.current.playing).toBe(false);
  });

  it('재생 중에 알람을 맞추면 다시 시작하지 않고 새 끝 시각을 따른다', async () => {
    const { result, rerender } = await setup({ choice: 'rain', timerMin: 60, alarmAt: null });
    const player = audio.lastPlayer();

    await rerender({ choice: 'rain', timerMin: 60, alarmAt: Date.now() + 10 * MIN });
    await flush();
    expect(audio.createAudioPlayer).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(9 * MIN);
    });
    expect(player.remove).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(false);
  });
});

describe('useSleepSound — 실패', () => {
  it('createAudioPlayer가 던지면 재생하지 않은 채로 끝낸다', async () => {
    audio.createAudioPlayer.mockImplementationOnce(() => {
      throw new Error('no player');
    });
    const onUnhandled = jest.fn();
    process.on('unhandledRejection', onUnhandled);
    try {
      const { result } = await setup({ choice: 'rain', timerMin: 30 });
      await new Promise((r) => jest.requireActual<typeof import('timers')>('timers').setImmediate(r));
      expect(result.current.playing).toBe(false);
      expect(onUnhandled).not.toHaveBeenCalled();
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('play가 던지면 만든 플레이어와 잠금 화면 컨트롤을 정리한다', async () => {
    const real = audio.createAudioPlayer.getMockImplementation() as (s: unknown) => MockPlayer;
    audio.createAudioPlayer.mockImplementationOnce((s: unknown) => {
      const p = real(s);
      p.play.mockImplementation(() => {
        throw new Error('cannot play');
      });
      return p;
    });
    const { result } = await setup({ choice: 'rain', timerMin: 30 });
    const player = audio.lastPlayer();
    expect(player.remove).toHaveBeenCalledTimes(1);
    expect(player.clearLockScreenControls).toHaveBeenCalled();
    expect(result.current.playing).toBe(false);
  });

  it('상태 보고에 error가 있으면 끝낸다', async () => {
    const { result } = await setup({ choice: 'rain', timerMin: 30 });
    const player = audio.lastPlayer();
    await act(async () => {
      player.__emit('playbackStatusUpdate', { isLoaded: true, isBuffering: false, playing: false, error: 'decode' });
    });
    expect(player.remove).toHaveBeenCalledTimes(1);
    expect(result.current.playing).toBe(false);
  });
});
