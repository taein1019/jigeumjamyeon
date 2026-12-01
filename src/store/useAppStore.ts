import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import * as actions from './actions';
import { createDefaultState } from './defaults';
import type { HHmm, PersistedState } from './types';

interface AppActions {
  setDepartTime: (departTime: HHmm) => void;
  setTargetSleep: (minutes: number) => void;
  selectPreset: (presetId: string) => void;
}

export type AppState = PersistedState & AppActions;

const STORAGE_KEY = 'jigeumjamyeon/state';

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      ...createDefaultState(new Date(), Platform.OS),
      setDepartTime: (departTime) => set((s) => actions.setDepartTime(s, departTime)),
      setTargetSleep: (minutes) => set((s) => actions.setTargetSleep(s, minutes)),
      selectPreset: (presetId) => set((s) => actions.selectPreset(s, presetId)),
    }),
    {
      name: STORAGE_KEY,
      version: 1,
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
