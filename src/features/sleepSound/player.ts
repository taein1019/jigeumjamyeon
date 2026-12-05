/**
 * 잠 소리 재생 — expo-audio를 얇게 감싼다.
 * 앱이 뒤로 가거나 화면이 잠겨도 계속 재생되고(app.json의 enableBackgroundPlayback),
 * 잠금 화면·알림에 재생 컨트롤이 뜬다. Android는 잠금 화면 컨트롤이 켜져 있어야 뒤에서 오래 재생된다.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioStatus } from 'expo-audio';

import type { SleepSoundId } from '@/store/types';

import { SLEEP_SOUNDS, sleepSoundLabel } from './catalog';

export interface SleepSoundHandle {
  setVolume(v: number): void;
  /** pause + 잠금 화면 컨트롤 정리 + 플레이어 해제. 두 번 불러도 안전하다. */
  stop(): void;
  /**
   * 재생 상태 보고를 구독한다. 돌려준 함수로 구독 해제.
   *  onStatus      : 보고가 올 때마다. 재생 중엔 네이티브가 주기적으로 보낸다(Android 코루틴 약 0.5초, iOS 주기 관찰자).
   *                  Android는 화면이 잠기면 JS 타이머가 멈추므로 타이머·페이드는 이 보고로도 돌린다.
   *  onInterrupted : 우리가 멈추지 않았는데 재생이 멈추거나(잠금 화면·알림의 일시정지 등) 재생 오류가 나면.
   */
  watch(handlers: { onStatus(): void; onInterrupted(): void }): () => void;
}

/** 무음 모드에서도, 뒤에서도 재생하고 다른 앱 소리는 멈춘다(잠금 화면 컨트롤에 필요). 재생 직전에 부른다. */
export function configureSleepAudio(): Promise<void> {
  return setAudioModeAsync({
    playsInSilentMode: true,
    shouldPlayInBackground: true,
    interruptionMode: 'doNotMix',
  });
}

export function startSleepSound(id: SleepSoundId): SleepSoundHandle {
  const source = SLEEP_SOUNDS.find((s) => s.id === id)?.source ?? null;
  const player = createAudioPlayer(source);
  try {
    player.loop = true;
    player.volume = 1;
    player.setActiveForLockScreen(true, { title: '지금 자면', artist: sleepSoundLabel(id) });
    player.play();
  } catch (e) {
    // 반쯤 시작된 플레이어·잠금 화면 컨트롤을 남기지 않고, 실패는 부른 쪽에 넘긴다
    try {
      player.clearLockScreenControls();
    } finally {
      player.remove();
    }
    throw e;
  }

  let stopped = false;
  // 한 번이라도 실제로 재생된 뒤에만 '멈춤'을 외부 일시정지로 본다 (시작 직후 상태 보고와 헷갈리지 않게)
  let hasPlayed = false;

  return {
    setVolume(v) {
      if (stopped) return;
      player.volume = v;
    },
    stop() {
      if (stopped) return;
      // 먼저 표시해 둬야 pause가 일으키는 상태 보고를 외부 일시정지로 오해하지 않는다
      stopped = true;
      player.pause();
      player.clearLockScreenControls();
      player.remove();
    },
    watch({ onStatus, onInterrupted }) {
      /*
       * playbackStatusUpdate는 불러오는 중·버퍼링 중에도 playing: false로 온다.
       * 그래서 외부 일시정지는 다음을 모두 만족할 때만으로 본다:
       * play()를 불렀고(시작 시 바로 부름) 실제로 재생된 적이 있으며, 로드가 끝났고(isLoaded),
       * 버퍼링 중이 아니고, playing이 false이며, 우리가 stop()으로 멈춘 게 아닐 때.
       * 재생 오류(error)는 재생 전이라도 바로 끝낸다.
       */
      const sub = player.addListener('playbackStatusUpdate', (status: AudioStatus) => {
        if (stopped) return;
        if (status.error) {
          onInterrupted();
          return;
        }
        if (status.playing) hasPlayed = true;
        else if (hasPlayed && status.isLoaded && !status.isBuffering) {
          onInterrupted();
          return;
        }
        onStatus();
      });
      return () => sub.remove();
    },
  };
}
