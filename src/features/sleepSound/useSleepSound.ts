/**
 * 잠들기 화면의 잠 소리. 화면에 붙으면 고른 소리를 틀고, 끝 시각 전 1분 동안 줄이다가 멈춘다.
 * 끝 시각 = 시작 + 타이머. 알람이 맞춰져 있으면 알람 1분 전보다 늦지 않게 당긴다(lib/sleepTimer).
 * 뒤에서는 JS 타이머가 멈출 수 있으므로(Android는 화면이 잠기면 멈춘다) 경과는 늘 Date.now()로 계산하고,
 * 재생 상태 보고(네이티브가 재생 중 주기적으로 보낸다)와 앱이 다시 앞으로 나올 때에도 확인한다.
 * setInterval은 예비로 둔다.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { isSleepOverAt, sleepEndAt, sleepVolumeAt } from '@/lib/sleepTimer';
import type { SleepSoundChoice, SleepTimerMin } from '@/store/types';

import { configureSleepAudio, startSleepSound, type SleepSoundHandle } from './player';

const TICK_MS = 1000;

export interface SleepSoundControls {
  playing: boolean;
  /** 같은 소리로 새로 시작한다(타이머도 새로). 멈춘 뒤 칩을 다시 눌렀을 때. */
  restart(): void;
  stop(): void;
}

export function useSleepSound({
  choice,
  timerMin,
  alarmAt = null,
}: {
  choice: SleepSoundChoice;
  timerMin: SleepTimerMin;
  /** 맞춰 둔 알람의 기상 시각(ms). 있으면 그 1분 전까지 소리를 끝낸다. 바뀌어도 다시 시작하지 않는다. */
  alarmAt?: number | null;
}): SleepSoundControls {
  const [playing, setPlaying] = useState(false);
  // 올리면 effect가 다시 돌아 새로 시작한다
  const [runId, setRunId] = useState(0);
  // 지금 재생 중인 회차를 끝내는 함수 (stop()에서 부른다)
  const endRef = useRef<() => void>(() => {});
  // 재생 중에 알람을 맞춰도 소리를 다시 틀지 않고 다음 확인 때 새 끝 시각을 따른다
  const alarmAtRef = useRef(alarmAt);
  useEffect(() => {
    alarmAtRef.current = alarmAt;
  }, [alarmAt]);

  useEffect(() => {
    if (choice === 'off') return;

    let ended = false;
    let handle: SleepSoundHandle | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let removeAppState: (() => void) | undefined;
    let unwatch: (() => void) | undefined;

    // 소리와 타이머를 모두 정리한다. 두 번 불러도 안전하다.
    const end = () => {
      if (ended) return;
      ended = true;
      clearInterval(timer);
      removeAppState?.();
      unwatch?.();
      handle?.stop();
    };
    const finish = () => {
      end();
      setPlaying(false);
    };
    endRef.current = finish;

    const begin = async () => {
      try {
        await configureSleepAudio();
      } catch {
        // 소리 설정에 실패해도 앞에서는 재생되므로 그대로 시작한다
      }
      if (ended) return;

      const startedAt = Date.now();
      const endAt = () => sleepEndAt(startedAt, timerMin, alarmAtRef.current);
      // 알람 1분 전이 이미 지났으면 틀지 않는다
      if (isSleepOverAt(startedAt, endAt())) {
        finish();
        return;
      }

      const tick = () => {
        if (ended) return;
        const now = Date.now();
        const endMs = endAt();
        if (isSleepOverAt(now, endMs)) finish();
        else handle?.setVolume(sleepVolumeAt(now, endMs));
      };

      try {
        handle = startSleepSound(choice);
        unwatch = handle.watch({ onStatus: tick, onInterrupted: finish });
      } catch {
        // 플레이어를 만들거나 틀다가 실패하면 이번 회차를 끝낸다 (반쯤 만든 플레이어는 player.ts가 정리한다)
        finish();
        return;
      }
      // 끝이 60초 안이면(알람이 가까울 때) 처음부터 줄인 크기로
      tick();
      if (ended) return;
      timer = setInterval(tick, TICK_MS);
      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') tick();
      });
      removeAppState = () => sub.remove();
      setPlaying(true);
    };
    void begin();

    // 소리·타이머가 바뀌거나 화면에서 떨어지면 이번 회차를 끝낸다
    return end;
  }, [choice, timerMin, runId]);

  const stop = useCallback(() => endRef.current(), []);
  const restart = useCallback(() => setRunId((n) => n + 1), []);

  return { playing: choice !== 'off' && playing, restart, stop };
}
