/**
 * 수면 기록 · 잠들기 모드 열림 — 순수 함수 (state → 새 state).
 * 현재 시각(now)은 호출하는 쪽에서 넣어 테스트에서 고정할 수 있게 한다.
 */
import { SLEEP_OPEN_KEEP, upsertLog } from '@/lib/sleepLog';

import type { PersistedState, SleepLogSource } from './types';

export function recordSleepModeOpen(state: PersistedState, now: Date): PersistedState {
  return { ...state, sleepModeOpens: [now.toISOString(), ...state.sleepModeOpens].slice(0, SLEEP_OPEN_KEEP) };
}

export function saveSleepLog(
  state: PersistedState,
  date: string,
  sleptAt: Date,
  wokeAt: Date,
  source: SleepLogSource,
  now: Date,
): PersistedState {
  const entry = { date, sleptAt: sleptAt.toISOString(), wokeAt: wokeAt.toISOString(), source };
  return { ...state, sleepLogs: upsertLog(state.sleepLogs, entry, now) };
}

export function skipSleepLog(state: PersistedState, date: string, now: Date): PersistedState {
  return { ...state, sleepLogs: upsertLog(state.sleepLogs, { date, skipped: true }, now) };
}

export function deleteSleepLog(state: PersistedState, date: string): PersistedState {
  return { ...state, sleepLogs: state.sleepLogs.filter((l) => l.date !== date) };
}
