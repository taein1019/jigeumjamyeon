import { deleteMoveNote, weekdaySummary, weekdaySummaryA11y, WEEKDAY_ORDER } from '@/lib/weekdays';
import { createDefaultState } from '@/store/defaults';
import type { WeekSchedule } from '@/store/types';

/** 일~토(0~6) 중 켜진 요일만 'p'로 채운 요일표 */
const sched = (on: number[], id = 'p'): WeekSchedule => Array.from({ length: 7 }, (_, d) => (on.includes(d) ? id : null));

it('월요일부터 시작하는 순서', () => {
  expect(WEEKDAY_ORDER).toEqual([1, 2, 3, 4, 5, 6, 0]);
});

describe('weekdaySummary', () => {
  it('7개면 매일, 0개면 요일 없음', () => {
    expect(weekdaySummary(sched([0, 1, 2, 3, 4, 5, 6]), 'p')).toBe('매일');
    expect(weekdaySummary(sched([]), 'p')).toBe('요일 없음');
  });
  it('3개 이상 연속은 ~로 묶는다', () => {
    expect(weekdaySummary(sched([1, 2, 3, 4, 5]), 'p')).toBe('월~금');
    expect(weekdaySummary(sched([1, 2, 3, 6]), 'p')).toBe('월~수·토');
  });
  it('토·일은 월요일 기준 순서에서 이어지지만 두 개라 ·로 잇는다', () => {
    expect(weekdaySummary(sched([6, 0], 'q'), 'q')).toBe('토·일');
  });
  it('연속이 아니면 ·로 잇는다', () => {
    expect(weekdaySummary(sched([1, 3, 5]), 'p')).toBe('월·수·금');
  });
  it('다른 루틴의 요일은 세지 않는다', () => {
    expect(weekdaySummary(sched([1, 2]), 'x')).toBe('요일 없음');
  });
});

describe('weekdaySummaryA11y', () => {
  it('연속은 월요일부터 금요일처럼 말로 읽는다', () => {
    expect(weekdaySummaryA11y(sched([1, 2, 3, 4, 5]), 'p')).toBe('월요일부터 금요일');
    expect(weekdaySummaryA11y(sched([1, 2, 3, 6]), 'p')).toBe('월요일부터 수요일, 토요일');
    expect(weekdaySummaryA11y(sched([5, 6, 0]), 'p')).toBe('금요일부터 일요일');
  });
  it('연속이 아니거나 둘뿐이면 하나씩, 매일·요일 없음은 그대로', () => {
    expect(weekdaySummaryA11y(sched([1, 3, 5]), 'p')).toBe('월요일, 수요일, 금요일');
    expect(weekdaySummaryA11y(sched([6, 0]), 'p')).toBe('토요일, 일요일');
    expect(weekdaySummaryA11y(sched([0, 1, 2, 3, 4, 5, 6]), 'p')).toBe('매일');
    expect(weekdaySummaryA11y(sched([]), 'p')).toBe('요일 없음');
  });
});

describe('deleteMoveNote', () => {
  it('지울 루틴에 요일이 있으면 남은 첫 루틴으로 옮겨진다고 알린다', () => {
    const s = createDefaultState(new Date(2026, 0, 5), 'ios');
    const first = s.presets[0];
    const second = { ...first, id: 'second', name: '재택' };
    const state = {
      presets: [first, second],
      settings: { ...s.settings, weekSchedule: [null, first.id, first.id, first.id, first.id, first.id, null] },
    };
    expect(deleteMoveNote(state, first.id)).toBe(`월~금은 '재택' 루틴으로 옮겨져요`);
  });
  it('받침이 없는 글자로 끝나면 는', () => {
    const s = createDefaultState(new Date(2026, 0, 5), 'ios');
    const first = s.presets[0];
    const second = { ...first, id: 'second', name: '재택' };
    const state = { presets: [first, second], settings: { ...s.settings, weekSchedule: [null, first.id, first.id, first.id, null, null, null] } };
    expect(deleteMoveNote(state, first.id)).toBe(`월~수는 '재택' 루틴으로 옮겨져요`);
  });
  it('요일이 없으면 null', () => {
    const s = createDefaultState(new Date(2026, 0, 5), 'ios');
    const first = s.presets[0];
    const second = { ...first, id: 'second', name: '재택' };
    const state = { presets: [first, second], settings: { ...s.settings, weekSchedule: Array(7).fill(first.id) } };
    expect(deleteMoveNote(state, 'second')).toBeNull();
  });
});
