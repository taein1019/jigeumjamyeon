import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import MainScreen from '@/app/index';
import { cancelWakeAlarm, setWakeAlarm } from '@/features/alarm/wakeAlarm';
import { ensureReminderPermission } from '@/features/reminder/ensurePermission';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => {
  const { Text } = jest.requireActual('react-native');
  return {
    router: { push: jest.fn(), back: jest.fn() },
    Redirect: ({ href }: { href: string }) => <Text>redirect:{href}</Text>,
  };
});
jest.mock('@/features/reminder/ensurePermission', () => ({ ensureReminderPermission: jest.fn() }));
jest.mock('@/features/alarm/wakeAlarm', () => ({
  setWakeAlarm: jest.fn(),
  cancelWakeAlarm: jest.fn(),
  canCancelAlarm: (m: string) => m !== 'androidClock',
}));
let mockPermission: 'ok' | 'denied' = 'ok';
jest.mock('@/features/alarm/useAlarmPermission', () => ({
  useAlarmPermission: () => mockPermission,
  requestAlarmPermission: jest.fn(),
}));

const set = setWakeAlarm as jest.MockedFunction<typeof setWakeAlarm>;
const cancel = cancelWakeAlarm as jest.MockedFunction<typeof cancelWakeAlarm>;
const ensure = ensureReminderPermission as jest.MockedFunction<typeof ensureReminderPermission>;
const initial = useAppStore.getState();

function at(h: number, m: number, day = 1) {
  return new Date(2026, 11, day, h, m);
}

beforeEach(() => {
  jest.useFakeTimers({ now: at(22, 0) });
  useAppStore.setState(initial, true);
  useAppStore.getState().completeOnboarding();
  jest.clearAllMocks();
  mockPermission = 'ok';
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

const label = (re: RegExp | string) => screen.getByLabelText(re);

it('첫 실행이면 온보딩으로 보낸다', async () => {
  useAppStore.getState().resetOnboarding();
  await render(<MainScreen />);
  expect(screen.getByText('redirect:/onboarding')).toBeTruthy();
});

describe('보이는 순서 = 하는 순서', () => {
  it('출발 줄 → 히어로 → 목록 3줄 → 스위치 → 주 버튼', async () => {
    await render(<MainScreen />);
    expect(screen.getByText('내일 오전 9:00에 나가요')).toBeTruthy();
    expect(label('지금 자면 9시간 40분 잘 수 있어요. 충분히 잘 수 있어요')).toBeTruthy();
    expect(screen.getByRole('button', { name: '일어날 시간, 오전 7시 55분' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '7시간 30분 자려면, 밤 12시 10분까지 누워요' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '준비 시간, 1시간 5분' })).toBeTruthy();
    expect(screen.getByLabelText('자기 10분 전에 알려주기')).toBeTruthy();
    expect(screen.getByRole('button', { name: '오전 7:55에 깨워주세요' })).toBeTruthy();
  });

  it('메인에는 목표 스테퍼·수면 주기 칩·루틴 칩·종 아이콘이 없다', async () => {
    await render(<MainScreen />);
    expect(screen.queryByText(/7h30m|주기 \d|평일 출근/)).toBeNull();
    expect(screen.queryByLabelText('목표 수면 시간')).toBeNull();
    expect(screen.queryByLabelText('취침 알림 받기')).toBeNull();
  });

  it('출발 줄 → 출발 시간 시트, 자려면 줄 → 목표 수면 시트, 준비 시간 줄 → 편집 화면', async () => {
    await render(<MainScreen />);
    await fireEvent.press(screen.getByTestId('depart'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/depart-time', params: {} });
    await fireEvent.press(screen.getByTestId('bed-row'));
    expect(router.push).toHaveBeenCalledWith('/target-sleep');
    await fireEvent.press(screen.getByTestId('prep-row'));
    expect(router.push).toHaveBeenCalledWith('/routine');
    await fireEvent.press(screen.getByTestId('wake-row'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/depart-time', params: { kind: 'wake' } });
  });
});

describe('잘게요', () => {
  it('잘게요를 누르면 /sleep으로 간다', async () => {
    await render(<MainScreen />);
    await fireEvent.press(screen.getByTestId('sleep'));
    expect(router.push).toHaveBeenCalledWith('/sleep');
  });

  it('빠르게 두 번 눌러도 /sleep은 한 번만 연다 (플레이어가 둘 생기지 않게)', async () => {
    await render(<MainScreen />);
    await fireEvent.press(screen.getByTestId('sleep'));
    await fireEvent.press(screen.getByTestId('sleep'));
    expect(router.push).toHaveBeenCalledTimes(1);

    // 잠시 뒤(잠들기 화면에서 돌아온 뒤)에는 다시 열 수 있다
    jest.advanceTimersByTime(1000);
    await fireEvent.press(screen.getByTestId('sleep'));
    expect(router.push).toHaveBeenCalledTimes(2);
  });

  it('늦음(late) 상태에서는 잘게요가 없다', async () => {
    jest.setSystemTime(at(8, 20, 2));
    await render(<MainScreen />);
    expect(screen.queryByTestId('sleep')).toBeNull();
    expect(screen.queryByText('잘게요')).toBeNull();
  });
});

describe('일어날 시간을 직접 정했을 때', () => {
  it('정한 시각으로 계산하고, 준비하고 남는 시간 + 자동으로 되돌리기', async () => {
    useAppStore.getState().setWakeTime('07:30');
    await render(<MainScreen />);
    expect(screen.getByRole('button', { name: '일어날 시간, 오전 7시 30분, 직접 정한 시간' })).toBeTruthy();
    expect(screen.getByText('직접 정했어요 · 준비하고 25분 남아요')).toBeTruthy();
    expect(label('지금 자면 9시간 15분 잘 수 있어요. 충분히 잘 수 있어요')).toBeTruthy();
    expect(screen.getByRole('button', { name: '오전 7:30에 깨워주세요' })).toBeTruthy();

    await fireEvent.press(screen.getByTestId('wake-reset'));
    expect(useAppStore.getState().lastInput.wakeTime).toBeUndefined();
    expect(screen.queryByTestId('wake-note')).toBeNull();
    expect(screen.getByRole('button', { name: '오전 7:55에 깨워주세요' })).toBeTruthy();
  });

  it('준비 시간보다 늦게 정하면 경고', async () => {
    useAppStore.getState().setWakeTime('08:10');
    await render(<MainScreen />);
    expect(screen.getByText('직접 정했어요 · 준비 시간이 15분 모자라요')).toBeTruthy();
  });
});

describe('상태별 표시 — 골격은 유지, 내용만 바뀐다', () => {
  it('warn (00:40): 지난 시각을 미래형으로 보여주지 않는다', async () => {
    jest.setSystemTime(at(0, 40, 2));
    await render(<MainScreen />);
    expect(label('지금 자면 7시간 잘 수 있어요. 목표보다 30분 짧아요. 지금 누우면 좋아요')).toBeTruthy();
    expect(screen.getByText('30분 지났어요')).toBeTruthy();
    expect(screen.queryByText(/까지 누워요/)).toBeNull();
    expect(screen.getByRole('button', { name: '오전 7:55에 깨워주세요' })).toBeTruthy();
  });

  it('danger (03:30)', async () => {
    jest.setSystemTime(at(3, 30, 2));
    await render(<MainScreen />);
    expect(label('지금 자면 4시간 10분 잘 수 있어요. 잠이 많이 부족해요. 바로 누워요')).toBeTruthy();
  });

  it('late (08:20): 늦는 시간 + 나가는 시간 바꾸기, 출발·준비 줄은 그대로', async () => {
    jest.setSystemTime(at(8, 20, 2));
    await render(<MainScreen />);
    expect(label('25분 늦어요. 준비 시간이 출발까지 남은 시간보다 길어요')).toBeTruthy();
    expect(screen.getByText('오늘 오전 9:00에 나가요')).toBeTruthy();
    expect(screen.getByRole('button', { name: '준비 시간, 1시간 5분' })).toBeTruthy();
    expect(screen.queryByTestId('bed-row')).toBeNull();
    expect(screen.getByRole('button', { name: '나가는 시간 바꾸기' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '준비 시간 줄이기' }));
    expect(router.push).toHaveBeenCalledWith('/routine');
    expect(screen.queryByTestId('alarm')).toBeNull();
  });
});

describe('아기 공룡 (누울 시각 밤 12:10)', () => {
  const dino = (mood: string) => screen.getByTestId(`dino-${mood}`, { includeHiddenElements: true });

  it.each([
    ['22:00 여유 있을 때 → 손 흔들기', at(22, 0), 'awake'],
    ['23:50 누울 시간 → 하품', at(23, 50), 'sleepy'],
    ['00:40 30분 지남 → 폰 보며 졸기', at(0, 40, 2), 'tired'],
    ['01:20 70분 지남 → 화남', at(1, 20, 2), 'angry'],
    ['03:30 잠이 많이 부족 → 화남', at(3, 30, 2), 'angry'],
    ['08:20 이미 늦음 → 화남', at(8, 20, 2), 'angry'],
  ])('%s', async (_name, now, mood) => {
    jest.setSystemTime(now);
    await render(<MainScreen />);
    expect(dino(mood)).toBeTruthy();
  });

  it('보통 화면은 180, VoiceOver에서는 숨김', async () => {
    await render(<MainScreen />);
    const root = screen.getByTestId('dino', { includeHiddenElements: true });
    expect(root.props.style.height).toBe(180);
    expect(screen.queryByTestId('dino')).toBeNull();
  });
});

describe('알람', () => {
  it('맞추면 기록을 남기고 "알람 켜짐 · 오전 7:55" 보조 버튼 + 알람 끄기', async () => {
    set.mockResolvedValue({ ok: true, method: 'iosAlarmKit', fellBack: false, externalIds: ['U1'] });
    await render(<MainScreen />);
    await fireEvent.press(screen.getByRole('button', { name: '오전 7:55에 깨워주세요' }));
    await waitFor(() => expect(useAppStore.getState().alarmLogs).toHaveLength(1));
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'iosAlarmKit', body: '오전 9:00에 나가요. 준비에 1시간 5분 걸려요' }),
    );
    expect(screen.getByRole('button', { name: '알람 켜짐 · 오전 7:55' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '알람 끄기' })).toBeTruthy();
  });

  it('맞춘 뒤 출발 시간이 바뀌면 "오전 8:10으로 다시 맞추기"', async () => {
    useAppStore.getState().addAlarmLog({
      id: 'x',
      wakeAt: at(7, 55, 2).toISOString(),
      createdAt: at(21, 0).toISOString(),
      method: 'iosAlarmKit',
    });
    useAppStore.getState().setDepartTime('09:15');
    await render(<MainScreen />);
    expect(screen.getByRole('button', { name: '오전 8:10으로 다시 맞추기' })).toBeTruthy();
  });

  it('알람 끄기', async () => {
    cancel.mockResolvedValue(true);
    useAppStore.getState().addAlarmLog({
      id: 'x',
      wakeAt: at(7, 55, 2).toISOString(),
      createdAt: at(21, 0).toISOString(),
      method: 'iosAlarmKit',
      externalIds: ['U1'],
    });
    await render(<MainScreen />);
    await fireEvent.press(screen.getByRole('button', { name: '알람 끄기' }));
    await waitFor(() => expect(useAppStore.getState().alarmLogs[0].cancelledAt).toBeDefined());
    expect(screen.getByRole('button', { name: '오전 7:55에 깨워주세요' })).toBeTruthy();
  });

  it('권한이 꺼져 있으면 안내 카드, 주 버튼은 같은 안내를 보여준다', async () => {
    mockPermission = 'denied';
    const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
    await render(<MainScreen />);
    expect(await screen.findByText('알람 권한이 꺼져 있어 깨워드릴 수 없어요')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '오전 7:55에 깨워주세요' }));
    expect(alert).toHaveBeenCalledWith('알람 권한이 꺼져 있어 깨워드릴 수 없어요', expect.any(String), expect.any(Array));
    expect(set).not.toHaveBeenCalled();
  });
});

describe('취침 알림 스위치', () => {
  it('켜면 권한 확인 후 켜진다, 라벨은 잠자리 알림 시간을 따른다', async () => {
    ensure.mockResolvedValue(true);
    await render(<MainScreen />);
    await fireEvent(screen.getByTestId('reminder-switch'), 'valueChange', true);
    await waitFor(() => expect(useAppStore.getState().settings.bedtimeReminderOn).toBe(true));
  });

  it('권한이 없으면 켜지지 않는다', async () => {
    ensure.mockResolvedValue(false);
    await render(<MainScreen />);
    await fireEvent(screen.getByTestId('reminder-switch'), 'valueChange', true);
    await waitFor(() => expect(ensure).toHaveBeenCalled());
    expect(useAppStore.getState().settings.bedtimeReminderOn).toBe(false);
  });

  it('정각으로 설정하면 "잘 시간에 알려주기"', async () => {
    useAppStore.getState().setBedtimeReminder(0);
    await render(<MainScreen />);
    expect(screen.getByLabelText('잘 시간에 알려주기')).toBeTruthy();
  });
});

it('수면 주기 추천을 켜면 목록 아래 한 줄', async () => {
  useAppStore.getState().setCycleMode(true);
  await render(<MainScreen />);
  expect(screen.getByText('수면 주기에 맞추면 오전 7:15에 일어나는 게 개운해요')).toBeTruthy();
});
