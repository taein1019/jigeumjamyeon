import {
  departDayLabel,
  formatClock,
  formatClockA11y,
  formatDuration,
  formatDurationShort,
} from '../timeFormat';

const t = (h: number, m: number) => new Date(2026, 11, 2, h, m);

describe('formatClock — 12시간제(기본)', () => {
  it.each([
    [0, 10, '새벽 12:10'],
    [0, 0, '새벽 12:00'],
    [1, 40, '새벽 1:40'],
    [4, 59, '새벽 4:59'],
    [5, 0, '오전 5:00'],
    [7, 55, '오전 7:55'],
    [11, 59, '오전 11:59'],
    [12, 0, '오후 12:00'],
    [13, 5, '오후 1:05'],
    [23, 30, '오후 11:30'],
  ])('%i:%i → %s', (h, m, expected) => {
    expect(formatClock(t(h, m))).toBe(expected);
  });
});

describe('formatClock — 24시간제', () => {
  it.each([
    [0, 10, '00:10'],
    [7, 55, '07:55'],
    [23, 30, '23:30'],
  ])('%i:%i → %s', (h, m, expected) => {
    expect(formatClock(t(h, m), { use24h: true })).toBe(expected);
  });
});

describe('formatClockA11y — 스크린리더용', () => {
  it.each([
    [7, 55, '오전 7시 55분'],
    [9, 0, '오전 9시'],
    [0, 10, '새벽 12시 10분'],
    [13, 5, '오후 1시 5분'],
  ])('%i:%i → %s', (h, m, expected) => {
    expect(formatClockA11y(t(h, m))).toBe(expected);
  });

  it('24시간제여도 읽기는 같은 형식', () => {
    expect(formatClockA11y(t(7, 55), { use24h: true })).toBe('오전 7시 55분');
  });
});

describe('formatDuration', () => {
  it.each([
    [580, '9시간 40분'],
    [60, '1시간'],
    [65, '1시간 5분'],
    [40, '40분'],
    [0, '0분'],
    [-10, '0분'],
  ])('%i분 → %s', (min, expected) => {
    expect(formatDuration(min)).toBe(expected);
  });
});

describe('formatDurationShort — 칩용', () => {
  it.each([
    [450, '7h30m'],
    [540, '9h'],
    [45, '45m'],
  ])('%i분 → %s', (min, expected) => {
    expect(formatDurationShort(min)).toBe(expected);
  });
});

describe('departDayLabel', () => {
  it('오늘/내일 출발', () => {
    expect(departDayLabel('today')).toBe('오늘 출발');
    expect(departDayLabel('tomorrow')).toBe('내일 출발');
  });
});
