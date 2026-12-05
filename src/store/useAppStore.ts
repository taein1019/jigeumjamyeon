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
import type {
  AlarmLog,
  AlarmMethod,
  BedtimeReminderMin,
  HHmm,
  PersistedState,
  PrepItem,
  SleepSoundChoice,
  SleepTimerMin,
  ThemeMode,
} from './types';

interface AppActions {
  setDepartTime: (departTime: HHmm) => void;
  /** null이면 자동 계산으로 되돌린다 */
  setWakeTime: (wakeTime: HHmm | null) => void;
  setTargetSleep: (minutes: number) => void;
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
}

export type AppState = PersistedState & AppActions;

const STORAGE_KEY = 'jigeumjamyeon/state';

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...createDefaultState(new Date(), Platform.OS),
      setDepartTime: (departTime) => set((s) => actions.setDepartTime(s, departTime)),
      setWakeTime: (wakeTime) => set((s) => actions.setWakeTime(s, wakeTime)),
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
    }),
    {
      name: STORAGE_KEY,
      version: STORE_VERSION,
      migrate: (persisted, fromVersion) => migrateState(persisted, fromVersion),
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s): PersistedState => ({
        schemaVersion: s.schemaVersion,
        presets: s.presets,
        settings: s.settings,
        lastInput: s.lastInput,
        alarmLogs: s.alarmLogs,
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
