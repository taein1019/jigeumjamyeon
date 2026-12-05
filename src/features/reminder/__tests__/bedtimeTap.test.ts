import { bedtimeTapTarget } from '../bedtimeTap';
import { BEDTIME_ID } from '../scheduler';

jest.mock('expo-notifications', () => ({
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
}));
jest.mock('../scheduler', () => ({ BEDTIME_ID: 'bedtime-reminder' }));

const wakeAt = new Date(2026, 11, 2, 7, 55);
const base = {
  identifier: BEDTIME_ID,
  actionIdentifier: 'expo.modules.notifications.actions.DEFAULT',
  data: { url: '/sleep', wakeAt: wakeAt.toISOString() },
  now: new Date(2026, 11, 2, 0, 5),
  onboardingDone: true,
  pathname: '/',
};

it('기상 전에 알림을 누르면 잠들기 모드', () => {
  expect(bedtimeTapTarget(base)).toBe('/sleep');
});

it('기상 시각이 지났으면 열지 않는다', () => {
  expect(bedtimeTapTarget({ ...base, now: wakeAt })).toBeNull();
  expect(bedtimeTapTarget({ ...base, now: new Date(2026, 11, 2, 9, 0) })).toBeNull();
});

it('data가 없는 1.0 알림은 열지 않는다', () => {
  expect(bedtimeTapTarget({ ...base, data: undefined })).toBeNull();
  expect(bedtimeTapTarget({ ...base, data: {} })).toBeNull();
});

it('wakeAt이 잘못되었거나 url이 다르면 열지 않는다', () => {
  expect(bedtimeTapTarget({ ...base, data: { url: '/sleep', wakeAt: 'nope' } })).toBeNull();
  expect(bedtimeTapTarget({ ...base, data: { url: '/settings', wakeAt: wakeAt.toISOString() } })).toBeNull();
});

it('다른 알림이거나 액션 버튼이면 열지 않는다', () => {
  expect(bedtimeTapTarget({ ...base, identifier: 'other' })).toBeNull();
  expect(bedtimeTapTarget({ ...base, actionIdentifier: 'snooze' })).toBeNull();
});

it('온보딩 전이거나 이미 잠들기 모드면 열지 않는다', () => {
  expect(bedtimeTapTarget({ ...base, onboardingDone: false })).toBeNull();
  expect(bedtimeTapTarget({ ...base, pathname: '/sleep' })).toBeNull();
});
