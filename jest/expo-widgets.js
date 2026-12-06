/** Jest 전용 expo-widgets 목. 네이티브 모듈이 없으므로 호출만 기록한다. */
const widget = {
  updateTimeline: jest.fn(),
  updateSnapshot: jest.fn(),
  reload: jest.fn(),
  getTimeline: jest.fn(async () => []),
};

module.exports = {
  createWidget: jest.fn(() => widget),
  createLiveActivity: jest.fn(),
  addUserInteractionListener: jest.fn(() => ({ remove: jest.fn() })),
  widgetsDirectory: null,
};
