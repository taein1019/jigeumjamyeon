import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { createId } from '@/lib/id';

import * as actions from './actions';
import { createDefaultState } from './defaults';
import { migrateState, STORE_VERSION } from './migrate';
import * as routine from './routineActions';
import * as settings from './settingsActions';
import * as sleepLog from './sleepLogActions';
import type {
  AlarmLog,
  AlarmMethod,
  BedtimeReminderMin,
  HHmm,
  PersistedState,
  PrepItem,
  SleepLogSource,
  SleepSoundChoice,
  SleepTimerMin,
  ThemeMode,
  Weekday,
} from './types';

interface AppActions {
  /** 그 밤(다음 아침)만 나가는 시간을 바꾼다 */
  setNightDepart: (departTime: HHmm) => void;
  /** 그 밤의 기상 시각. null이면 자동 계산으로 되돌린다 */
  setNightWake: (wakeTime: HHmm | null) => void;
  /** 그 밤을 쉬는 날로 ("내일은 쉬어요") */
  setNightRest: () => void;
  /** 쉬는 날 밤을 그 루틴으로 나가는 날로 ("내일은 나가요") */
  setNightWork: (presetId: string) => void;
  /** 그 밤 예외에서 나가는 시간만 지운다 ("루틴 시간으로 돌리기") */
  resetNightDepart: () => void;
  clearNightOverride: () => void;
  setWeekday: (weekday: Weekday, presetId: string | null) => void;
  setTargetSleep: (minutes: number) => void;
  /** 루틴 화면에서 편집할 루틴을 고른다 (계산에는 영향 없음) */
  selectPreset: (presetId: string) => void;

  updatePrepItem: (presetId: string, itemId: string, patch: Partial<Pick<PrepItem, 'name' | 'minutes' | 'enabled'>>) => void;
  /** 새 항목의 ID를 돌려준다 (추가 직후 이름 칸에 초점을 주기 위해) */
  addPrepItem: (presetId: string) => string;
  removePrepItem: (presetId: string, itemId: string) => void;
  reorderPrepItems: (presetId: string, orderedIds: string[]) => void;
  setBuffer: (presetId: string, minutes: number) => void;

  renamePreset: (presetId: string, name: string) => void;
  setPresetDepartTime: (presetId: string, departTime: HHmm) => void;
  /** 새 루틴을 만들고 바로 선택한다. 새 ID를 돌려준다 */
  createPreset: () => string;
  /** 복제본을 만든다(선택은 그대로). 새 ID를 돌려준다 */
  duplicatePreset: (presetId: string) => string;
  deletePreset: (presetId: string) => void;

  setFallAsleep: (minutes: number) => void;
  setDefaultTargetSleep: (minutes: number) => void;
  setCycleMode: (on: boolean) => void;
  setUse24h: (on: boolean) => void;
  setBedtimeReminder: (minutes: BedtimeReminderMin) => void;
  setBedtimeReminderOn: (on: boolean) => void;
  setThemeMode: (mode: ThemeMode) => void;
  setAlarmMethod: (method: AlarmMethod) => void;
  setSleepSound: (choice: SleepSoundChoice) => void;
  setSleepTimer: (minutes: SleepTimerMin) => void;
  completeOnboarding: () => void;
  resetOnboarding: () => void;

  addAlarmLog: (log: AlarmLog) => void;
  cancelAlarmLog: (id: string) => void;

  recordSleepModeOpen: () => void;
  recordDinoTap: () => void;
  /** date는 깬 날짜(로컬 yyyy-MM-dd) */
  saveSleepLog: (date: string, sleptAt: Date, wokeAt: Date, source: SleepLogSource) => void;
  skipSleepLog: (date: string) => void;
  deleteSleepLog: (date: string) => void;
}

export type AppState = PersistedState & AppActions;

const STORAGE_KEY = 'jigeumjamyeon/state';

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...createDefaultState(new Date(), Platform.OS),
      setNightDepart: (departTime) => set((s) => actions.setNightDepart(s, new Date(), departTime)),
      setNightWake: (wakeTime) => set((s) => actions.setNightWake(s, new Date(), wakeTime)),
      setNightRest: () => set((s) => actions.setNightRest(s, new Date())),
      setNightWork: (presetId) => set((s) => actions.setNightWork(s, new Date(), presetId)),
      resetNightDepart: () => set((s) => actions.resetNightDepart(s)),
      clearNightOverride: () => set((s) => actions.clearNightOverride(s)),
      setWeekday: (weekday, presetId) => set((s) => actions.setWeekday(s, weekday, presetId)),
      setTargetSleep: (minutes) => set((s) => actions.setTargetSleep(s, minutes)),
      selectPreset: (presetId) => set((s) => actions.selectPreset(s, presetId)),

      updatePrepItem: (presetId, itemId, patch) => set((s) => routine.updatePrepItem(s, presetId, itemId, patch)),
      addPrepItem: (presetId) => {
        const id = createId();
        set((s) => routine.addPrepItem(s, presetId, id));
        return id;
      },
      removePrepItem: (presetId, itemId) => set((s) => routine.removePrepItem(s, presetId, itemId)),
      reorderPrepItems: (presetId, orderedIds) => set((s) => routine.reorderPrepItems(s, presetId, orderedIds)),
      setBuffer: (presetId, minutes) => set((s) => routine.setBuffer(s, presetId, minutes)),

      renamePreset: (presetId, name) => set((s) => routine.renamePreset(s, presetId, name)),
      setPresetDepartTime: (presetId, departTime) =>
        set((s) => routine.setPresetDepartTime(s, presetId, departTime)),
      createPreset: () => {
        set((s) => routine.createPreset(s, { now: new Date(), newId: createId }));
        const created = get().presets.at(-1)!;
        set((s) => actions.selectPreset(s, created.id));
        return created.id;
      },
      duplicatePreset: (presetId) => {
        set((s) => routine.duplicatePreset(s, presetId, { now: new Date(), newId: createId }));
        return get().presets.at(-1)!.id;
      },
      deletePreset: (presetId) => set((s) => routine.deletePreset(s, presetId)),

      setFallAsleep: (minutes) => set((s) => settings.setFallAsleep(s, minutes)),
      setDefaultTargetSleep: (minutes) => set((s) => settings.setDefaultTargetSleep(s, minutes)),
      setCycleMode: (on) => set((s) => settings.setCycleMode(s, on)),
      setUse24h: (on) => set((s) => settings.setUse24h(s, on)),
      setBedtimeReminder: (minutes) => set((s) => settings.setBedtimeReminder(s, minutes)),
      setBedtimeReminderOn: (on) => set((s) => settings.setBedtimeReminderOn(s, on)),
      setThemeMode: (mode) => set((s) => settings.setThemeMode(s, mode)),
      setAlarmMethod: (method) => set((s) => settings.setAlarmMethod(s, method)),
      setSleepSound: (choice) => set((s) => settings.setSleepSound(s, choice)),
      setSleepTimer: (minutes) => set((s) => settings.setSleepTimer(s, minutes)),
      completeOnboarding: () => set((s) => settings.completeOnboarding(s)),
      resetOnboarding: () => set((s) => settings.resetOnboarding(s)),

      addAlarmLog: (log) => set((s) => actions.addAlarmLog(s, log)),
      cancelAlarmLog: (id) => set((s) => actions.cancelAlarmLog(s, id, new Date())),

      recordDinoTap: () => set((s) => actions.recordDinoTap(s)),
      recordSleepModeOpen: () => set((s) => sleepLog.recordSleepModeOpen(s, new Date())),
      saveSleepLog: (date, sleptAt, wokeAt, source) =>
        set((s) => sleepLog.saveSleepLog(s, date, sleptAt, wokeAt, source, new Date())),
      skipSleepLog: (date) => set((s) => sleepLog.skipSleepLog(s, date, new Date())),
      deleteSleepLog: (date) => set((s) => sleepLog.deleteSleepLog(s, date)),
    }),
    {
      name: STORAGE_KEY,
      version: STORE_VERSION,
      migrate: (persisted, fromVersion) => migrateState(persisted, fromVersion, new Date()),
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): PersistedState => ({
        schemaVersion: s.schemaVersion,
        presets: s.presets,
        settings: s.settings,
        lastInput: s.lastInput,
        alarmLogs: s.alarmLogs,
        sleepLogs: s.sleepLogs,
        sleepModeOpens: s.sleepModeOpens,
        dinoTaps: s.dinoTaps,
      }),
    },
  ),
);

const subscribeHydration = (onChange: () => void) => useAppStore.persist.onFinishHydration(onChange);
const getHydrated = () => useAppStore.persist.hasHydrated();

/** 저장된 값을 다 불러오기 전에는 기본값이 잠깐 보이지 않도록 기다린다. */
export function useStoreHydrated(): boolean {
  return useSyncExternalStore(subscribeHydration, getHydrated, getHydrated);
}

export const useActivePreset = () => useAppStore((s) => actions.activePreset(s));
