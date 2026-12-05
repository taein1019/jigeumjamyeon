/**
 * Jest 전용 expo-audio 목. 실제 모듈은 네이티브 플레이어가 있어야 해서 화면·훅 테스트에서 쓸 수 없다.
 * createAudioPlayer가 만든 플레이어를 모아 두므로, 테스트는 lastPlayer()로 꺼내
 * __emit('playbackStatusUpdate', status)로 상태 변화(잠금 화면 일시정지 등)를 흉내 낼 수 있다.
 */
const players = [];

function makePlayer(source) {
  let listeners = [];
  const player = {
    source,
    volume: 1,
    loop: false,
    play: jest.fn(),
    pause: jest.fn(),
    remove: jest.fn(),
    setActiveForLockScreen: jest.fn(),
    clearLockScreenControls: jest.fn(),
    addListener: jest.fn((event, cb) => {
      const entry = { event, cb };
      listeners.push(entry);
      return { remove: () => (listeners = listeners.filter((l) => l !== entry)) };
    }),
    __emit: (event, payload) => {
      listeners.filter((l) => l.event === event).forEach((l) => l.cb(payload));
    },
  };
  players.push(player);
  return player;
}

module.exports = {
  setAudioModeAsync: jest.fn().mockResolvedValue(undefined),
  createAudioPlayer: jest.fn((source) => makePlayer(source)),
  players,
  lastPlayer: () => players[players.length - 1],
  resetPlayers: () => players.splice(0, players.length),
};
