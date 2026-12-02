import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Alert } from 'react-native';

import PresetsSheet from '@/app/presets';
import { takePendingNavigation } from '@/features/navigation/afterSheet';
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
  expect(screen.getByRole('button', { name: '평일 출근, 준비 1시간 5분, 오전 9시 출발', selected: true })).toBeTruthy();
  expect(screen.queryByRole('button', { name: '평일 출근 삭제' })).toBeNull();
});

it('복제하면 목록에 추가되고 삭제 버튼이 생긴다', async () => {
  await render(<PresetsSheet />);
  await fireEvent.press(screen.getByRole('button', { name: '평일 출근 복제' }));
  expect(state().presets.map((p) => p.name)).toEqual(['평일 출근', '평일 출근 복사본']);
  expect(screen.getByRole('button', { name: '평일 출근 복사본 삭제' })).toBeTruthy();
});

it('다른 루틴을 고르면 선택되고 그 출발 시간이 메인에 들어간 뒤 시트가 닫힌다', async () => {
  const copyId = state().duplicatePreset(state().presets[0].id);
  state().setPresetDepartTime(copyId, '10:30');
  await render(<PresetsSheet />);
  await fireEvent.press(screen.getByTestId(`preset-${copyId}`));
  expect(state().settings.activePresetId).toBe(copyId);
  expect(state().lastInput.departTime).toBe('10:30');
  expect(router.back).toHaveBeenCalled();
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

it('새 루틴 만들기 → 선택하고 편집 화면으로', async () => {
  await render(<PresetsSheet />);
  await fireEvent.press(screen.getByRole('button', { name: '새 루틴 만들기' }));
  expect(state().presets).toHaveLength(2);
  expect(state().settings.activePresetId).toBe(state().presets[1].id);
  // 시트가 열린 채로 push하지 않는다 — 닫고 나서 메인이 이동한다
  expect(router.back).toHaveBeenCalled();
  expect(router.push).not.toHaveBeenCalled();
  expect(takePendingNavigation()).toBe('/routine');
  expect(takePendingNavigation()).toBeNull();
});
