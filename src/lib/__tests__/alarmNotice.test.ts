import { alarmNotice } from '../alarmNotice';
import type { AlarmLogInput } from '../alarmNotice';

const at = (y: number, mo: number, d: number, h: number, mi: number) => new Date(y, mo - 1, d, h, mi);
const log = (wakeAt: Date, createdAt: Date, method: AlarmLogInput['method'] = 'androidClock'): AlarmLogInput => ({
  wakeAt: wakeAt.toISOString(),
  createdAt: createdAt.toISOString(),
  method,
});

const NOW = at(2026, 12, 2, 22, 0);
const WAKE = at(2026, 12, 3, 7, 55);

it('기록이 없으면 아무 안내 없음', () => {
  expect(alarmNotice({ logs: [], now: NOW, wakeAt: WAKE, use24h: false, method: 'androidClock' })).toEqual({
    alreadySet: false,
    lastLabel: null,
  });
});

it('같은 기상 시각으로 이미 맞췄으면 alreadySet', () => {
  const logs = [log(WAKE, at(2026, 12, 2, 21, 50))];
  expect(alarmNotice({ logs, now: NOW, wakeAt: WAKE, use24h: false, method: 'iosAlarmKit' }).alreadySet).toBe(true);
});

it('기상 시각이 다르면 alreadySet 아님', () => {
  const logs = [log(at(2026, 12, 3, 7, 30), at(2026, 12, 2, 21, 50))];
  expect(alarmNotice({ logs, now: NOW, wakeAt: WAKE, use24h: false, method: 'iosAlarmKit' }).alreadySet).toBe(false);
});

it('시계 앱 방식: 어제 맞춘 알람을 알려준다 (중복 생성 방지)', () => {
  const logs = [log(at(2026, 12, 2, 7, 55), at(2026, 12, 1, 23, 10))];
  expect(alarmNotice({ logs, now: NOW, wakeAt: WAKE, use24h: false, method: 'androidClock' })).toEqual({
    alreadySet: false,
    lastLabel: '어제 맞춘 알람: 오전 7:55',
  });
});

it('오늘 맞춘 것 / 며칠 전 / 24시간제', () => {
  const today = [log(at(2026, 12, 3, 6, 30), at(2026, 12, 2, 9, 0))];
  expect(alarmNotice({ logs: today, now: NOW, wakeAt: WAKE, use24h: false, method: 'androidClock' }).lastLabel).toBe(
    '오늘 맞춘 알람: 오전 6:30',
  );
  const old = [log(at(2026, 11, 29, 7, 0), at(2026, 11, 28, 23, 0))];
  expect(alarmNotice({ logs: old, now: NOW, wakeAt: WAKE, use24h: true, method: 'androidClock' }).lastLabel).toBe(
    '4일 전 맞춘 알람: 07:00',
  );
});

it('일주일보다 오래된 기록은 안내하지 않는다', () => {
  const logs = [log(at(2026, 11, 20, 7, 0), at(2026, 11, 19, 23, 0))];
  expect(alarmNotice({ logs, now: NOW, wakeAt: WAKE, use24h: false, method: 'androidClock' }).lastLabel).toBeNull();
});

it('앱이 직접 바꿔치는 방식(시스템 알람·알림)은 지난 알람 안내가 필요 없다', () => {
  const logs = [log(at(2026, 12, 2, 7, 55), at(2026, 12, 1, 23, 10), 'iosAlarmKit')];
  expect(alarmNotice({ logs, now: NOW, wakeAt: WAKE, use24h: false, method: 'iosAlarmKit' }).lastLabel).toBeNull();
});

it('가장 최근 기록 기준', () => {
  const logs = [log(at(2026, 12, 1, 7, 0), at(2026, 11, 30, 23, 0)), log(WAKE, at(2026, 12, 2, 21, 0))];
  expect(alarmNotice({ logs, now: NOW, wakeAt: WAKE, use24h: false, method: 'androidClock' }).alreadySet).toBe(true);
});
