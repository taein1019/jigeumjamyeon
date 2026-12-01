import * as Notifications from 'expo-notifications';

import { requestNotificationPermission, toPermission } from '../permission';

jest.mock('expo-notifications', () => ({
  IosAuthorizationStatus: { NOT_DETERMINED: 0, DENIED: 1, AUTHORIZED: 2, PROVISIONAL: 3, EPHEMERAL: 4 },
  AndroidImportance: { HIGH: 4 },
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
}));

const N = Notifications as jest.Mocked<typeof Notifications>;
const PROVISIONAL = 3; // IosAuthorizationStatus.PROVISIONAL (위 목과 같은 값)
type Status = Awaited<ReturnType<typeof Notifications.getPermissionsAsync>>;
const status = (p: Partial<Status>): Status =>
  ({ granted: false, status: 'undetermined', canAskAgain: true, expires: 'never', ...p }) as Status;

beforeEach(() => jest.clearAllMocks());

describe('toPermission', () => {
  it('허용 / 임시 허용(provisional)은 granted', () => {
    expect(toPermission(status({ granted: true, status: 'granted' as Status['status'] }))).toBe('granted');
    expect(
      toPermission(status({ ios: { status: PROVISIONAL } as unknown as Status['ios'] })),
    ).toBe('granted');
  });
  it('거절 / 아직 안 물어봄', () => {
    expect(toPermission(status({ status: 'denied' as Status['status'] }))).toBe('denied');
    expect(toPermission(status({}))).toBe('undetermined');
  });
});

describe('requestNotificationPermission', () => {
  it('이미 허용돼 있으면 다시 묻지 않는다', async () => {
    N.getPermissionsAsync.mockResolvedValue(status({ granted: true, status: 'granted' as Status['status'] }));
    await expect(requestNotificationPermission()).resolves.toBe('granted');
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('다시 물을 수 없으면 denied', async () => {
    N.getPermissionsAsync.mockResolvedValue(status({ status: 'denied' as Status['status'], canAskAgain: false }));
    await expect(requestNotificationPermission()).resolves.toBe('denied');
    expect(N.requestPermissionsAsync).not.toHaveBeenCalled();
  });

  it('처음이면 알림·소리만 요청 (배지는 안 씀)', async () => {
    N.getPermissionsAsync.mockResolvedValue(status({}));
    N.requestPermissionsAsync.mockResolvedValue(status({ granted: true, status: 'granted' as Status['status'] }));
    await expect(requestNotificationPermission()).resolves.toBe('granted');
    expect(N.requestPermissionsAsync).toHaveBeenCalledWith({
      ios: { allowAlert: true, allowSound: true, allowBadge: false },
    });
  });
});
