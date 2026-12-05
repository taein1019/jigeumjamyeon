/**
 * 저장 데이터 버전 올리기 — 순수 함수.
 * v1 → v2: 취침 알림을 "켜기/끄기"와 "알림 시점"으로 나눔, 목표 수면 범위 6~9시간.
 * v2 → v3: 잠들기 모드 소리·타이머 설정 추가.
 */
import { TARGET_SLEEP_MAX, TARGET_SLEEP_MIN } from './defaults';
import type { PersistedState } from './types';

export const STORE_VERSION = 3;

const clampTarget = (m: number) => Math.min(TARGET_SLEEP_MAX, Math.max(TARGET_SLEEP_MIN, m));

export function migrateState(persisted: any, fromVersion: number): PersistedState {
  let s = persisted;
  if (fromVersion < 2) {
    const oldMin: 0 | 10 | 30 | null = s.settings?.bedtimeReminderMin ?? null;
    s = {
      ...s,
      schemaVersion: 2,
      settings: {
        ...s.settings,
        bedtimeReminderOn: oldMin !== null,
        bedtimeReminderMin: oldMin ?? 10,
        targetSleepMin: clampTarget(s.settings?.targetSleepMin ?? 450),
      },
      lastInput: { ...s.lastInput, targetSleepMin: clampTarget(s.lastInput?.targetSleepMin ?? 450) },
    };
  }
  if (fromVersion < 3) {
    s = {
      ...s,
      schemaVersion: 3,
      settings: {
        ...s.settings,
        sleepSound: s.settings?.sleepSound ?? 'rain',
        sleepTimerMin: s.settings?.sleepTimerMin ?? 30,
      },
    };
  }
  return s as PersistedState;
}
