/**
 * 저장 데이터 버전 올리기 — 순수 함수.
 * v1 → v2: 취침 알림을 "켜기/끄기"와 "알림 시점"으로 나눔, 목표 수면 범위 6~9시간.
 * v2 → v3: 잠들기 모드 소리·타이머 설정 추가.
 * v3 → v4: 요일표(weekSchedule)와 그 밤 예외(nightOverride). 날짜 없는 메인 출발·기상 시각은 없앤다.
 * v4 → v5: 수면 기록(sleepLogs)과 잠들기 모드 열림 시각(sleepModeOpens).
 * v5 → v6: 공룡 누른 횟수(dinoTaps).
 */
import { addDays } from 'date-fns';

import { toDateKey } from '@/lib/night';
import { resolveDepartAt, resolveWakeAt } from '@/lib/sleepCalc';

import { TARGET_SLEEP_MAX, TARGET_SLEEP_MIN } from './defaults';
import type { NightOverride, PersistedState, Preset } from './types';

export const STORE_VERSION = 6;

const clampTarget = (m: number) => Math.min(TARGET_SLEEP_MAX, Math.max(TARGET_SLEEP_MIN, m));

export function migrateState(persisted: any, fromVersion: number, now: Date = new Date()): PersistedState {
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
  if (fromVersion < 4) s = toV4(s, now);
  if (fromVersion < 5) s = { ...s, schemaVersion: 5, sleepLogs: [], sleepModeOpens: [] };
  if (fromVersion < 6) s = { ...s, schemaVersion: 6, dinoTaps: 0 };
  return s as PersistedState;
}

/**
 * 지금은 7일 모두 그때 쓰던 루틴 → 계산이 업데이트 전과 같다.
 * - 메인 출발 시간이 루틴 기본값과 다르면 그 루틴의 기본값으로 옮긴다 (메인 시간 = 사실상 매일 나가는 시간).
 * - 직접 정한 기상 시각은 그때(now)의 다음 아침 출발 기준으로 쓸 수 있을 때만 그 밤 예외로 옮긴다.
 *   (오늘 아침 기상이 이미 지났으면 그다음 출발 기준으로 한 번 더 본다.)
 */
function toV4(s: any, now: Date): any {
  const { departTime, wakeTime, ...lastInput } = s.lastInput ?? {};
  const presets: Preset[] = s.presets;
  const active = presets.find((p) => p.id === s.settings?.activePresetId) ?? presets[0];
  const depart: string = departTime ?? active.defaultDepartTime;

  let nightOverride: NightOverride | undefined;
  if (wakeTime) {
    const { departAt } = resolveDepartAt(now, depart);
    // 오늘 아침 기상 시각이 이미 지났으면 v3에서도 다음 밤에는 같은 시각이 다시 쓰였다 → 다음 출발로 한 번 더 시도
    // (출발보다 늦은 시각은 어느 날이든 전날로 밀려 계속 지난 시각이라 버린다)
    const first = resolveWakeAt(now, departAt, wakeTime);
    const retry = 'problem' in first && first.problem === 'past' && wakeTime <= depart;
    const target = retry ? addDays(departAt, 1) : departAt;
    if ('wakeAt' in resolveWakeAt(now, target, wakeTime)) {
      nightOverride = { date: toDateKey(target), kind: 'work', presetId: active.id, wakeTime };
    }
  }

  return {
    ...s,
    schemaVersion: 4,
    presets:
      depart === active.defaultDepartTime
        ? presets
        : presets.map((p) => (p.id === active.id ? { ...p, defaultDepartTime: depart } : p)),
    settings: { ...s.settings, weekSchedule: Array<string | null>(7).fill(active.id) },
    lastInput: nightOverride ? { ...lastInput, nightOverride } : lastInput,
  };
}
