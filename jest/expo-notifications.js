/**
 * Jest 전용 expo-notifications 목. 실제 모듈은 불러올 때 푸시 토큰 등록 등 부수 효과가 있어
 * 경고가 나고 느리다. 화면 테스트는 이 목을 쓰고, 알림 로직 테스트는 각자 jest.mock으로 덮어쓴다.
 */
const granted = { granted: true, status: 'granted', canAskAgain: true, expires: 'never' };

module.exports = {
  IosAuthorizationStatus: { NOT_DETERMINED: 0, DENIED: 1, AUTHORIZED: 2, PROVISIONAL: 3, EPHEMERAL: 4 },
  AndroidImportance: { DEFAULT: 3, HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date', TIME_INTERVAL: 'timeInterval' },
  DEFAULT_ACTION_IDENTIFIER: 'expo.modules.notifications.actions.DEFAULT',
  addNotificationResponseReceivedListener: jest.fn(() => ({ remove: jest.fn() })),
  getLastNotificationResponse: jest.fn(() => null),
  clearLastNotificationResponse: jest.fn(),
  getPermissionsAsync: jest.fn().mockResolvedValue(granted),
  requestPermissionsAsync: jest.fn().mockResolvedValue(granted),
  setNotificationChannelAsync: jest.fn().mockResolvedValue(null),
  setNotificationHandler: jest.fn(),
  scheduleNotificationAsync: jest.fn().mockResolvedValue('id'),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
};
