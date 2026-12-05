/**
 * 준비 루틴·프리셋 편집 — 순수 함수 (state → 새 state).
 * ID가 필요한 함수는 newId를 주입받아 테스트에서 결과를 고정할 수 있게 한다.
 */
import { parseHHmm } from '@/lib/sleepCalc';

import { createDefaultPreset } from './defaults';
import type { HHmm, PersistedState, PrepItem, Preset } from './types';

export const ITEM_MINUTES_MAX = 180;
export const BUFFER_MAX = 120;
export const NAME_MAX = 20;
export const NEW_ITEM = { name: '새 항목', minutes: 10 } as const;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)));
const cleanName = (name: string) => name.trim().slice(0, NAME_MAX);
const renumber = <T extends { sortOrder: number }>(list: T[]): T[] => list.map((x, i) => ({ ...x, sortOrder: i }));

/** 켜진 항목 합계 + 여유 시간 (계산에 쓰이는 준비 총합과 같다) */
export function presetTotalMin(preset: Preset): number {
  return preset.items.reduce((sum, i) => (i.enabled ? sum + i.minutes : sum), 0) + preset.bufferMin;
}

function updatePreset(state: PersistedState, presetId: string, fn: (p: Preset) => Preset): PersistedState {
  let changed = false;
  const presets = state.presets.map((p) => {
    if (p.id !== presetId) return p;
    changed = true;
    return fn(p);
  });
  return changed ? { ...state, presets } : state;
}

// ── 항목 ──────────────────────────────────────────────

export function updatePrepItem(
  state: PersistedState,
  presetId: string,
  itemId: string,
  patch: Partial<Pick<PrepItem, 'name' | 'minutes' | 'enabled'>>,
): PersistedState {
  return updatePreset(state, presetId, (p) => ({
    ...p,
    items: p.items.map((i) => {
      if (i.id !== itemId) return i;
      const next = { ...i, ...patch };
      if (patch.minutes !== undefined) next.minutes = clamp(patch.minutes, 0, ITEM_MINUTES_MAX);
      if (patch.name !== undefined) next.name = cleanName(patch.name) || i.name; // 빈 이름은 무시
      return next;
    }),
  }));
}

export function addPrepItem(state: PersistedState, presetId: string, id: string): PersistedState {
  return updatePreset(state, presetId, (p) => ({
    ...p,
    items: [...p.items, { id, ...NEW_ITEM, enabled: true, sortOrder: p.items.length }],
  }));
}

export function removePrepItem(state: PersistedState, presetId: string, itemId: string): PersistedState {
  return updatePreset(state, presetId, (p) => ({ ...p, items: renumber(p.items.filter((i) => i.id !== itemId)) }));
}

/** 목록에서 from 위치의 것을 to 위치로 옮긴 새 배열 (스크린리더 "위로/아래로 옮기기"용) */
export function moveIndex<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || from >= list.length || to < 0 || to >= list.length) return list;
  const next = [...list];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

/** 드래그가 끝난 뒤의 ID 순서대로. 목록에 없는 항목은 원래 순서대로 뒤에 붙인다. */
export function reorderPrepItems(state: PersistedState, presetId: string, orderedIds: string[]): PersistedState {
  return updatePreset(state, presetId, (p) => {
    const byId = new Map(p.items.map((i) => [i.id, i]));
    const ordered = orderedIds.flatMap((id) => {
      const item = byId.get(id);
      if (!item) return [];
      byId.delete(id);
      return [item];
    });
    const rest = p.items.filter((i) => byId.has(i.id));
    return { ...p, items: renumber([...ordered, ...rest]) };
  });
}

export function setBuffer(state: PersistedState, presetId: string, minutes: number): PersistedState {
  return updatePreset(state, presetId, (p) => ({ ...p, bufferMin: clamp(minutes, 0, BUFFER_MAX) }));
}

// ── 프리셋 ────────────────────────────────────────────

export function renamePreset(state: PersistedState, presetId: string, name: string): PersistedState {
  const cleaned = cleanName(name);
  if (!cleaned) return state;
  return updatePreset(state, presetId, (p) => ({ ...p, name: cleaned }));
}

/** 프리셋의 기본 출발 시간. 그 밤 예외는 건드리지 않는다. */
export function setPresetDepartTime(state: PersistedState, presetId: string, departTime: HHmm): PersistedState {
  parseHHmm(departTime);
  return updatePreset(state, presetId, (p) => ({ ...p, defaultDepartTime: departTime }));
}

interface CreateOptions {
  now: Date;
  newId: () => string;
}

/** 새 루틴·복제본은 요일 없이 시작한다 (다른 루틴의 요일을 빼앗지 않음) */
export function createPreset(state: PersistedState, { now, newId }: CreateOptions): PersistedState {
  const base = createDefaultPreset(now, '새 루틴');
  const preset: Preset = {
    ...base,
    id: newId(),
    sortOrder: state.presets.length,
    items: base.items.map((i) => ({ ...i, id: newId() })),
  };
  return { ...state, presets: [...state.presets, preset] };
}

export function duplicatePreset(state: PersistedState, presetId: string, { now, newId }: CreateOptions): PersistedState {
  const src = state.presets.find((p) => p.id === presetId);
  if (!src) return state;
  const copy: Preset = {
    ...src,
    id: newId(),
    name: cleanName(`${src.name} 복사본`),
    sortOrder: state.presets.length,
    createdAt: now.toISOString(),
    items: src.items.map((i) => ({ ...i, id: newId() })),
  };
  return { ...state, presets: [...state.presets, copy] };
}

/**
 * 마지막 하나는 지울 수 없다. 지운 루틴의 요일과 편집 대상은 남은 첫 루틴으로 옮기고,
 * 그 루틴을 가리키던 그 밤 예외는 지운다.
 */
export function deletePreset(state: PersistedState, presetId: string): PersistedState {
  if (state.presets.length <= 1 || !state.presets.some((p) => p.id === presetId)) return state;
  const presets = renumber(state.presets.filter((p) => p.id !== presetId));
  const fallback = presets[0];
  const { activePresetId, weekSchedule } = state.settings;
  const override = state.lastInput.nightOverride;
  const { nightOverride: _removed, ...lastInputWithout } = state.lastInput;
  return {
    ...state,
    presets,
    settings: {
      ...state.settings,
      activePresetId: activePresetId === presetId ? fallback.id : activePresetId,
      weekSchedule: weekSchedule.map((id) => (id === presetId ? fallback.id : id)),
    },
    lastInput: override?.kind === 'work' && override.presetId === presetId ? lastInputWithout : state.lastInput,
  };
}
