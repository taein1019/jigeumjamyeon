import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';

import { androidSnapshot, buildWidgetTimeline } from '@/lib/widgetTimeline';
import { useAppStore, useStoreHydrated } from '@/store/useAppStore';

import { pushSnapshot, pushTimeline, reportWidgetError } from '.';
import { ensureWidgetDinoImages } from './dinoImages';

/** 설정을 연달아 만지는 동안 매번 다시 보내지 않도록 잠깐 기다린다 */
const SYNC_DELAY_MS = 1000;

/** 위젯 숫자에 영향을 주는 값들만 — sleepLogs는 그날 아침 기록이 생기면 다음 밤으로 넘어가서 포함 */
function calcInputs(s: ReturnType<typeof useAppStore.getState>) {
  return [
    s.presets,
    s.settings.weekSchedule,
    s.lastInput.nightOverride,
    s.lastInput.targetSleepMin,
    s.settings.fallAsleepMin,
    s.settings.use24h,
    s.settings.cycleMode,
    s.settings.onboardingDone,
    s.sleepLogs,
  ];
}

/** 그림 네 장이 위젯 폴더에 복사된 뒤에만 채운다(복사 전엔 '' = 그림 없음) */
let dinoDir = '';
let dinoStarted = false;

/** 테스트에서 앱을 새로 켠 상태로 되돌린다 */
export function resetWidgetDinoState(): void {
  dinoDir = '';
  dinoStarted = false;
}

/** 계산(computeSleep 등)이 던져도 루트 레이아웃·AppState·타이머 콜백으로 번지지 않게 막는다 */
function pushNow() {
  try {
    const { presets, settings, lastInput, sleepLogs } = useAppStore.getState();
    const state = { presets, settings, lastInput, sleepLogs };
    const now = new Date();
    if (Platform.OS === 'ios') pushTimeline(buildWidgetTimeline(now, state, dinoDir));
    else if (Platform.OS === 'android') pushSnapshot(androidSnapshot(now, state, dinoDir));
  } catch (e) {
    reportWidgetError(e);
  }
}

/**
 * 홈·잠금 화면 위젯을 최신으로 유지한다. 불러온 직후, 앱이 다시 앞으로 올 때,
 * 계산에 쓰는 값이 바뀐 뒤 1초 뒤에 보낸다. 위젯 오류는 앱으로 번지지 않는다.
 */
export function useWidgetSync(): void {
  const hydrated = useStoreHydrated();

  useEffect(() => {
    if (!hydrated) return;
    if (Platform.OS !== 'ios' && Platform.OS !== 'android') return;

    pushNow();
    if (!dinoStarted) {
      dinoStarted = true;
      void ensureWidgetDinoImages().then((dir) => {
        if (!dir) return;
        dinoDir = dir;
        pushNow();
      });
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = useAppStore.subscribe((next, prev) => {
      const a = calcInputs(next);
      const b = calcInputs(prev);
      if (a.every((v, i) => v === b[i])) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        pushNow();
      }, SYNC_DELAY_MS);
    });
    const appState = AppState.addEventListener('change', (status) => {
      if (status === 'active') pushNow();
    });

    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
      appState.remove();
    };
  }, [hydrated]);
}
