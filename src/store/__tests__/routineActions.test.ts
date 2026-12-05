import { activePreset, selectPreset } from '../actions';
import { createDefaultState } from '../defaults';
import {
  addPrepItem,
  createPreset,
  deletePreset,
  duplicatePreset,
  moveIndex,
  presetTotalMin,
  removePrepItem,
  renamePreset,
  reorderPrepItems,
  setBuffer,
  setPresetDepartTime,
  updatePrepItem,
} from '../routineActions';
import type { PersistedState } from '../types';

const NOW = new Date(2026, 11, 1, 22, 0);

function fresh(): PersistedState {
  return createDefaultState(NOW, 'ios');
}

/** 테스트용 결정적 ID */
function ids(prefix: string) {
  let n = 0;
  return () => `${prefix}${++n}`;
}

const names = (s: PersistedState, presetId = s.presets[0].id) =>
  s.presets.find((p) => p.id === presetId)!.items.map((i) => i.name);

describe('presetTotalMin', () => {
  it('켜진 항목 + 여유 시간', () => {
    const s = fresh();
    expect(presetTotalMin(s.presets[0])).toBe(65);
    expect(presetTotalMin(setBuffer(s, s.presets[0].id, 10).presets[0])).toBe(75);
  });
});

describe('항목 편집', () => {
  it('이름·시간·켜짐을 바꾼다 (원본 불변)', () => {
    const s = fresh();
    const p = s.presets[0];
    const wash = p.items[0];
    const next = updatePrepItem(s, p.id, wash.id, { name: '샤워', minutes: 25, enabled: false });
    expect(next.presets[0].items[0]).toMatchObject({ name: '샤워', minutes: 25, enabled: false });
    expect(s.presets[0].items[0].name).toBe('씻기');
  });

  it('시간은 0~180분으로 제한', () => {
    const s = fresh();
    const p = s.presets[0];
    expect(updatePrepItem(s, p.id, p.items[0].id, { minutes: -5 }).presets[0].items[0].minutes).toBe(0);
    expect(updatePrepItem(s, p.id, p.items[0].id, { minutes: 999 }).presets[0].items[0].minutes).toBe(180);
  });

  it('이름은 앞뒤 공백을 지우고 20자까지', () => {
    const s = fresh();
    const p = s.presets[0];
    const next = updatePrepItem(s, p.id, p.items[0].id, { name: '  머리 말리기  ' });
    expect(next.presets[0].items[0].name).toBe('머리 말리기');
    const long = updatePrepItem(s, p.id, p.items[0].id, { name: '가'.repeat(30) });
    expect(long.presets[0].items[0].name).toHaveLength(20);
  });

  it('빈 이름으로는 바꾸지 않는다', () => {
    const s = fresh();
    const p = s.presets[0];
    expect(updatePrepItem(s, p.id, p.items[0].id, { name: '   ' }).presets[0].items[0].name).toBe('씻기');
  });

  it('항목 추가는 맨 끝에, 켜진 10분짜리', () => {
    const s = fresh();
    const next = addPrepItem(s, s.presets[0].id, 'new1');
    const added = next.presets[0].items.at(-1)!;
    expect(added).toMatchObject({ id: 'new1', name: '새 항목', minutes: 10, enabled: true, sortOrder: 5 });
  });

  it('항목 삭제 후 순서 번호를 다시 매긴다', () => {
    const s = fresh();
    const p = s.presets[0];
    const next = removePrepItem(s, p.id, p.items[1].id);
    expect(names(next)).toEqual(['씻기', '옷 입기', '화장/머리', '이동 준비']);
    expect(next.presets[0].items.map((i) => i.sortOrder)).toEqual([0, 1, 2, 3]);
  });

  it('순서 바꾸기: 주어진 ID 순서대로', () => {
    const s = fresh();
    const p = s.presets[0];
    const order = [p.items[4], p.items[0], p.items[1], p.items[2], p.items[3]].map((i) => i.id);
    const next = reorderPrepItems(s, p.id, order);
    expect(names(next)).toEqual(['이동 준비', '씻기', '밥 먹기', '옷 입기', '화장/머리']);
    expect(next.presets[0].items.map((i) => i.sortOrder)).toEqual([0, 1, 2, 3, 4]);
  });

  it('순서 바꾸기: 모르는 ID는 무시하고 빠진 항목은 뒤에 그대로', () => {
    const s = fresh();
    const p = s.presets[0];
    const next = reorderPrepItems(s, p.id, [p.items[2].id, 'ghost']);
    expect(names(next)).toEqual(['옷 입기', '씻기', '밥 먹기', '화장/머리', '이동 준비']);
  });

  it('moveIndex: 한 칸 위/아래, 범위 밖은 그대로', () => {
    expect(moveIndex(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'c', 'b']);
    expect(moveIndex(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
    const same = ['a', 'b'];
    expect(moveIndex(same, 0, 5)).toBe(same);
  });

  it('여유 시간은 0~120분', () => {
    const s = fresh();
    const id = s.presets[0].id;
    expect(setBuffer(s, id, 15).presets[0].bufferMin).toBe(15);
    expect(setBuffer(s, id, -1).presets[0].bufferMin).toBe(0);
    expect(setBuffer(s, id, 500).presets[0].bufferMin).toBe(120);
  });
});

describe('프리셋', () => {
  it('이름 바꾸기 (빈 이름이면 그대로)', () => {
    const s = fresh();
    const id = s.presets[0].id;
    expect(renamePreset(s, id, ' 시험날 ').presets[0].name).toBe('시험날');
    expect(renamePreset(s, id, '   ').presets[0].name).toBe('평일 출근');
  });

  it('기본 출발 시간 (그 밤 예외는 그대로)', () => {
    const s = fresh();
    const next = setPresetDepartTime(s, s.presets[0].id, '08:30');
    expect(next.presets[0].defaultDepartTime).toBe('08:30');
    expect(next.lastInput).toBe(s.lastInput);
    expect(() => setPresetDepartTime(s, s.presets[0].id, '8:30')).toThrow();
  });

  it('새 루틴 만들기: 기본 항목으로 맨 뒤에 추가', () => {
    const s = fresh();
    const next = createPreset(s, { now: NOW, newId: ids('n') });
    expect(next.presets).toHaveLength(2);
    const made = next.presets[1];
    expect(made).toMatchObject({ id: 'n1', name: '새 루틴', sortOrder: 1, defaultDepartTime: '09:00' });
    expect(made.items.map((i) => i.id)).toEqual(['n2', 'n3', 'n4', 'n5', 'n6']);
    expect(presetTotalMin(made)).toBe(65);
    expect(next.settings.weekSchedule).toEqual(s.settings.weekSchedule);
    expect(next.settings.weekSchedule).not.toContain('n1');
  });

  it('복제: 이름에 "복사본", 항목 ID는 새로', () => {
    const s = setBuffer(fresh(), fresh().presets[0].id, 0);
    const src = s.presets[0];
    const next = duplicatePreset(s, src.id, { now: NOW, newId: ids('d') });
    const copy = next.presets[1];
    expect(copy.name).toBe('평일 출근 복사본');
    expect(copy.id).toBe('d1');
    expect(copy.items.map((i) => i.name)).toEqual(src.items.map((i) => i.name));
    expect(copy.items.every((i) => i.id.startsWith('d'))).toBe(true);
    expect(next.settings.weekSchedule).toEqual(s.settings.weekSchedule);
    expect(next.settings.weekSchedule).not.toContain('d1');
  });

  it('삭제: 마지막 하나는 지울 수 없다', () => {
    const s = fresh();
    expect(deletePreset(s, s.presets[0].id)).toBe(s);
  });

  it('삭제: 편집 중인 루틴을 지우면 첫 번째 루틴을 편집 대상으로', () => {
    let s = createPreset(fresh(), { now: NOW, newId: ids('n') });
    s = selectPreset(s, 'n1');
    const next = deletePreset(s, 'n1');
    expect(next.presets).toHaveLength(1);
    expect(activePreset(next).id).toBe(s.presets[0].id);
    expect(next.presets.map((p) => p.sortOrder)).toEqual([0]);
  });

  it('삭제: 지운 루틴의 요일은 남은 첫 루틴으로, 그 루틴을 가리키던 그 밤 예외는 지운다', () => {
    let s = createPreset(fresh(), { now: NOW, newId: ids('b') }); // b1
    s = createPreset(s, { now: NOW, newId: ids('c') }); // c1
    const a = s.presets[0].id;
    s = {
      ...s,
      settings: { ...s.settings, weekSchedule: ['b1', a, a, a, a, 'c1', 'b1'] },
      lastInput: { ...s.lastInput, nightOverride: { date: '2026-12-05', kind: 'work', presetId: 'b1' } },
    };
    // 첫 루틴(a)을 지우면 그 요일은 남은 첫 루틴 b1로
    const noA = deletePreset(s, a);
    expect(noA.settings.weekSchedule).toEqual(['b1', 'b1', 'b1', 'b1', 'b1', 'c1', 'b1']);
    expect(noA.lastInput.nightOverride).toEqual(s.lastInput.nightOverride);
    // b1(토·일)을 지우면 토·일은 남은 첫 루틴 a로, b1을 가리키던 예외는 삭제
    const noB = deletePreset(s, 'b1');
    expect(noB.settings.weekSchedule).toEqual([a, a, a, a, a, 'c1', a]);
    expect(noB.lastInput).not.toHaveProperty('nightOverride');
  });

  it('삭제: 쉬는 날 예외나 다른 루틴 예외는 남긴다', () => {
    const s0 = createPreset(fresh(), { now: NOW, newId: ids('n') });
    const rest = { ...s0, lastInput: { ...s0.lastInput, nightOverride: { date: '2026-12-05', kind: 'rest' as const } } };
    expect(deletePreset(rest, 'n1').lastInput).toEqual(rest.lastInput);
  });

  it('삭제: 다른 루틴을 지우면 사용 중인 루틴은 그대로', () => {
    const s = createPreset(fresh(), { now: NOW, newId: ids('n') });
    const next = deletePreset(s, 'n1');
    expect(next.settings.activePresetId).toBe(s.settings.activePresetId);
    expect(next.lastInput).toEqual(s.lastInput);
  });
});
