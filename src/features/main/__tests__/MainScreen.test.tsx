import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert, Platform } from 'react-native';

import MainScreen from '@/app/index';
import { ToastProvider } from '@/components';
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
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: () => null,
  DateTimePickerAndroid: { open: jest.fn() },
}));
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

  it('출발 줄에서 고른 시간은 그 밤 예외로 저장된다 (Android 대화상자)', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const open = DateTimePickerAndroid.open as jest.Mock;
    await render(<MainScreen />);
    await fireEvent.press(screen.getByTestId('depart'));
    expect(open).toHaveBeenCalledWith(expect.objectContaining({ value: new Date(2026, 11, 1, 9, 0) }));
    open.mock.calls[0][0].onValueChange({}, new Date(2026, 11, 1, 8, 30));
    expect(useAppStore.getState().lastInput.nightOverride).toEqual({
      date: '2026-12-02',
      kind: 'work',
      presetId: useAppStore.getState().presets[0].id,
      departTime: '08:30',
    });
    expect(await screen.findByText('내일 오전 8:30에 나가요')).toBeTruthy();
  });
});

describe('공룡을 눌러 잠들기', () => {
  it('공룡을 누르면 /sleep으로 간다', async () => {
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

  it('늦음(late) 상태에서도 공룡을 누르면 /sleep으로 간다', async () => {
    jest.setSystemTime(at(8, 20, 2));
    await render(<MainScreen />);
    await fireEvent.press(screen.getByTestId('sleep'));
    expect(router.push).toHaveBeenCalledWith('/sleep');
  });

  it('일하는 날에는 "잘게요" 글자가 없다', async () => {
    await render(<MainScreen />);
    expect(screen.queryByText('잘게요')).toBeNull();
  });
});

describe('일어날 시간을 직접 정했을 때', () => {
  it('정한 시각으로 계산하고, 준비하고 남는 시간 + 자동으로 되돌리기', async () => {
    useAppStore.getState().setNightWake('07:30');
    await render(<MainScreen />);
    expect(screen.getByRole('button', { name: '일어날 시간, 오전 7시 30분, 직접 정한 시간' })).toBeTruthy();
    expect(screen.getByText('직접 정했어요 · 준비하고 25분 남아요')).toBeTruthy();
    expect(label('지금 자면 9시간 15분 잘 수 있어요. 충분히 잘 수 있어요')).toBeTruthy();
    expect(screen.getByRole('button', { name: '오전 7:30에 깨워주세요' })).toBeTruthy();

    await fireEvent.press(screen.getByTestId('wake-reset'));
    expect(useAppStore.getState().lastInput.nightOverride).toBeUndefined();
    expect(screen.queryByTestId('wake-note')).toBeNull();
    expect(screen.getByRole('button', { name: '오전 7:55에 깨워주세요' })).toBeTruthy();
  });

  it('준비 시간보다 늦게 정하면 경고', async () => {
    useAppStore.getState().setNightWake('08:10');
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
    useAppStore.getState().setNightDepart('09:15');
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

  it('쉬는 날 밤에 켜면 알림이 없다는 안내 토스트', async () => {
    useAppStore.getState().setWeekday(0, null);
    jest.setSystemTime(at(22, 0, 5));
    ensure.mockResolvedValue(true);
    await render(
      <ToastProvider>
        <MainScreen />
      </ToastProvider>,
    );
    await fireEvent(screen.getByTestId('reminder-switch'), 'valueChange', true);
    expect(await screen.findByText('쉬는 날 밤엔 알림이 없어요. 다음 나가는 날부터 알려 드려요', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText(/이미 지났어요/)).toBeNull();
  });

  it('일 10:00 쉬는 날 아침에 켜면 오늘 밤(월 출근 전) 알림 시각을 알려 준다', async () => {
    useAppStore.getState().setWeekday(6, null);
    useAppStore.getState().setWeekday(0, null);
    jest.setSystemTime(at(10, 0, 6));
    ensure.mockResolvedValue(true);
    await render(
      <ToastProvider>
        <MainScreen />
      </ToastProvider>,
    );
    await fireEvent(screen.getByTestId('reminder-switch'), 'valueChange', true);
    expect(await screen.findByText(/에 알려드릴게요/, { includeHiddenElements: true })).toBeTruthy();
    expect(screen.queryByText(/쉬는 날 밤엔 알림이 없어요/)).toBeNull();
  });

  it('토 10:00 (일도 쉼)에 켜면 쉬는 날 문구', async () => {
    useAppStore.getState().setWeekday(6, null);
    useAppStore.getState().setWeekday(0, null);
    jest.setSystemTime(at(10, 0, 5));
    ensure.mockResolvedValue(true);
    await render(
      <ToastProvider>
        <MainScreen />
      </ToastProvider>,
    );
    await fireEvent(screen.getByTestId('reminder-switch'), 'valueChange', true);
    expect(await screen.findByText('쉬는 날 밤엔 알림이 없어요. 다음 나가는 날부터 알려 드려요', { includeHiddenElements: true })).toBeTruthy();
  });

  it('출근 날 밤에 이미 지났으면 기존 문구', async () => {
    jest.setSystemTime(at(0, 5, 2));
    ensure.mockResolvedValue(true);
    await render(
      <ToastProvider>
        <MainScreen />
      </ToastProvider>,
    );
    await fireEvent(screen.getByTestId('reminder-switch'), 'valueChange', true);
    expect(await screen.findByText('오늘은 이미 지났어요. 다음에 앱을 열면 다시 맞출게요', { includeHiddenElements: true })).toBeTruthy();
  });
});

it('수면 주기 추천을 켜면 목록 아래 한 줄', async () => {
  useAppStore.getState().setCycleMode(true);
  await render(<MainScreen />);
  expect(screen.getByText('수면 주기에 맞추면 오전 7:15에 일어나는 게 개운해요')).toBeTruthy();
});

describe('쉬는 날 (토·일 쉬는 날)', () => {
  beforeEach(() => {
    useAppStore.getState().setWeekday(6, null);
    useAppStore.getState().setWeekday(0, null);
  });

  it('토 10:00 (정오 전) → 오늘은 쉬는 날, 계산·알람은 숨긴다', async () => {
    jest.setSystemTime(at(10, 0, 5));
    await render(<MainScreen />);
    expect(screen.getByText('오늘은 쉬는 날이에요')).toBeTruthy();
    expect(screen.getByText('알람 없이 푹 자요')).toBeTruthy();
    for (const id of ['depart', 'hero', 'alarm', 'wake-row', 'bed-row', 'prep-row']) {
      expect(screen.queryByTestId(id)).toBeNull();
    }
    expect(screen.getByTestId('dino-awake', { includeHiddenElements: true })).toBeTruthy();
  });

  it('토 13:00 → 내일(일)은 쉬는 날', async () => {
    jest.setSystemTime(at(13, 0, 5));
    await render(<MainScreen />);
    expect(screen.getByText('내일은 쉬는 날이에요')).toBeTruthy();
    expect(screen.queryByText('오늘은 쉬는 날이에요')).toBeNull();
  });

  it('잠자리 알림 스위치는 그대로, 공룡을 누르면 잠들기 모드', async () => {
    jest.setSystemTime(at(22, 0, 5));
    await render(<MainScreen />);
    expect(screen.getByLabelText('자기 10분 전에 알려주기')).toBeTruthy();
    expect(screen.getByTestId('reminder-switch')).toBeTruthy();
    expect(screen.queryByText('잘게요')).toBeNull();
    await fireEvent.press(screen.getByTestId('sleep'));
    expect(router.push).toHaveBeenCalledWith('/sleep');
  });

  it('일 22:00 → 월요일 출근이면 평소 화면', async () => {
    jest.setSystemTime(at(22, 0, 6));
    await render(<MainScreen />);
    expect(screen.getByText('내일 오전 9:00에 나가요')).toBeTruthy();
    expect(screen.queryByText(/쉬는 날이에요/)).toBeNull();
  });
});

describe('그 밤만 바꾸기', () => {
  const store = () => useAppStore.getState();

  it('목 23:00 내일은 쉬어요 → 쉬는 날 화면 + 원래대로 나가요 → 출근 화면', async () => {
    jest.setSystemTime(at(23, 0, 3));
    await render(<MainScreen />);
    await fireEvent.press(screen.getByTestId('night-rest'));
    expect(screen.getByText('내일은 쉬는 날이에요')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('night-undo'));
    expect(screen.getByText('내일 오전 9:00에 나가요')).toBeTruthy();
    expect(screen.queryByTestId('night-undo')).toBeNull();
  });

  it('금 02:00 새벽에는 버튼이 오늘은 쉬어요', async () => {
    jest.setSystemTime(at(2, 0, 4));
    await render(<MainScreen />);
    expect(screen.getByText('오늘은 쉬어요')).toBeTruthy();
    expect(screen.queryByText('내일은 쉬어요')).toBeNull();
  });

  it('늦음(late) 상태에서도 쉬어요 버튼이 보인다', async () => {
    jest.setSystemTime(at(8, 20, 2));
    await render(<MainScreen />);
    expect(screen.getByTestId('night-rest')).toBeTruthy();
  });

  it('준비 시간 줄은 그 밤이 쓰는 루틴을 열어 준다', async () => {
    const first = store().presets[0].id;
    const b = store().duplicatePreset(first);
    store().setWeekday(3, b); // 수요일 아침(= 화 22:00의 다음 아침)은 B 루틴
    expect(store().settings.activePresetId).toBe(first);
    await render(<MainScreen />);
    await fireEvent.press(screen.getByTestId('prep-row'));
    expect(store().settings.activePresetId).toBe(b);
    expect(router.push).toHaveBeenCalledWith('/routine');
  });

  it('늦음(late)의 준비 시간 줄이기도 그 밤 루틴을 연다', async () => {
    const first = store().presets[0].id;
    const b = store().duplicatePreset(first);
    store().setWeekday(3, b);
    jest.setSystemTime(at(8, 20, 2));
    await render(<MainScreen />);
    await fireEvent.press(screen.getByRole('button', { name: '준비 시간 줄이기' }));
    expect(store().settings.activePresetId).toBe(b);
    expect(router.push).toHaveBeenCalledWith('/routine');
  });

  it('출발 시간을 그 밤만 바꾸면 안내와 루틴 시간으로 돌리기', async () => {
    store().setNightDepart('08:30');
    await render(<MainScreen />);
    expect(screen.getByText('내일 오전 8:30에 나가요')).toBeTruthy();
    expect(screen.getByText('오늘 밤만 바뀌어요')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('night-depart-reset'));
    expect(screen.queryByText('오늘 밤만 바뀌어요')).toBeNull();
    expect(screen.queryByTestId('night-depart-reset')).toBeNull();
    expect(screen.getByText('내일 오전 9:00에 나가요')).toBeTruthy();
  });

  it('기상 시각만 정했을 때는 오늘 밤만 바뀌어요가 없다', async () => {
    store().setNightWake('07:30');
    await render(<MainScreen />);
    expect(screen.queryByText('오늘 밤만 바뀌어요')).toBeNull();
  });
});

describe('쉬는 날에서 나가는 날로', () => {
  const store = () => useAppStore.getState();
  beforeEach(() => {
    store().setWeekday(6, null);
    store().setWeekday(0, null);
    jest.setSystemTime(at(13, 0, 5)); // 토 13:00 → 내일(일)은 쉬는 날
  });

  it('루틴이 하나면 내일은 나가요가 바로 출근 화면', async () => {
    await render(<MainScreen />);
    await fireEvent.press(screen.getByTestId('night-work'));
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByTestId('depart')).toBeTruthy();
    expect(screen.getByText('내일 오전 9:00에 나가요')).toBeTruthy();
    expect(screen.getByText(`오늘 밤만 '${store().presets[0].name}' 루틴으로 계산해요`)).toBeTruthy();

    await fireEvent.press(screen.getByTestId('night-rest-again'));
    expect(screen.getByText('내일은 쉬는 날이에요')).toBeTruthy();
  });

  it('루틴이 여럿이면 어떤 루틴으로 나가요 시트를 연다', async () => {
    store().duplicatePreset(store().presets[0].id);
    await render(<MainScreen />);
    await fireEvent.press(screen.getByTestId('night-work'));
    expect(router.push).toHaveBeenCalledWith('/night-routine');
    expect(screen.getByText('내일은 쉬는 날이에요')).toBeTruthy();
  });

  it('새벽(토 02:00)에는 오늘은 나가요', async () => {
    jest.setSystemTime(at(2, 0, 5));
    await render(<MainScreen />);
    expect(screen.getByText('오늘은 나가요')).toBeTruthy();
  });

  it('쉬는 날로 바꾼 밤은 원래대로 나가요로 되돌린다', async () => {
    jest.setSystemTime(at(23, 0, 3));
    store().setNightRest();
    await render(<MainScreen />);
    expect(screen.getByText('원래대로 나가요')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('night-undo'));
    expect(store().lastInput.nightOverride).toBeUndefined();
  });

  it('요일표도 이미 쉬는 날이면 원래대로 나가요 없이 나가요 버튼', async () => {
    jest.setSystemTime(at(23, 0, 4)); // 금 23:00 → 토요일 아침
    store().setWeekday(6, store().presets[0].id);
    store().setNightRest();
    store().setWeekday(6, null); // 예외는 그대로, 요일표는 쉬는 날
    await render(<MainScreen />);
    expect(screen.queryByTestId('night-undo')).toBeNull();
    expect(screen.getByTestId('night-work')).toBeTruthy();
  });

  describe('쉬는 날 아침에 남은 알람', () => {
    beforeEach(() => jest.setSystemTime(at(23, 0, 4))); // 금 23:00 → 토요일 아침은 쉬는 날
    const log = (method: 'iosAlarmKit' | 'androidClock') =>
      store().addAlarmLog({
        id: 'r',
        wakeAt: at(7, 0, 5).toISOString(),
        createdAt: at(22, 0, 3).toISOString(),
        method,
        externalIds: ['U1'],
      });

    it('끌 수 있는 방식이면 알람 끄기', async () => {
      cancel.mockResolvedValue(true);
      log('iosAlarmKit');
      await render(<MainScreen />);
      expect(screen.getByText('맞춰 둔 오전 7:00 알람이 있어요')).toBeTruthy();
      await fireEvent.press(screen.getByRole('button', { name: '알람 끄기' }));
      await waitFor(() => expect(store().alarmLogs[0].cancelledAt).toBeDefined());
      expect(screen.queryByText('맞춰 둔 오전 7:00 알람이 있어요')).toBeNull();
    });

    it('끄기에 실패하면 기록을 그대로 둔다', async () => {
      cancel.mockResolvedValue(false);
      log('iosAlarmKit');
      await render(<MainScreen />);
      await fireEvent.press(screen.getByRole('button', { name: '알람 끄기' }));
      await waitFor(() => expect(cancel).toHaveBeenCalled());
      expect(store().alarmLogs[0].cancelledAt).toBeUndefined();
    });

    it('안드로이드 시계 앱 알람은 안내만, 끄기 버튼 없음', async () => {
      log('androidClock');
      await render(<MainScreen />);
      expect(
        screen.getByText('시계 앱에 오전 7:00 알람이 남아 있어요. 쉬는 날이면 시계 앱에서 꺼 주세요.'),
      ).toBeTruthy();
      expect(screen.queryByRole('button', { name: '알람 끄기' })).toBeNull();
    });

    it('알람이 없으면 안내도 없다', async () => {
      await render(<MainScreen />);
      expect(screen.queryByText(/알람이 있어요|남아 있어요/)).toBeNull();
    });
  });
});
