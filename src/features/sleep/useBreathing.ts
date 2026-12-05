/**
 * 잠들기 화면의 숨쉬기 1분. 시작 시각(Date.now())과의 차로 단계를 다시 계산하므로
 * 뒤에 다녀와 JS 타이머가 멈췄어도 돌아오면 맞는 단계를 보여 준다.
 * 숨쉬는 동안(앱이 앞에 있을 때)만 화면을 켜 둔다. 끝나거나 화면이 닫히거나 뒤로 가면 바로 놓아준다.
 */
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { breathStep, type BreathStep } from '@/lib/breathing';

const TICK_MS = 250;
const KEEP_AWAKE_TAG = 'sleep-breathing';

export interface Breathing {
  step: BreathStep;
  /** 한 번 더 할 때마다 바뀐다 (공룡 움직임을 처음부터 다시 맞추는 key) */
  runId: number;
  /** 시작 시각을 다시 잡아 6번을 처음부터 */
  again(): void;
}

export function useBreathing(): Breathing {
  const [run, setRun] = useState(() => ({ id: 0, startedAt: Date.now() }));
  const [elapsed, setElapsed] = useState(0);
  const [foreground, setForeground] = useState(true);
  const step = breathStep(elapsed);
  const done = step.phase === 'done';

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setElapsed(Date.now() - run.startedAt), TICK_MS);
    return () => clearInterval(id);
  }, [run, done]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active');
      if (state === 'active') setElapsed(Date.now() - run.startedAt);
    });
    return () => sub.remove();
  }, [run]);

  const keepAwake = !done && foreground;
  useEffect(() => {
    if (!keepAwake) return;
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
    };
  }, [keepAwake]);

  const again = useCallback(() => {
    setRun((r) => ({ id: r.id + 1, startedAt: Date.now() }));
    setElapsed(0);
  }, []);

  return { step, runId: run.id, again };
}
