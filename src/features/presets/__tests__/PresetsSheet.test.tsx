import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import PresetsSheet from '@/app/presets';
import { ToastProvider } from '@/components';
import { useAppStore } from '@/store/useAppStore';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

const initial = useAppStore.getState();
const state = () => useAppStore.getState();

beforeEach(() => {
  useAppStore.setState(initial, true);
  jest.clearAllMocks();
});

it('프리셋 이름과 합계·출발 시간을 보여주고, 하나뿐이면 삭제 버튼이 없다', async () => {
  await render(<PresetsSheet />);
  expect(screen.getByRole('button', { name: '평일 출근, 매일, 준비 1시간 5분, 오전 9시 출발', selected: true })).toBeTruthy();
  expect(screen.queryByRole('button', { name: '평일 출근 삭제' })).toBeNull();
});

it('복제하면 목록에 추가되고 삭제 버튼이 생긴다', async () => {
  await render(<PresetsSheet />);
  await fireEvent.press(screen.getByRole('button', { name: '평일 출근 복제' }));
  expect(state().presets.map((p) => p.name)).toEqual(['평일 출근', '평일 출근 복사본']);
  expect(screen.getByRole('button', { name: '평일 출근 복사본 삭제' })).toBeTruthy();
});

it('다른 루틴을 고르면 편집 대상만 바뀌고(요일표·그 밤은 그대로) 시트가 닫힌다', async () => {
  const copyId = state().duplicatePreset(state().presets[0].id);
  state().setPresetDepartTime(copyId, '10:30');
  const before = { weekSchedule: state().settings.weekSchedule, lastInput: state().lastInput };
  await render(<PresetsSheet />);
  await fireEvent.press(screen.getByTestId(`preset-${copyId}`));
  expect(state().settings.activePresetId).toBe(copyId);
  expect(state().settings.weekSchedule).toEqual(before.weekSchedule);
  expect(state().lastInput).toEqual(before.lastInput);
  expect(router.back).toHaveBeenCalled();
});

it('요일이 없는 루틴을 고르면 요일을 정해야 한다는 토스트', async () => {
  const copyId = state().duplicatePreset(state().presets[0].id);
  await render(
    <ToastProvider>
      <PresetsSheet />
    </ToastProvider>,
  );
  await fireEvent.press(screen.getByTestId(`preset-${copyId}`));
  expect(await screen.findByText('요일을 정해야 계산에 쓰여요', { includeHiddenElements: true })).toBeTruthy();
});

it('요일이 있는 루틴을 고르면 토스트 없음', async () => {
  await render(
    <ToastProvider>
      <PresetsSheet />
    </ToastProvider>,
  );
  await fireEvent.press(screen.getByTestId(`preset-${state().presets[0].id}`));
  expect(screen.queryByText('요일을 정해야 계산에 쓰여요', { includeHiddenElements: true })).toBeNull();
});

it('삭제는 확인 후에만', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  state().duplicatePreset(state().presets[0].id);
  await render(<PresetsSheet />);
  await fireEvent.press(screen.getByRole('button', { name: '평일 출근 복사본 삭제' }));
  expect(state().presets).toHaveLength(2);
  alert.mock.calls[0][2]!.find((b) => b.style === 'destructive')!.onPress!();
  expect(state().presets).toHaveLength(1);
  alert.mockRestore();
});

it('새 루틴 만들기 → 선택하고 시트를 닫는다 (아래 편집 화면에 바로 보임)', async () => {
  await render(<PresetsSheet />);
  await fireEvent.press(screen.getByRole('button', { name: '새 루틴 만들기' }));
  expect(state().presets).toHaveLength(2);
  expect(state().settings.activePresetId).toBe(state().presets[1].id);
  expect(router.back).toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
});

it('"지금 루틴 편집하기"는 더 이상 없다', async () => {
  await render(<PresetsSheet />);
  expect(screen.queryByRole('button', { name: '지금 루틴 편집하기' })).toBeNull();
});

it('줄 요약에 요일이 앞에 붙는다', async () => {
  const id = state().presets[0].id;
  state().setWeekday(0, null);
  state().setWeekday(6, null);
  await render(<PresetsSheet />);
  expect(screen.getByText('월~금 · 준비 1시간 5분 · 오전 9:00 출발')).toBeTruthy();
  expect(state().presets[0].id).toBe(id);
});

it('요일이 있는 루틴을 지우면 확인 메시지에 옮겨지는 곳을 알린다', async () => {
  const alert = jest.spyOn(Alert, 'alert');
  state().duplicatePreset(state().presets[0].id);
  const copyId = state().presets[1].id;
  state().setWeekday(6, copyId);
  await render(<PresetsSheet />);
  await fireEvent.press(screen.getByRole('button', { name: /평일 출근 복사본.* 삭제/ }));
  expect(alert.mock.calls[0][1]).toBe("토는 '평일 출근' 루틴으로 옮겨져요\n지운 루틴은 되돌릴 수 없어요.");
  alert.mockRestore();
});

it('요일이 섞여 있어도 루틴 줄을 누르면 activePresetId만 바뀐다', async () => {
  const a = state().presets[0].id;
  const b = state().duplicatePreset(a);
  for (const d of [1, 2, 3, 4, 5] as const) state().setWeekday(d, a);
  for (const d of [0, 6] as const) state().setWeekday(d, b);
  const before = state().settings.weekSchedule;
  await render(<PresetsSheet />);
  await fireEvent.press(screen.getByTestId(`preset-${b}`));
  expect(state().settings.activePresetId).toBe(b);
  expect(state().settings.weekSchedule).toEqual(before);
});
